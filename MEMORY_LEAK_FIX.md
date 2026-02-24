# Memory Leak Fix Required

## Location
File: `/src/app/components/courses/AddCourseDialog.tsx`
Lines: 486-520

## Problem
The loop starting at line 487 is causing memory exhaustion by pre-loading all practice items for all chapters after they've been migrated to permanent storage.

## The Problematic Code
```typescript
// Load migrated items into PracticeBankContext
for (const migration of migrateData.migrations) {
    if (migration.success && migration.itemCount > 0) {
        const chapter = newCourse.chapters.find((ch: any) => ch.id === migration.chapterId);
        if (chapter) {
            // Fetch the stored items
            const itemsRes = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-practice-items`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    courseId: String(newCourseId),
                    chapterId: chapter.id,
                    chapterContext: chapter.title
                })
            });
            
            if (itemsRes.ok) {
                const itemsData = await itemsRes.json();
                if (itemsData.items && itemsData.items.length > 0) {
                    upsertChapterItems({
                        courseId: String(newCourseId),
                        courseTitle: newCourse.title,
                        chapterId: chapter.id,
                        chapterTitle: chapter.title,
                        sourceId: chapter.documentId || newCourse.sourceIds?.[0],
                        subject: newCourse.category,
                        items: itemsData.items
                    });
                }
            }
        }
    }
}
```

## The Fix
**DELETE lines 486-520** (the entire loop and duplicate toast)

The section should look like this after the fix:

```typescript
if (migrateRes.ok) {
    const migrateData = await migrateRes.json();
    console.log(`Migrated practice items: ${migrateData.totalMigrated}/${newCourse.chapters.length} chapters`);
    
    // Practice items are now stored permanently in backend
    // They will be loaded on-demand by PracticeBankContext when needed
    
    toast.success(`Practice items ready for all chapters!`);
}
```

## Why This Fixes It
1. **Prevents memory exhaustion** - Not loading 50+ items per chapter × multiple chapters all at once
2. **Respects "Generate Once" strategy** - Items are generated and stored, not re-fetched
3. **Lazy loading** - PracticeBankContext will load items only when the user actually needs them
4. **Removes duplicate toast** - There are currently TWO success toasts (lines 484 and 520)
