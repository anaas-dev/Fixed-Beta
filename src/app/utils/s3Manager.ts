/**
 * S3 Manager - Frontend utility for managing S3 file access
 * 
 * Features:
 * - Automatic URL refresh on expiration
 * - Local caching with TTL
 * - Background refresh before expiration
 * - Error handling and retries
 * - Batch operations
 */

import { projectId, publicAnonKey } from '@/utils/supabase/info';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

interface S3FileMetadata {
  originalName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
  s3Key: string;
  url: string;
}

interface CachedFile {
  url: string;
  s3Key: string;
  metadata: S3FileMetadata;
  cachedAt: number;
  expiresAt: number;
}

interface UploadGroupData {
  files: Array<{
    originalName: string;
    s3Key: string;
    url: string;
    size: number;
    contentType: string;
  }>;
  createdAt: string;
  errors: Array<{
    fileName: string;
    error: string;
  }>;
}

class S3Manager {
  private cache: Map<string, CachedFile> = new Map();
  private readonly CACHE_KEY = 'growth_student_s3_cache';
  private readonly URL_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
  private readonly REFRESH_THRESHOLD_MS = 24 * 60 * 60 * 1000; // Refresh if < 1 day left
  private refreshQueue: Set<string> = new Set();
  private isRefreshing = false;

  constructor() {
    this.loadCacheFromStorage();
    this.startBackgroundRefresh();
  }

  /**
   * Get file URL, automatically refreshing if needed
   */
  async getFileUrl(s3Key: string, forceRefresh = false): Promise<string> {
    const cached = this.cache.get(s3Key);
    const now = Date.now();

    // Return cached URL if valid and not forced refresh
    if (!forceRefresh && cached && cached.expiresAt > now) {
      // Queue for background refresh if expiring soon
      if (cached.expiresAt - now < this.REFRESH_THRESHOLD_MS) {
        this.queueRefresh(s3Key);
      }
      return cached.url;
    }

    // Fetch new URL
    return await this.refreshFileUrl(s3Key);
  }

  /**
   * Refresh file URL from server
   */
  async refreshFileUrl(s3Key: string): Promise<string> {
    try {
      const response = await fetch(`${BASE_URL}/s3/file/${encodeURIComponent(s3Key)}`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to refresh URL: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Cache the new URL
      this.cacheFile(s3Key, data.url, data.metadata);

      return data.url;
    } catch (error) {
      console.error(`Error refreshing S3 URL for ${s3Key}:`, error);
      
      // Return cached URL as fallback if available
      const cached = this.cache.get(s3Key);
      if (cached) {
        console.warn('Using expired cached URL as fallback');
        return cached.url;
      }
      
      throw error;
    }
  }

  /**
   * Upload multiple files to S3
   */
  async uploadMultiple(files: File[], prefix = 'general'): Promise<{
    groupId: string;
    files: Array<{
      originalName: string;
      s3Key: string;
      url: string;
      size: number;
      contentType: string;
    }>;
    errors: any[];
  }> {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));

    const response = await fetch(`${BASE_URL}/s3/upload-multiple`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const result = await response.json();

    // Cache all uploaded files
    result.files.forEach((file: any) => {
      this.cacheFile(file.s3Key, file.url, {
        originalName: file.originalName,
        contentType: file.contentType,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        s3Key: file.s3Key,
        url: file.url
      });
    });

    this.saveCacheToStorage();

    return result;
  }

  /**
   * Upload single file to S3
   */
  async uploadSingle(file: File, prefix = 'general'): Promise<{
    s3Key: string;
    url: string;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('prefix', prefix);

    const response = await fetch(`${BASE_URL}/storage/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const result = await response.json();

    // Cache the uploaded file
    this.cacheFile(result.s3Key, result.url, {
      originalName: file.name,
      contentType: file.type,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      s3Key: result.s3Key,
      url: result.url
    });

    this.saveCacheToStorage();

    return result;
  }

  /**
   * Get upload group info
   */
  async getUploadGroup(groupId: string): Promise<UploadGroupData> {
    const response = await fetch(`${BASE_URL}/s3/upload-group/${groupId}`, {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to get upload group: ${response.statusText}`);
    }

    const data = await response.json();

    // Cache all files in the group
    data.files?.forEach((file: any) => {
      this.cacheFile(file.s3Key, file.url, {
        originalName: file.originalName,
        contentType: file.contentType,
        size: file.size,
        uploadedAt: data.createdAt,
        s3Key: file.s3Key,
        url: file.url
      });
    });

    this.saveCacheToStorage();

    return data;
  }

  /**
   * List files by prefix
   */
  async listFiles(prefix = ''): Promise<S3FileMetadata[]> {
    const response = await fetch(`${BASE_URL}/s3/files?prefix=${encodeURIComponent(prefix)}`, {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to list files: ${response.statusText}`);
    }

    const data = await response.json();
    return data.files || [];
  }

  /**
   * Fetch file with automatic retry on 403/404
   */
  async fetchFile(s3KeyOrUrl: string, options: RequestInit = {}): Promise<Response> {
    let url = s3KeyOrUrl;

    // If it's an S3 key, get the URL first
    if (!s3KeyOrUrl.startsWith('http')) {
      url = await this.getFileUrl(s3KeyOrUrl);
    }

    try {
      const response = await fetch(url, options);

      // If 403 (expired) or 404, try refreshing the URL
      if ((response.status === 403 || response.status === 404) && !s3KeyOrUrl.startsWith('http')) {
        console.log('URL expired, refreshing...');
        const newUrl = await this.refreshFileUrl(s3KeyOrUrl);
        return await fetch(newUrl, options);
      }

      return response;
    } catch (error) {
      console.error('Error fetching file:', error);
      throw error;
    }
  }

  /**
   * Get file as blob with automatic URL handling
   */
  async getFileBlob(s3Key: string): Promise<Blob> {
    const response = await this.fetchFile(s3Key);
    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.statusText}`);
    }
    return await response.blob();
  }

  /**
   * Get file as data URL for images
   */
  async getFileDataUrl(s3Key: string): Promise<string> {
    const blob = await this.getFileBlob(s3Key);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Cache file metadata and URL
   */
  private cacheFile(s3Key: string, url: string, metadata?: S3FileMetadata) {
    const now = Date.now();
    this.cache.set(s3Key, {
      url,
      s3Key,
      metadata: metadata || {
        originalName: s3Key.split('/').pop() || s3Key,
        contentType: 'application/octet-stream',
        size: 0,
        uploadedAt: new Date().toISOString(),
        s3Key,
        url
      },
      cachedAt: now,
      expiresAt: now + this.URL_LIFETIME_MS
    });
  }

  /**
   * Queue file for background refresh
   */
  private queueRefresh(s3Key: string) {
    this.refreshQueue.add(s3Key);
  }

  /**
   * Background refresh process
   */
  private async startBackgroundRefresh() {
    setInterval(async () => {
      if (this.isRefreshing || this.refreshQueue.size === 0) {
        return;
      }

      this.isRefreshing = true;
      const keys = Array.from(this.refreshQueue);
      this.refreshQueue.clear();

      // Refresh in batches of 5
      const batchSize = 5;
      for (let i = 0; i < keys.length; i += batchSize) {
        const batch = keys.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.map(key => this.refreshFileUrl(key).catch(err => {
            console.warn(`Background refresh failed for ${key}:`, err);
          }))
        );
      }

      this.saveCacheToStorage();
      this.isRefreshing = false;
    }, 60000); // Check every minute
  }

  /**
   * Load cache from localStorage
   */
  private loadCacheFromStorage() {
    try {
      const stored = localStorage.getItem(this.CACHE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        const now = Date.now();

        // Only load non-expired entries
        Object.entries(data).forEach(([key, value]: [string, any]) => {
          if (value.expiresAt > now) {
            this.cache.set(key, value);
          }
        });
      }
    } catch (error) {
      console.warn('Failed to load S3 cache from storage:', error);
    }
  }

  /**
   * Save cache to localStorage
   */
  private saveCacheToStorage() {
    try {
      const data: Record<string, CachedFile> = {};
      this.cache.forEach((value, key) => {
        data[key] = value;
      });
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn('Failed to save S3 cache to storage:', error);
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
    localStorage.removeItem(this.CACHE_KEY);
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    const now = Date.now();
    let expiredCount = 0;
    let validCount = 0;
    let expiringSoonCount = 0;

    this.cache.forEach(cached => {
      if (cached.expiresAt <= now) {
        expiredCount++;
      } else if (cached.expiresAt - now < this.REFRESH_THRESHOLD_MS) {
        expiringSoonCount++;
        validCount++;
      } else {
        validCount++;
      }
    });

    return {
      total: this.cache.size,
      valid: validCount,
      expired: expiredCount,
      expiringSoon: expiringSoonCount
    };
  }

  /**
   * Preload files (warm cache)
   */
  async preloadFiles(s3Keys: string[]) {
    const promises = s3Keys.map(key => 
      this.getFileUrl(key).catch(err => {
        console.warn(`Failed to preload ${key}:`, err);
      })
    );
    await Promise.allSettled(promises);
  }
}

// Export singleton instance
export const s3Manager = new S3Manager();

// Export types
export type { S3FileMetadata, CachedFile, UploadGroupData };