import { useState, useRef, useEffect, useMemo } from 'react';
import { ArrowLeft, Plus, Clock, Music } from 'lucide-react';
import { CourseInfoSidebar } from './CourseInfoSidebar';
import { ChapterList } from './ChapterList';
import { CourseReader } from './CourseReader';
import { MindMapViewer } from './MindMapViewer';
import { ChapterSummaryDialog } from './ChapterSummaryDialog';
import { CourseDocumentsDialog } from './CourseDocumentsDialog';
import { AddDocumentDialog } from './AddDocumentDialog';
import { DocumentViewerDialog } from './DocumentViewerDialog';
import { PracticeOptionsDialog } from './PracticeOptionsDialog';
import { PomodoroTimerDialog } from '../dashboard/PomodoroTimerDialog';
import { TimeReviewDialog } from '../dashboard/TimeReviewDialog';
import { PracticeSession, type PracticeModeType, type PracticeItem } from './practice/PracticeSession';
import { usePracticeBank } from '../../context/PracticeBankContext';
import { useMemoryEngine, inferItemId } from '../../context/MemoryEngineContext';
import { useTimeTracking } from '../../context/TimeTrackingContext';
import { useLanguage } from '../../context/LanguageContext';
import { toast } from "sonner";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { supabase } from '../../utils/supabaseClient';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { useProcessing } from '../../context/ProcessingContext';
import { extractImagesFromPdf } from '@/utils/pdf-extractor';
import { ToolsBar } from '../dashboard/ToolsBar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const MOCK_CHAPTERS = [
  { 
      id: 1, 
      title: "1. Introduction", 
      content: "The thoracic cavity houses vital organs including the heart, lungs, and major vessels. Its central compartment, the mediastinum, contains structures critical for respiration and circulation." 
  },
  { 
      id: 2, 
      title: "2. Boundaries of the Thoracic Cavity",
      content: "The thoracic cavity is bounded by the thoracic inlet superiorly, the diaphragm inferiorly, the ribs and intercostal spaces laterally, and the sternum and vertebral column anteriorly and posteriorly."
  },
  { 
      id: 3, 
      title: "3. Subdivisions of the Thoracic Cavity",
      content: "It is divided into two pleural cavities (containing the lungs) and the mediastinum centrally."
  },
  { 
      id: 4, 
      title: "4. Mediastinum",
      content: "The mediastinum is divided into four parts:\n\n### 4.1 Superior Mediastinum\nContains the thymus, great vessels (aortic arch, brachiocephalic veins, SVC), trachea, esophagus, thoracic duct, and vagus and phrenic nerves.\n\n### 4.2 Anterior Mediastinum\nLocated between the sternum and pericardium, it contains loose connective tissue, fat, lymph nodes, and remnants of the thymus.\n\n### 4.3 Middle Mediastinum\nHouses the heart enclosed by pericardium, ascending aorta, pulmonary trunk, SVC, main bronchi, and phrenic nerves.\n\n### 4.4 Posterior Mediastinum\nContains the descending thoracic aorta, esophagus, thoracic duct, azygos and hemiazygos veins, and sympathetic trunks."
  },
  { 
      id: 5, 
      title: "5. Clinical Correlations",
      content: "Understanding the relationships within the mediastinum is crucial for diagnosing and treating thoracic conditions such as mediastinitis, tumors, and vascular anomalies."
  },
  { 
      id: 6, 
      title: "6. Summary",
      content: "The thoracic cavity and mediastinum are complex regions with vital structures. Mastery of their anatomy is essential for clinical practice."
  },
];

interface CourseDetailViewProps {
  course: any;
  onBack: () => void;
  onNavigate?: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onUpdateCourse?: (course: any) => void;
  onOpenChat?: (message: string, sourceId?: string, image?: string, documentUrl?: string) => void;
}

export function CourseDetailView({ course, onBack, onNavigate, onAddClick, onClockClick, onUpdateCourse, onOpenChat }: CourseDetailViewProps) {
  const { language } = useLanguage();
  const { startTracking, stopTracking } = useTimeTracking();
  const { startProcess, stopProcess } = useProcessing();
  const [activeView, setActiveView] = useState<'chapters' | 'mindmap'>('chapters');

  // Start Passive Tracking on Mount
  useEffect(() => {
      startTracking('PASSIVE');
      
      // Debug: Log course data
      console.log(`\n========== COURSE DETAIL VIEW LOADED ==========`);
      console.log(`Course ID: ${course.id}`);
      console.log(`Course Title: ${course.title}`);
      console.log(`Source IDs:`, course.sourceIds);
      console.log(`Number of Chapters: ${course.chapters?.length || 0}`);
      console.log(`Chapters:`, course.chapters);
      console.log(`==============================================\n`);
      
      return () => {
          stopTracking();
          console.log("[CourseDetail] Stopped time tracking on unmount");
      };
  }, [course, startTracking, stopTracking]);
  const [viewingChapterId, setViewingChapterId] = useState<number | null>(null);
  const [summaryChapter, setSummaryChapter] = useState<{id: number, title: string, content?: string} | null>(null);
  
  // Initialize with course documents if available
  const [documents, setDocuments] = useState<{id: string, title: string, type: 'file' | 'url', file?: File, url?: string, source?: 'initial' | 'added'}[]>(() => {
      if (course.documents && Array.isArray(course.documents)) {
          return course.documents.map((doc: any) => ({
              id: doc.id || Math.random().toString(36).substr(2, 9),
              title: doc.name || doc.title || 'Untitled',
              type: doc.type || 'file',
              file: doc.file,
              url: doc.url || '#',
              source: 'initial' as const
          }));
      }
      return [];
  });

  const [chapters, setChapters] = useState(() => {
    if (course.chapters && Array.isArray(course.chapters)) {
      return course.chapters;
    }
    return MOCK_CHAPTERS;
  });
  
  const [isDocumentsDialogOpen, setIsDocumentsDialogOpen] = useState(false);
  const [isAddDocumentDialogOpen, setIsAddDocumentDialogOpen] = useState(false);
  const [isPracticeDialogOpen, setIsPracticeDialogOpen] = useState(false);
  const [isPomodoroDialogOpen, setIsPomodoroDialogOpen] = useState(false);
  const [isTimeReviewDialogOpen, setIsTimeReviewDialogOpen] = useState(false);
  const [activePracticeMode, setActivePracticeMode] = useState<PracticeModeType | null>(null);
  const [selectedPracticeChapter, setSelectedPracticeChapter] = useState<{id: number, title: string} | null>(null);
  const [viewingDocument, setViewingDocument] = useState<{id: string, title: string, type?: 'file' | 'url', file?: File, url?: string} | null>(null);

  // Practice Items State
  const [practiceItems, setPracticeItems] = useState<Record<number, PracticeItem[]>>({});
  const [isGeneratingItems, setIsGeneratingItems] = useState(false);
  const { upsertChapterItems, getAllItems } = usePracticeBank();
  const { getCourseDifficulty, getMemorySnapshot } = useMemoryEngine();
  const difficultyLabel = getCourseDifficulty(String(course.id));

  // Compute live progress based on mastery of practice items
  const [knowledgeProgress, setKnowledgeProgress] = useState(course.progress || 0);

  // Memoize course items to avoid recalculating on every render
  const courseItemsData = useMemo(() => {
      const allItems = getAllItems();
      const courseItems = allItems.filter(entry => String(entry.meta.courseId) === String(course.id));
      
      // Build items by chapter
      const itemsByChapter: Record<number, PracticeItem[]> = {};
      courseItems.forEach(({ meta, item }) => {
          const chId = Number(meta.chapterId);
          if (!itemsByChapter[chId]) itemsByChapter[chId] = [];
          itemsByChapter[chId].push(item);
      });
      
      return { courseItems, itemsByChapter };
  }, [getAllItems, course.id]);

  // Update practice items when course items change
  useEffect(() => {
      setPracticeItems(courseItemsData.itemsByChapter);
  }, [courseItemsData]);

  // Calculate and update knowledge progress
  useEffect(() => {
      const { courseItems } = courseItemsData;
      
      if (courseItems.length === 0) {
          setKnowledgeProgress(course.progress || 0);
          return;
      }

      const memorySnapshot = getMemorySnapshot();
      let totalMastery = 0;
      
      courseItems.forEach(({ meta, item }) => {
          // Infer ID if missing (should be consistent with PracticeSession)
          const itemId = item.id || inferItemId({
              sourceId: meta.sourceId || `practice:${meta.chapterTitle}`, 
              question: item.question, 
              answer: item.answer 
          });
          
          const memoryItem = memorySnapshot.items[itemId];
          if (memoryItem) {
              totalMastery += memoryItem.mastery || 0;
          }
      });
      
      const avgMastery = Math.round(totalMastery / courseItems.length);
      setKnowledgeProgress(avgMastery);
      
  }, [courseItemsData, course.progress, getMemorySnapshot]);

  const handleLaunchPractice = (chapterId: number) => {
    const chapter = chapters.find(c => c.id === chapterId);
    if (chapter) {
      setSelectedPracticeChapter({ id: chapter.id, title: chapter.title });
      setIsPracticeDialogOpen(true);
    }
  };

  const handlePracticeOptionSelect = async (option: string) => {
    if (!selectedPracticeChapter) return;

    const chapterId = selectedPracticeChapter.id;
    const existingItems = practiceItems[chapterId];

    // Prevent duplicate requests
    if (isGeneratingItems) {
        console.log("[Practice Items] Generation already in progress, skipping");
        return;
    }

    if (existingItems && existingItems.length > 0) {
        console.log(`[Practice Items] Using ${existingItems.length} existing items for chapter ${chapterId}`);
        setIsPracticeDialogOpen(false);
        setActivePracticeMode(option as PracticeModeType);
        return;
    }

    // Need to generate items
    console.log(`[Practice Items] Starting generation for chapter ${chapterId}`);
    setIsGeneratingItems(true);
    const chapter = chapters.find(c => c.id === chapterId);
    
    // Find the sourceId linked to this chapter or default to the first one
    // In our mock/generated data, chapters might have a documentId
    // If not, we fall back to the first available sourceId from the course
    let sourceId = (chapter as any)?.documentId;
    if (!sourceId && course.sourceIds && course.sourceIds.length > 0) {
        sourceId = course.sourceIds[0];
    }

    if (!sourceId) {
        console.error(`[Practice Items] CRITICAL ERROR: No sourceId available!`);
        console.error(`Chapter documentId: ${(chapter as any)?.documentId}`);
        console.error(`Course sourceIds:`, course.sourceIds);
        console.error(`Course has sourceIds: ${course.sourceIds && course.sourceIds.length > 0}`);
        
        toast.error("No document source found. Please ensure the course was created with document uploads.");
        setIsGeneratingItems(false);
        return;
    }
    
    console.log(`[Practice Items] Using sourceId: ${sourceId}`);

    let pid = "";
    try {
        pid = startProcess("Loading practice items...");
        
        // Get user session for dual-token auth (Gatekeeper bypass)
        const { data: { session } } = await supabase.auth.getSession();
        const userToken = session?.access_token;

        const headers: Record<string, string> = {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
        };

        if (userToken) {
            headers['X-User-Token'] = userToken;
        }
        
        // Build comprehensive chapter context
        const chapterContent = (chapter as any)?.content || '';
        const chapterTitle = chapter?.title || `Chapter ${chapterId}`;
        const chapterContext = chapterContent 
            ? `# ${chapterTitle}\n\n${chapterContent}` 
            : `# ${chapterTitle}\n\nNo detailed content available.`;
        
        console.log(`[Practice Items] Requesting generation - SourceId: ${sourceId}, Context length: ${chapterContext.length} chars`);
        
        // Request practice items (will use cached if available)
        const res = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-practice-items`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                courseId: String(course.id),
                sourceId,
                chapterId,
                chapterContext,
                language,
                quantity: 'many', // Request more items
                mode: option,
                forceRegenerate: false
            })
        });

        if (!res.ok) {
            const errorText = await res.text();
            console.error(`[Practice Items] Backend error (${res.status}):`, errorText);
            throw new Error(`Failed to generate practice items: ${res.status}`);
        }

        const data = await res.json();
        console.log(`[Practice Items] Received response:`, { itemCount: data.items?.length, cached: data.cached });
        
        // Validate response structure
        if (!data || typeof data !== 'object') {
            throw new Error("Invalid response format from backend");
        }
        
        if (!data.items || !Array.isArray(data.items)) {
            console.error("[Practice Items] Invalid items structure:", data);
            throw new Error("Backend returned invalid items format");
        }
        
        if (data.items.length === 0) {
            console.error("[Practice Items] Empty items array");
            throw new Error("No practice items were generated. Please try again.");
        }
        
        // Validate each item has required fields
        const validItems = data.items.filter((item: any) => 
            item && 
            typeof item === 'object' && 
            item.question && 
            item.answer && 
            item.type
        );
        
        if (validItems.length === 0) {
            console.error("[Practice Items] No valid items in response:", data.items);
            throw new Error("Generated items are missing required fields");
        }
        
        if (validItems.length < data.items.length) {
            console.warn(`[Practice Items] Filtered out ${data.items.length - validItems.length} invalid items`);
        }
        
        setPracticeItems(prev => ({
            ...prev,
            [chapterId]: validItems
        }));
        
        // Update PracticeBankContext
        upsertChapterItems({
          courseId: String(course.id),
          courseTitle: course.title,
          chapterId,
          chapterTitle: chapter?.title || `Chapter ${chapterId}`,
          sourceId: sourceId || undefined, 
          subject: course.subject || course.title,
          items: validItems,
        });

        stopProcess(pid);
        
        // Show success message
        if (data.cached) {
            console.log(`Loaded ${validItems.length} cached practice items for chapter ${chapterId}`);
        } else {
            console.log(`Generated ${validItems.length} new practice items for chapter ${chapterId}`);
        }
        
        setIsPracticeDialogOpen(false);
        setActivePracticeMode(option as PracticeModeType);

    } catch (error) {
        console.error("[Practice Items] Generation failed:", error);
        if (pid) stopProcess(pid);
        
        const errorMessage = error instanceof Error ? error.message : "Failed to generate practice items. Please try again.";
        toast.error(errorMessage);
    } finally {
        setIsGeneratingItems(false);
    }
  };

  const handleAddDocument = (title: string, file: File | null, url?: string) => {
      const newDoc = {
        id: Math.random().toString(36).substr(2, 9),
        title: title,
        type: (file ? 'file' : 'url') as 'file' | 'url',
        file: file || undefined,
        url: url || (file ? URL.createObjectURL(file) : '#'),
        source: 'added' as const
      };
      
      const updatedDocuments = [...documents, newDoc];
      setDocuments(updatedDocuments);
      
      const newChapterId = chapters.length > 0 ? Math.max(...chapters.map(c => c.id)) + 1 : 1;
      const newChapter = {
          id: newChapterId,
          title: `${newChapterId}. ${title}`,
          documentId: newDoc.id
      };
      
      const updatedChapters = [...chapters, newChapter];
      setChapters(updatedChapters);

      if (onUpdateCourse) {
          onUpdateCourse({
              ...course,
              documents: updatedDocuments,
              chapters: updatedChapters
          });
      }

      toast.success("Document added and new chapter created");

      // Auto-extract images from PDF
      if (file && (file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.endsWith('.docx'))) {
          toast.promise(
              async () => {
                  const extractedImages = await extractImagesFromPdf(file, "user", newDoc.id);
                  if (extractedImages.length === 0) throw new Error("No images found in document");
                  
                  const libraryItems = extractedImages.map(img => ({
                      url: img.url,
                      courseId: course.id,
                      title: `Extracted from ${title} (Page ${img.page || '?'})`,
                      sourceDocumentId: newDoc.id
                  }));

                  if (libraryItems.length > 0) {
                      await fetch(`${supabaseFunctionsUrl}/library/images`, {
                          method: 'POST',
                          headers: { 
                              'Authorization': `Bearer ${publicAnonKey}`,
                              'Content-Type': 'application/json'
                          },
                          body: JSON.stringify({ images: libraryItems })
                      });
                      
                      // Refresh library
                      const res = await fetch(`${supabaseFunctionsUrl}/library/images?courseId=${course.id}`, {
                          headers: { 'Authorization': `Bearer ${publicAnonKey}` }
                      });
                      if (res.ok) {
                          const data = await res.json();
                          setLibraryImages(data.images);
                      }
                  }
                  return `${extractedImages.length} images extracted to library`;
              },
              {
                  loading: 'Extracting images from document...',
                  success: (msg) => msg,
                  error: (err) => `Failed to extract images: ${err.message}`
              }
          );
      }
  };

  const handleAddDocumentClick = () => {
    if (documents.length >= 5) {
      toast.error("You already imported 5 documents which is the maximum document per course");
      return;
    }
    setIsAddDocumentDialogOpen(true);
  };

  const handleRemoveDocument = (id: string) => {
    const updatedDocuments = documents.filter(doc => doc.id !== id);
    setDocuments(updatedDocuments);
    
    // Also remove associated chapter if any
    const updatedChapters = chapters.filter(c => c.documentId !== id);
    setChapters(updatedChapters);

    if (onUpdateCourse) {
        onUpdateCourse({
            ...course,
            documents: updatedDocuments,
            chapters: updatedChapters
        });
    }

    toast.success("Document removed");
  };

  if (viewingChapterId !== null) {
      return (
          <CourseReader 
            title={course.title || "Course Reader"} 
            onBack={() => setViewingChapterId(null)} 
            initialChapterId={viewingChapterId}
            chapters={chapters}
            onOpenChat={(msg) => {
                // Try to find a sourceId from the chapters. 
                // We default to the first available documentId.
                const sourceId = chapters.find((c: any) => c.documentId)?.documentId;
                const doc = documents.find(d => d.id === sourceId);
                if (onOpenChat) onOpenChat(msg, sourceId, undefined, doc?.url);
            }}
          />
      );
  }

  if (activePracticeMode) {
      // Find sourceId for the current chapter
      const chapter = chapters.find(c => c.id === selectedPracticeChapter?.id);
      const sourceId = (chapter as any)?.documentId || course.sourceIds?.[0];

      return (
          <PracticeSession 
            mode={activePracticeMode}
            chapterTitle={selectedPracticeChapter?.title}
            items={selectedPracticeChapter ? practiceItems[selectedPracticeChapter.id] : []}
            sourceId={sourceId}
            chapters={chapters}
            documents={documents}
            onExit={() => setActivePracticeMode(null)}
          />
      );
  }

  if (activeView === 'mindmap') {
      return (
          <MindMapViewer 
            rootTitle={course.title} 
            courseId={course.id}
            chapters={chapters.map(c => ({
                ...c,
                items: practiceItems[c.id] || []
            }))}
            onBack={() => setActiveView('chapters')}
            height="100vh"
          />
      );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 bg-[#2e1065]/50 border border-white/10 rounded-full text-white/60 hover:text-white hover:bg-[#2e1065] transition-colors"
          >
            <ArrowLeft size={16} />
            <span className="text-sm font-medium">Back to Courses</span>
          </button>
          
          <h1 className="text-2xl font-bold text-white">{course.title}</h1>
          
          <span className="px-3 py-1 bg-white/10 text-white/60 rounded-full text-xs font-medium">
            {course.category}
          </span>
          <span className="px-3 py-1 bg-white/10 text-white/60 rounded-full text-xs font-medium ml-2">
            Difficulty: {difficultyLabel}
          </span>
        </div>

        <ToolsBar 
            onAddClick={onAddClick}
            onClockClick={onClockClick || (() => setIsPomodoroDialogOpen(true))}
            onWellbeingClick={() => onNavigate && onNavigate('Wellbeing')}
            onProfileClick={() => onNavigate && onNavigate('Settings')}
            theme="dark"
        />
      </div>

      {/* Content Layout */}
      <div className="grid grid-cols-12 gap-8 flex-1">
        {/* Left Sidebar (Course Info) - 4 columns */}
        <div className="col-span-4 lg:col-span-3">
            <CourseInfoSidebar 
                course={course} 
                chapters={chapters}
                onLaunchCourse={() => setViewingChapterId(1)} 
                documents={documents}
                onOpenDocuments={() => setIsDocumentsDialogOpen(true)}
                onNavigate={onNavigate}
                onAddDocument={handleAddDocumentClick}
                onRemoveDocument={handleRemoveDocument}
                onOpenMindMap={() => setActiveView('mindmap')}
                onUpdateCourse={onUpdateCourse}
            />
        </div>

        {/* Main Content (Chapters) - 8 columns */}
        <div className="col-span-8 lg:col-span-9 space-y-8">
            {/* Knowledge Bar */}
            <div className="bg-[#1e1b4b]/50 border border-white/10 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-wider">
                    Knowledge
                    </label>
                    <span className="text-xs font-bold text-white/80">{knowledgeProgress}%</span>
                </div>
                <div className="w-full bg-black/20 rounded-full h-2 border border-white/5 overflow-hidden">
                    <div 
                    className="bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] h-full rounded-full shadow-[0_0_10px_rgba(217,70,239,0.5)] transition-all duration-1000" 
                    style={{ width: `${knowledgeProgress}%` }}
                    />
                </div>
            </div>

            {/* View Toggle Removed as requested */}

            <>





            <ChapterList 
                chapters={chapters}
                onLaunchPractice={handleLaunchPractice}
                onViewSummary={setSummaryChapter}
                onViewChapter={setViewingChapterId}
                documents={documents.filter(d => d.source === 'added')}
                onAddDocument={handleAddDocumentClick}
                onViewDocument={setViewingDocument}
                totalDocumentCount={documents.length}
            />
            </>
        </div>
      </div>
      
      {summaryChapter && (
        <ChapterSummaryDialog 
            isOpen={!!summaryChapter}
            onClose={() => setSummaryChapter(null)}
            chapterTitle={summaryChapter.title}
            chapterContent={summaryChapter.content}
        />
      )}

      <PracticeOptionsDialog 
        isOpen={isPracticeDialogOpen}
        onClose={() => setIsPracticeDialogOpen(false)}
        chapterTitle={selectedPracticeChapter?.title}
        onSelectOption={handlePracticeOptionSelect}
        isLoading={isGeneratingItems}
      />

      <CourseDocumentsDialog 
        isOpen={isDocumentsDialogOpen}
        onClose={() => setIsDocumentsDialogOpen(false)}
        documents={documents}
        onRemoveDocument={handleRemoveDocument}
        onViewDocument={setViewingDocument}
        onSave={() => {
            // Logic to save documents if needed, currently they are already in state
            toast.success("Changes saved");
        }}
      />

      <AddDocumentDialog 
        isOpen={isAddDocumentDialogOpen}
        onClose={() => setIsAddDocumentDialogOpen(false)}
        onAdd={handleAddDocument}
      />

      <PomodoroTimerDialog 
        isOpen={isPomodoroDialogOpen}
        onClose={() => setIsPomodoroDialogOpen(false)}
      />

      <TimeReviewDialog 
        isOpen={isTimeReviewDialogOpen}
        onClose={() => setIsTimeReviewDialogOpen(false)}
      />

      <DocumentViewerDialog
        isOpen={!!viewingDocument}
        onClose={() => setViewingDocument(null)}
        document={viewingDocument}
      />
    </div>
  );
}