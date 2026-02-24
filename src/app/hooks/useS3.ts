/**
 * useS3 Hook - React integration for S3 Manager
 * 
 * Provides easy-to-use React hooks for S3 file operations
 */

import { useState, useEffect, useCallback } from 'react';
import { s3Manager, S3FileMetadata } from '../utils/s3Manager';

/**
 * Hook for getting a file URL with automatic refresh
 */
export function useS3FileUrl(s3Key: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!s3Key) {
      setUrl(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    s3Manager.getFileUrl(s3Key)
      .then(fetchedUrl => {
        if (!cancelled) {
          setUrl(fetchedUrl);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [s3Key]);

  const refresh = useCallback(() => {
    if (s3Key) {
      setLoading(true);
      s3Manager.refreshFileUrl(s3Key)
        .then(setUrl)
        .catch(setError)
        .finally(() => setLoading(false));
    }
  }, [s3Key]);

  return { url, loading, error, refresh };
}

/**
 * Hook for uploading multiple files
 */
export function useS3MultiUpload(prefix = 'general') {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  const upload = useCallback(async (files: File[]) => {
    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      // Simulate progress (actual progress would need XMLHttpRequest)
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await s3Manager.uploadMultiple(files, prefix);
      
      clearInterval(progressInterval);
      setProgress(100);
      setUploading(false);

      return result;
    } catch (err) {
      setError(err as Error);
      setUploading(false);
      setProgress(0);
      throw err;
    }
  }, [prefix]);

  return { upload, uploading, progress, error };
}

/**
 * Hook for uploading a single file
 */
export function useS3Upload(prefix = 'general') {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const upload = useCallback(async (file: File) => {
    setUploading(true);
    setError(null);

    try {
      const result = await s3Manager.uploadSingle(file, prefix);
      setUploading(false);
      return result;
    } catch (err) {
      setError(err as Error);
      setUploading(false);
      throw err;
    }
  }, [prefix]);

  return { upload, uploading, error };
}

/**
 * Hook for fetching a file as blob
 */
export function useS3FileBlob(s3Key: string | null | undefined) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!s3Key) {
      setBlob(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    s3Manager.getFileBlob(s3Key)
      .then(fetchedBlob => {
        if (!cancelled) {
          setBlob(fetchedBlob);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [s3Key]);

  return { blob, loading, error };
}

/**
 * Hook for fetching a file as data URL (for images)
 */
export function useS3ImageUrl(s3Key: string | null | undefined) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!s3Key) {
      setDataUrl(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    s3Manager.getFileDataUrl(s3Key)
      .then(url => {
        if (!cancelled) {
          setDataUrl(url);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [s3Key]);

  return { dataUrl, loading, error };
}

/**
 * Hook for listing files by prefix
 */
export function useS3FileList(prefix = '') {
  const [files, setFiles] = useState<S3FileMetadata[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);

    s3Manager.listFiles(prefix)
      .then(setFiles)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [prefix]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { files, loading, error, refresh };
}

/**
 * Hook for cache statistics
 */
export function useS3CacheStats() {
  const [stats, setStats] = useState(s3Manager.getCacheStats());

  useEffect(() => {
    const interval = setInterval(() => {
      setStats(s3Manager.getCacheStats());
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const clearCache = useCallback(() => {
    s3Manager.clearCache();
    setStats(s3Manager.getCacheStats());
  }, []);

  return { stats, clearCache };
}

/**
 * Hook for preloading files
 */
export function useS3Preload() {
  const [preloading, setPreloading] = useState(false);

  const preload = useCallback(async (s3Keys: string[]) => {
    setPreloading(true);
    try {
      await s3Manager.preloadFiles(s3Keys);
    } finally {
      setPreloading(false);
    }
  }, []);

  return { preload, preloading };
}
