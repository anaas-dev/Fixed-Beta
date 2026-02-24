/**
 * S3 Lifecycle Management Utilities
 * 
 * Provides helper functions for managing S3 file lifecycle:
 * - Archive old files
 * - Delete expired files
 * - Move files between prefixes
 * - Bulk operations
 */

import { S3Client, CopyObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from "https://esm.sh/@aws-sdk/client-s3@3.670.0?target=deno";

interface S3LifecycleConfig {
  s3Client: S3Client;
  bucket: string;
}

interface FileInfo {
  key: string;
  size: number;
  lastModified: Date;
  storageClass?: string;
}

/**
 * List all files with a given prefix
 */
export async function listFilesWithPrefix(
  config: S3LifecycleConfig,
  prefix: string,
  maxKeys = 1000
): Promise<FileInfo[]> {
  const files: FileInfo[] = [];
  let continuationToken: string | undefined;

  do {
    const command = new ListObjectsV2Command({
      Bucket: config.bucket,
      Prefix: prefix,
      MaxKeys: maxKeys,
      ContinuationToken: continuationToken,
    });

    const response = await config.s3Client.send(command);

    if (response.Contents) {
      files.push(...response.Contents.map(obj => ({
        key: obj.Key || '',
        size: obj.Size || 0,
        lastModified: obj.LastModified || new Date(),
        storageClass: obj.StorageClass,
      })));
    }

    continuationToken = response.NextContinuationToken;
  } while (continuationToken);

  return files;
}

/**
 * Archive files older than specified days by moving to archive prefix
 */
export async function archiveOldFiles(
  config: S3LifecycleConfig,
  sourcePrefix: string,
  archivePrefix: string,
  olderThanDays: number
): Promise<{ archived: number; errors: string[] }> {
  const files = await listFilesWithPrefix(config, sourcePrefix);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  let archived = 0;
  const errors: string[] = [];

  for (const file of files) {
    if (file.lastModified < cutoffDate) {
      try {
        // Copy to archive location
        const newKey = file.key.replace(sourcePrefix, archivePrefix);
        await config.s3Client.send(new CopyObjectCommand({
          Bucket: config.bucket,
          CopySource: `${config.bucket}/${file.key}`,
          Key: newKey,
          StorageClass: 'GLACIER_IR', // Glacier Instant Retrieval
        }));

        // Delete original
        await config.s3Client.send(new DeleteObjectCommand({
          Bucket: config.bucket,
          Key: file.key,
        }));

        archived++;
        console.log(`Archived: ${file.key} -> ${newKey}`);
      } catch (error) {
        const errorMsg = `Failed to archive ${file.key}: ${error}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }
  }

  return { archived, errors };
}

/**
 * Delete files older than specified days
 */
export async function deleteOldFiles(
  config: S3LifecycleConfig,
  prefix: string,
  olderThanDays: number
): Promise<{ deleted: number; errors: string[] }> {
  const files = await listFilesWithPrefix(config, prefix);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  let deleted = 0;
  const errors: string[] = [];

  for (const file of files) {
    if (file.lastModified < cutoffDate) {
      try {
        await config.s3Client.send(new DeleteObjectCommand({
          Bucket: config.bucket,
          Key: file.key,
        }));

        deleted++;
        console.log(`Deleted: ${file.key}`);
      } catch (error) {
        const errorMsg = `Failed to delete ${file.key}: ${error}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }
  }

  return { deleted, errors };
}

/**
 * Get storage statistics for a prefix
 */
export async function getStorageStats(
  config: S3LifecycleConfig,
  prefix: string
): Promise<{
  fileCount: number;
  totalSize: number;
  averageSize: number;
  oldestFile?: FileInfo;
  newestFile?: FileInfo;
}> {
  const files = await listFilesWithPrefix(config, prefix);

  if (files.length === 0) {
    return {
      fileCount: 0,
      totalSize: 0,
      averageSize: 0,
    };
  }

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const sortedByDate = [...files].sort((a, b) => 
    a.lastModified.getTime() - b.lastModified.getTime()
  );

  return {
    fileCount: files.length,
    totalSize,
    averageSize: Math.round(totalSize / files.length),
    oldestFile: sortedByDate[0],
    newestFile: sortedByDate[sortedByDate.length - 1],
  };
}

/**
 * Move files from one prefix to another
 */
export async function moveFiles(
  config: S3LifecycleConfig,
  sourcePrefix: string,
  destPrefix: string,
  filter?: (file: FileInfo) => boolean
): Promise<{ moved: number; errors: string[] }> {
  const files = await listFilesWithPrefix(config, sourcePrefix);
  const filesToMove = filter ? files.filter(filter) : files;

  let moved = 0;
  const errors: string[] = [];

  for (const file of filesToMove) {
    try {
      const newKey = file.key.replace(sourcePrefix, destPrefix);
      
      // Copy to new location
      await config.s3Client.send(new CopyObjectCommand({
        Bucket: config.bucket,
        CopySource: `${config.bucket}/${file.key}`,
        Key: newKey,
      }));

      // Delete original
      await config.s3Client.send(new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: file.key,
      }));

      moved++;
      console.log(`Moved: ${file.key} -> ${newKey}`);
    } catch (error) {
      const errorMsg = `Failed to move ${file.key}: ${error}`;
      console.error(errorMsg);
      errors.push(errorMsg);
    }
  }

  return { moved, errors };
}

/**
 * Cleanup temporary files (older than 24 hours)
 */
export async function cleanupTempFiles(
  config: S3LifecycleConfig
): Promise<{ deleted: number; errors: string[] }> {
  return await deleteOldFiles(config, 'temp/', 1);
}

/**
 * Get lifecycle policy recommendation based on usage
 */
export async function getLifecyclePolicyRecommendation(
  config: S3LifecycleConfig
): Promise<{
  recommendations: string[];
  stats: Record<string, any>;
}> {
  const recommendations: string[] = [];
  const stats: Record<string, any> = {};

  // Check each prefix
  const prefixes = ['course-files/', 'books/', 'transcripts/', 'mobile-scans/', 'general/'];

  for (const prefix of prefixes) {
    const prefixStats = await getStorageStats(config, prefix);
    stats[prefix] = prefixStats;

    // Recommendations based on age
    if (prefixStats.oldestFile) {
      const ageInDays = Math.floor(
        (Date.now() - prefixStats.oldestFile.lastModified.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (ageInDays > 90) {
        recommendations.push(
          `Consider archiving ${prefix} files older than 90 days to Glacier (found files ${ageInDays} days old)`
        );
      }
    }

    // Recommendations based on size
    if (prefixStats.totalSize > 10 * 1024 * 1024 * 1024) { // > 10GB
      recommendations.push(
        `${prefix} has ${(prefixStats.totalSize / 1024 / 1024 / 1024).toFixed(2)}GB of data. Consider implementing lifecycle policies.`
      );
    }
  }

  return { recommendations, stats };
}

/**
 * Suggested lifecycle policies (for AWS Console implementation)
 */
export const SUGGESTED_LIFECYCLE_POLICIES = {
  courseFiles: {
    name: "Course Files Lifecycle",
    prefix: "course-files/",
    rules: [
      {
        name: "Archive after 90 days",
        daysToGlacier: 90,
        description: "Move course files to Glacier IR after 90 days"
      },
      {
        name: "Delete after 2 years",
        daysToExpiration: 730,
        description: "Delete archived course files after 2 years"
      }
    ]
  },
  mobileScans: {
    name: "Mobile Scans Lifecycle",
    prefix: "mobile-scans/",
    rules: [
      {
        name: "Archive after 30 days",
        daysToGlacier: 30,
        description: "Move mobile scans to Glacier IR after 30 days"
      },
      {
        name: "Delete after 1 year",
        daysToExpiration: 365,
        description: "Delete archived scans after 1 year"
      }
    ]
  },
  temp: {
    name: "Temporary Files Cleanup",
    prefix: "temp/",
    rules: [
      {
        name: "Delete after 1 day",
        daysToExpiration: 1,
        description: "Delete temporary files after 24 hours"
      }
    ]
  }
};