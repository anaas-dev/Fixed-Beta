# S3 Integration - TODO List

## ✅ Completed
- [x] S3 helper functions (uploadFileToS3, getFileFromS3)
- [x] S3 endpoints on backend
- [x] Mobile scan migration to S3
- [x] S3Image component with auto-refresh
- [x] useS3 hooks for React integration
- [x] s3Manager with caching & background refresh
- [x] s3_lifecycle utilities

## 🔧 Integration Needed

### 1. Add S3 Lifecycle Endpoints to Server ⚠️ CRITICAL

**File**: `/supabase/functions/server/index.tsx`

Add these endpoints to enable lifecycle management:

```typescript
// Import s3_lifecycle at the top
import * as s3Lifecycle from "./s3_lifecycle.ts";

// Add these endpoints before Deno.serve()

// S3 Lifecycle - Get storage stats
app.get("/make-server-4dd0bfb3/s3/stats/:prefix?", async (c) => {
    try {
        const prefix = c.req.param('prefix') || '';
        const stats = await s3Lifecycle.getStorageStats(
            { s3Client, bucket: S3_BUCKET },
            prefix
        );
        return c.json(stats);
    } catch (error) {
        console.error("Get stats error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// S3 Lifecycle - Archive old files
app.post("/make-server-4dd0bfb3/s3/lifecycle/archive", async (c) => {
    try {
        const { sourcePrefix, archivePrefix, olderThanDays } = await c.req.json();
        
        const result = await s3Lifecycle.archiveOldFiles(
            { s3Client, bucket: S3_BUCKET },
            sourcePrefix,
            archivePrefix,
            olderThanDays
        );
        
        return c.json(result);
    } catch (error) {
        console.error("Archive error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// S3 Lifecycle - Delete old files
app.post("/make-server-4dd0bfb3/s3/lifecycle/delete", async (c) => {
    try {
        const { prefix, olderThanDays } = await c.req.json();
        
        const result = await s3Lifecycle.deleteOldFiles(
            { s3Client, bucket: S3_BUCKET },
            prefix,
            olderThanDays
        );
        
        return c.json(result);
    } catch (error) {
        console.error("Delete error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// S3 Lifecycle - Get recommendations
app.get("/make-server-4dd0bfb3/s3/lifecycle/recommendations", async (c) => {
    try {
        const recommendations = await s3Lifecycle.getLifecyclePolicyRecommendation(
            { s3Client, bucket: S3_BUCKET }
        );
        return c.json(recommendations);
    } catch (error) {
        console.error("Recommendations error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// S3 Lifecycle - Cleanup temp files
app.post("/make-server-4dd0bfb3/s3/lifecycle/cleanup-temp", async (c) => {
    try {
        const result = await s3Lifecycle.cleanupTempFiles(
            { s3Client, bucket: S3_BUCKET }
        );
        return c.json(result);
    } catch (error) {
        console.error("Cleanup error:", error);
        return c.json({ error: String(error) }, 500);
    }
});
```

### 2. Update Course Components to Use S3Manager

**Files to update:**
- `/src/app/pages/Courses.tsx` - Display course images with S3Image
- `/src/app/components/courses/AddCourseDialog.tsx` - Use useS3Upload hook
- Any component displaying PDF previews or images

**Example integration:**
```typescript
import { S3Image } from '../components/S3Image';
import { useS3Upload } from '../hooks/useS3';

// In component
const { upload, uploading } = useS3Upload('course-files');

// When uploading
const handleFileUpload = async (file: File) => {
  const result = await upload(file);
  // result has { s3Key, url }
  // Save s3Key to your database, not just the URL
};

// When displaying
<S3Image 
  s3Key={course.imageS3Key} 
  alt={course.name}
  className="w-full h-48 object-cover"
/>
```

### 3. Update Book/Document Display Components

Replace direct image URLs with S3Image component:

**Before:**
```typescript
<img src={imageUrl} alt="Book cover" />
```

**After:**
```typescript
import { S3Image } from '../components/S3Image';

<S3Image 
  s3Key={book.coverS3Key} 
  alt="Book cover"
  loadingComponent={<Skeleton />}
  fallback={<BookIcon />}
/>
```

### 4. Update Mobile Scan Results Display

When displaying uploaded mobile scans:

```typescript
import { useS3FileList } from '../hooks/useS3';

function MobileScanResults({ groupId }: { groupId: string }) {
  const [files, setFiles] = useState([]);
  
  useEffect(() => {
    // Fetch upload group
    s3Manager.getUploadGroup(groupId)
      .then(data => setFiles(data.files))
      .catch(console.error);
  }, [groupId]);
  
  return (
    <div className="grid grid-cols-2 gap-4">
      {files.map(file => (
        <S3Image 
          key={file.s3Key}
          s3Key={file.s3Key}
          alt={file.originalName}
          className="w-full h-auto"
        />
      ))}
    </div>
  );
}
```

### 5. Add S3 Admin Dashboard (Optional but Recommended)

Create `/src/app/pages/S3Management.tsx`:

```typescript
import React from 'react';
import { useS3CacheStats, useS3FileList } from '../hooks/useS3';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';

export default function S3Management() {
  const { stats, clearCache } = useS3CacheStats();
  const { files, loading, refresh } = useS3FileList('course-files/');
  
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">S3 Storage Management</h1>
      
      {/* Cache Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Cache Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Total Cached</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Valid</p>
              <p className="text-2xl font-bold text-green-600">{stats.valid}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Expiring Soon</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.expiringSoon}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Expired</p>
              <p className="text-2xl font-bold text-red-600">{stats.expired}</p>
            </div>
          </div>
          <Button onClick={clearCache} className="mt-4">Clear Cache</Button>
        </CardContent>
      </Card>
      
      {/* File List */}
      <Card>
        <CardHeader>
          <CardTitle>Course Files</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : (
            <div className="space-y-2">
              {files.map(file => (
                <div key={file.s3Key} className="flex justify-between items-center p-2 border rounded">
                  <div>
                    <p className="font-medium">{file.originalName}</p>
                    <p className="text-sm text-gray-500">{file.s3Key}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    <p className="text-xs text-gray-500">{new Date(file.uploadedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Button onClick={refresh} className="mt-4">Refresh</Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

### 6. Update Existing File Upload Flows

**Find all instances of:**
- Direct fetch to `/storage/upload`
- Manual FormData construction for file uploads
- Image URL storage without s3Key

**Replace with:**
```typescript
import { useS3Upload } from '../hooks/useS3';

const { upload, uploading, error } = useS3Upload('appropriate-prefix');

const handleUpload = async (file: File) => {
  try {
    const { s3Key, url } = await upload(file);
    // IMPORTANT: Store BOTH s3Key and url
    // s3Key is permanent, url expires in 7 days
    saveToDB({ s3Key, url });
  } catch (err) {
    console.error('Upload failed:', err);
  }
};
```

### 7. Database Schema Update Needed

**Action Required**: Update your data models to include `s3Key` alongside URLs

**Example for courses:**
```typescript
interface Course {
  id: string;
  name: string;
  // OLD: imageUrl: string;
  // NEW:
  imageS3Key: string | null;  // Permanent reference
  imageUrl: string | null;     // Temporary presigned URL
}
```

**Migration strategy:**
```typescript
// For existing data, if you only have URLs, you can:
// 1. Keep the URL for backward compatibility
// 2. Next time file is accessed, detect if it's S3 and extract key
// 3. Or run a one-time migration to re-upload to S3
```

### 8. Add Proactive URL Refresh

In your main App component, add:

```typescript
import { s3Manager } from './utils/s3Manager';
import { useEffect } from 'react';

function App() {
  // Preload commonly used files
  useEffect(() => {
    const commonFiles = [
      'logo.png',
      'background.jpg',
      // ... other frequently accessed files
    ];
    s3Manager.preloadFiles(commonFiles);
  }, []);
  
  // Rest of your app
}
```

### 9. Error Handling for Expired URLs

Add a global fetch interceptor or utility:

```typescript
// src/app/utils/s3Fetch.ts
import { s3Manager } from './s3Manager';

export async function fetchWithS3Retry(url: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(url, options);
  
  // If 403 or 404, might be expired S3 URL
  if ((response.status === 403 || response.status === 404) && url.includes('amazonaws.com')) {
    console.log('S3 URL might be expired, attempting refresh...');
    
    // Try to extract s3Key from cached data
    const cached = s3Manager.getCachedByUrl(url);
    if (cached) {
      const newUrl = await s3Manager.refreshFileUrl(cached.s3Key);
      return await fetch(newUrl, options);
    }
  }
  
  return response;
}
```

### 10. Testing Checklist

- [ ] Upload a course file - verify s3Key is stored
- [ ] Display course image - verify S3Image component works
- [ ] Mobile scan - verify files upload to S3
- [ ] Wait for URL to expire (or manually test with old URL) - verify auto-refresh works
- [ ] Check cache stats in browser console: `s3Manager.getCacheStats()`
- [ ] Test background refresh by monitoring network tab
- [ ] Test offline handling
- [ ] Test error states (network failure, invalid s3Key)

## 🚀 Quick Wins (Do These First)

1. **Add lifecycle endpoints** (5 minutes)
2. **Update MobileScan results to use S3Image** (10 minutes)
3. **Add S3 admin page to sidebar** (15 minutes)
4. **Update one course component as POC** (20 minutes)

## 📊 Monitoring

Add to your Settings page:

```typescript
import { useS3CacheStats } from '../hooks/useS3';

function Settings() {
  const { stats } = useS3CacheStats();
  
  return (
    <div>
      {/* Other settings */}
      
      <Card>
        <CardHeader>
          <CardTitle>S3 Cache Status</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Cached URLs: {stats.total}</p>
          <p>Valid: {stats.valid}</p>
          <p>Expiring soon: {stats.expiringSoon}</p>
        </CardContent>
      </Card>
    </div>
  );
}
```

## 🔐 Security Notes

1. Never expose s3Client or AWS credentials to frontend
2. All S3 operations go through backend API
3. Presigned URLs are safe to store in frontend
4. S3 keys are safe to store in frontend
5. Cache in localStorage is safe (only contains public URLs)

## 💰 Cost Optimization

Once integrated, enable these lifecycle policies in AWS Console:

1. **Archive course-files/** after 90 days → Glacier IR
2. **Archive mobile-scans/** after 30 days → Glacier IR
3. **Delete temp/** after 1 day
4. **Delete mobile-scans/** after 1 year

Estimated savings: ~70% on storage costs for old files

---

**Priority**: Start with sections 1 (endpoints), 2 (one component POC), and 3 (display updates)

**Timeline**: 
- Day 1: Endpoints + basic integration (sections 1-3)
- Day 2: Full component updates (sections 4-6)
- Day 3: Admin dashboard + testing (sections 7-10)