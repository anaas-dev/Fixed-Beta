# AWS S3 Integration - Quick Reference Guide

## 🎯 What Changed

Your Growth Student app now uses **AWS S3** as the primary storage backend instead of Uploadcare and scattered external services.

## 📋 Key Endpoints Updated

### Mobile Scan (Biggest Change)
**Before**: Used Uploadcare widget (required `UPLOADCARE_PUBLIC_KEY`)
**After**: Direct upload to S3

```
POST /s3/upload-multiple
Body: FormData with 'files' field (multiple files)
Response: { groupId, files[], errors[] }
```

### File Upload
```
POST /storage/upload
Body: FormData with 'file' and optional 'prefix'
Response: { s3Key, url, success }
```

### Course Processing
```
POST /chatpdf/process-course
Body: FormData with 'files' and/or 'urls'
Response: { sourceIds[], chapters[], images[], s3Keys[], ... }
```

### Book Upload
```
POST /chatpdf/process-book
Body: FormData with 'file'
Response: { sourceId, chapters[], images[], s3Key, s3Url }
```

### Get S3 File (Refresh URL)
```
GET /s3/file/:s3Key
Response: { url, metadata, s3Key }
```

## 🔑 Environment Variables

Make sure these are set:
```
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=amplify-growth1-dev-f49e7-deployment
AWS_REGION=us-east-1
```

✅ Already configured in your environment!

## 📁 S3 Bucket Structure

```
amplify-growth1-dev-f49e7-deployment/
├── course-files/      📚 Course materials
├── books/             📖 Textbooks
├── transcripts/       📝 YouTube transcripts
├── mobile-scans/      📱 Phone scans
├── extracted_*        🖼️  Extracted images
├── eden_*             🎥 Media files
└── general/           📦 Miscellaneous
```

## 🔄 Presigned URLs

All S3 URLs expire after **7 days** (604,800 seconds).

**To refresh an expired URL:**
```javascript
const response = await fetch(`/s3/file/${encodeURIComponent(s3Key)}`);
const { url } = await response.json();
```

## 🚀 Frontend Integration Example

### Uploading Files from Frontend
```typescript
const formData = new FormData();
files.forEach(file => formData.append('files', file));

const response = await fetch(
  `https://${projectId}.supabase.co/functions/v1/make-server-4dd0bfb3/s3/upload-multiple`,
  {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${publicAnonKey}` },
    body: formData
  }
);

const { groupId, files } = await response.json();
// Store groupId for later retrieval
```

### Refreshing Expired URLs
```typescript
async function refreshS3Url(s3Key: string) {
  const response = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-4dd0bfb3/s3/file/${encodeURIComponent(s3Key)}`,
    {
      headers: { 'Authorization': `Bearer ${publicAnonKey}` }
    }
  );
  
  const { url } = await response.json();
  return url;
}
```

## 🔍 Debugging

### Check if File Exists in S3
```typescript
const s3Key = 'course-files/abc123_myfile.pdf';
const response = await fetch(`/s3/file/${encodeURIComponent(s3Key)}`);

if (response.ok) {
  console.log('File exists, here\'s the URL');
} else {
  console.log('File not found in S3');
}
```

### List Files by Prefix
```typescript
const response = await fetch('/s3/files?prefix=course-files');
const { files, count } = await response.json();
console.log(`Found ${count} course files`);
```

## 🛠️ Common Issues & Solutions

### Issue: "Access Denied" when accessing S3 URL
**Solution**: The presigned URL expired. Refresh it using `GET /s3/file/:s3Key`

### Issue: File upload fails with 403
**Solution**: Check AWS credentials are correctly set in environment variables

### Issue: Mobile scan shows "Configuration Error"
**Solution**: This is now obsolete - the app no longer needs Uploadcare config

### Issue: Old Uploadcare uploads not working
**Solution**: Legacy support is maintained. Check the `scan_session` has `groupUuid` set

## 📊 Monitoring

### Check S3 Usage
Login to AWS Console → S3 → `amplify-growth1-dev-f49e7-deployment`

### Cost Estimation
- Storage: ~$0.023 per GB per month
- GET requests: $0.0004 per 1,000 requests
- PUT requests: $0.005 per 1,000 requests
- Data transfer OUT: First 100GB/month free, then $0.09/GB

**Example**: 
- 1000 PDFs (average 5MB each) = 5GB
- Monthly cost: ~$0.12 storage + minimal request costs

## ✅ Testing Checklist

Test these flows to ensure S3 is working:

1. **Mobile Scan**
   - [ ] Open mobile scan page
   - [ ] Select multiple images
   - [ ] Upload successfully
   - [ ] Files appear in desktop app

2. **Course Upload**
   - [ ] Upload a PDF course file
   - [ ] Check response includes `s3Key` and `s3Url`
   - [ ] Verify ChatPDF Q&A still works

3. **Book Upload**
   - [ ] Upload a textbook
   - [ ] Chapters extracted correctly
   - [ ] Images extracted to S3

4. **URL Refresh**
   - [ ] Wait 8 days (or change expiration for testing)
   - [ ] Try to access old URL (should fail)
   - [ ] Refresh URL using `/s3/file/:s3Key`
   - [ ] New URL works

## 🎓 Best Practices

1. **Always store `s3Key` alongside URLs** in your database
2. **Refresh URLs on 403/404 errors** automatically
3. **Use meaningful prefixes** when uploading files
4. **Set up S3 lifecycle policies** to archive old files
5. **Enable S3 versioning** for important documents (optional)

## 🔐 Security Notes

- ✅ Presigned URLs are time-limited (7 days)
- ✅ AWS credentials are never exposed to frontend
- ✅ All uploads go through authenticated backend
- ✅ Files are private by default
- ⚠️ Anyone with a presigned URL can access the file (for 7 days)

## 📞 Support

If you encounter issues:
1. Check AWS credentials in Supabase environment variables
2. Verify S3 bucket exists and is accessible
3. Check server logs for detailed error messages
4. Ensure AWS region matches bucket region

## 🎉 Benefits You're Now Getting

✅ **No more Uploadcare costs** - Save subscription fees
✅ **Full data ownership** - All files in your AWS account
✅ **Unlimited scalability** - S3 scales automatically
✅ **Better reliability** - 99.999999999% durability
✅ **Flexible retention** - Easy to implement archival policies
✅ **Better integration** - Direct AWS ecosystem access

---

**Ready for Step 2?** ✨
Step 2 will focus on optimization, caching, and advanced S3 features!