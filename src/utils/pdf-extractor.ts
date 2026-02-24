import { projectId, publicAnonKey } from '@/utils/supabase/info';

export interface ExtractedImageResult {
    url: string;
    imageId: string;
    page?: number;
    width?: number;
    height?: number;
    mime: string;
}

/**
 * Extracts images from PDF or DOCX using the backend service.
 * Returns a list of objects containing signed URLs to the images stored in Supabase.
 */
export async function extractImagesFromDocument(file: File, userId?: string, documentId?: string): Promise<ExtractedImageResult[]> {
    const formData = new FormData();
    formData.append('file', file);
    if (userId) formData.append('userId', userId);
    if (documentId) formData.append('documentId', documentId);

    try {
        const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/doc-images/extract`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
            },
            body: formData
        });

        if (!response.ok) {
            const err = await response.text();
            throw new Error(`Extraction failed: ${err}`);
        }

        const data = await response.json();
        return data.images || [];

    } catch (error) {
        console.error("Backend extraction failed:", error);
        throw error;
    }
}

// Re-export as a function for compatibility
export async function extractImagesFromPdf(file: File, userId?: string, documentId?: string): Promise<ExtractedImageResult[]> {
    return extractImagesFromDocument(file, userId, documentId);
}
