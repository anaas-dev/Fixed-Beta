export interface MaskRect {
  id: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  width: number; // Percentage 0-100
  height: number; // Percentage 0-100
  type: 'occlusion' | 'highlight';
  label?: string; // For "Answer" mode if we want to show a label on hover or click
}

export interface LearningAsset {
  id: string;
  userId: string;
  url: string; // The raw image URL
  fileName: string;
  sourceType: 'upload' | 'pdf_extraction' | 'url';
  createdAt: string;
  masks: MaskRect[];
  tags: string[]; // e.g., "Anatomy", "Chapter 1"
  status: 'processing' | 'ready' | 'error';
  // Optional metadata
  pageNumber?: number;
  originalDocumentId?: string;
  usabilityScore?: number;
}
