import { useState, useEffect, useRef } from 'react';
import { Plus, Book, GraduationCap, ArrowLeft, Check, ChevronsUpDown, FileText, Upload, Link, Youtube, X, Trash2, LoaderCircle, Image as ImageIcon, QrCode, Smartphone, ScanLine } from 'lucide-react';
import QRCode from "react-qr-code";
import { cn } from "../ui/utils";
import type { Subject } from './SubjectsList';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { toast } from "sonner";
import { usePracticeBank } from '../../context/PracticeBankContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProcessing } from '../../context/ProcessingContext';
import { 
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { supabase } from '../../utils/supabaseClient';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as brandingLogo } from '@/assets/images';

interface AddCourseDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: Subject[];
  courses?: any[];
  onAddCourse: (course: any) => void;
  onUpdateCourse?: (course: any) => void;
  onCreateSubjectRequest: () => void;
  initialSubject?: string;
}

interface Document {
  id: string;
  name: string;
  type: 'file' | 'url';
  icon: any;
  file?: File;
  url?: string;
}

interface BookCourse {
    id: string;
    name: string;
    startPage?: number;
    endPage?: number;
}

export function AddCourseDialog({
  isOpen,
  onOpenChange,
  subjects,
  courses = [],
  onAddCourse,
  onUpdateCourse,
  onCreateSubjectRequest,
  initialSubject
}: AddCourseDialogProps) {
  const { language } = useLanguage();
  const { startProcess, updateProcess, stopProcess } = useProcessing();
  const [addStep, setAddStep] = useState<'selection' | 'upload' | 'form'>('form');
  const [addType, setAddType] = useState<'Course' | 'Book' | 'Exam'>('Course');
  
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("");
  const [examContent, setExamContent] = useState("");
  const [examFile, setExamFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'upload' | 'scan'>('upload');
  const [examAssignmentType, setExamAssignmentType] = useState<'subject' | 'course'>('subject');
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [isCourseComboboxOpen, setIsCourseComboboxOpen] = useState(false);
  
  // Book specific state
  const [bookCourses, setBookCourses] = useState<BookCourse[]>([{ id: '1', name: '' }]);
  const [selectingPageFor, setSelectingPageFor] = useState<{ id: string, type: 'start' | 'end' } | null>(null);
  const [extractedBookImages, setExtractedBookImages] = useState<any[]>([]);
  
  // Document Upload State
  const [documents, setDocuments] = useState<Document[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bookFileInputRef = useRef<HTMLInputElement>(null);

  const [scanSessionId, setScanSessionId] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<'pending' | 'scanning' | 'uploading' | 'completed'>('pending');

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setAddStep('selection');
      setCourseTitle("");
      setCourseCategory(initialSubject || "");
      setExamAssignmentType('subject');
      setSelectedCourseId("");
      setDocuments([]);
      setExamContent("");
      setExamFile(null);
      setInputMode('upload');
      setUrlInput("");
      setBookCourses([{ id: Math.random().toString(36).substr(2, 9), name: '' }]);
      setScanSessionId(null);
      setScanStatus('pending');
    }
  }, [isOpen]);

  const createScanSession = () => {
      fetch(`${supabaseFunctionsUrl}/scan-sessions/create`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${publicAnonKey}` },
          body: JSON.stringify({ userId: 'current-user', examId: 'temp' })
      })
      .then(res => res.json())
      .then(data => {
          if (data.session_id) {
              setScanSessionId(data.session_id);
              setScanStatus('pending');
          }
      })
      .catch(err => console.error("Failed to create scan session", err));
  };

  useEffect(() => {
      if (inputMode === 'scan' && !scanSessionId) {
          createScanSession();
      }
  }, [inputMode]);

  useEffect(() => {
      if (!scanSessionId || scanStatus === 'completed') return;

      const interval = setInterval(async () => {
          try {
              const res = await fetch(`${supabaseFunctionsUrl}/scan-sessions/${scanSessionId}/status`, {
                  headers: { 'Authorization': `Bearer ${publicAnonKey}` }
              });
              
              if (res.status === 410) {
                  // Expired, recreate
                  console.log("Session expired, refreshing...");
                  clearInterval(interval);
                  createScanSession();
                  return;
              }

              if (res.ok) {
                  const data = await res.json();
                  if (data.status === 'completed') {
                      setScanStatus('completed');
                      clearInterval(interval);
                      toast.success("Document successfully imported.");
                      
                      // Handle file - assuming group UUID
                      if (data.groupUuid) {
                          // Determine if it's exam mode or course mode
                          if (addType === 'Exam') {
                              // Use the group URL as content for now, or fetch to get blob
                              // For simplicity in this demo, set content as URL
                              const uploaderUrl = (import.meta && import.meta.env && import.meta.env.VITE_UPLOADER_URL) || 'https://ucarecdn.com';
                              const fileUrl = `${uploaderUrl}/${data.groupUuid}/`;
                              setExamContent(`[Scanned Document](${fileUrl})`);
                              setInputMode('upload'); 
                          } else {
                              // Course mode
                              const uploaderUrl = (import.meta && import.meta.env && import.meta.env.VITE_UPLOADER_URL) || 'https://ucarecdn.com';
                                  setDocuments(prev => [...prev, {
                                  id: data.groupUuid,
                                  name: "Scanned Document",
                                  type: 'url',
                                  icon: FileText,
                                  url: `${uploaderUrl}/${data.groupUuid}/`
                              }]);
                              setInputMode('upload');
                          }
                      }
                  } else if (data.status === 'uploading') {
                       setScanStatus('uploading');
                  } else if (data.status === 'scanning') {
                       setScanStatus('scanning');
                  }
              }
          } catch (e) { console.error(e); }
      }, 3000);

      return () => clearInterval(interval);
  }, [scanSessionId, scanStatus, addType]);

  const handleTypeSelect = (type: 'Course' | 'Book' | 'Exam') => {
      setAddType(type);
      setAddStep('form');
  };

  const handleAddBookCourseEntry = () => {
      setBookCourses([...bookCourses, { id: Math.random().toString(36).substr(2, 9), name: '' }]);
  };

  const handleRemoveBookCourseEntry = (id: string) => {
      if (bookCourses.length > 1) {
        setBookCourses(bookCourses.filter(c => c.id !== id));
      }
  };

  const handleBookCourseNameChange = (id: string, name: string) => {
      setBookCourses(bookCourses.map(c => c.id === id ? { ...c, name } : c));
  };

  const handlePageSelect = (pageNumber: number) => {
    if (!selectingPageFor) return;
    
    setBookCourses(courses => courses.map(c => {
        if (c.id === selectingPageFor.id) {
            return {
                ...c,
                [selectingPageFor.type === 'start' ? 'startPage' : 'endPage']: pageNumber
            };
        }
        return c;
    }));
    
    // Auto advance or close logic could go here
    // For now, let's keep selecting until user clicks elsewhere or changes field
  };

  const { upsertChapterItems } = usePracticeBank();

  // Helper function to upload with progress tracking
  const uploadWithProgress = (url: string, formData: FormData, headers: Record<string, string> = {}, fileName: string = ''): Promise<any> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      
      // Track upload start
      xhr.upload.addEventListener('loadstart', () => {
        console.log('[Upload] Upload started');
      });
      
      // Handle completion
      xhr.addEventListener('load', () => {
        console.log('[Upload] Load event fired. Status:', xhr.status, 'ReadyState:', xhr.readyState);
        
        if (xhr.status >= 200 && xhr.status < 300) {
          console.log('[Upload] Upload successful! Response length:', xhr.responseText?.length);
          
          try {
            const response = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (e) {
            console.log('[Upload] Response is not JSON, returning as text');
            resolve(xhr.responseText);
          }
        } else {
          console.error('[Upload] Failed with status:', xhr.status, 'Response:', xhr.responseText);
          reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
        }
      });
      
      // Handle errors
      xhr.addEventListener('error', (e) => {
        console.error('[Upload] XHR error event:', e, 'Status:', xhr.status, 'ReadyState:', xhr.readyState);
        reject(new Error(`Upload failed - Network error. Status: ${xhr.status}`));
      });
      
      xhr.addEventListener('abort', () => {
        reject(new Error('Upload aborted'));
      });
      
      // Open and send
      xhr.open('POST', url);
      
      // Set a longer timeout for large file uploads (10 minutes)
      xhr.timeout = 600000;
      
      xhr.addEventListener('timeout', () => {
        console.error('[Upload] Request timed out after 10 minutes');
        reject(new Error('Upload timed out - file may be too large or network is slow'));
      });
      
      // Log the request details
      console.log('[Upload] Starting upload to:', url);
      console.log('[Upload] Headers:', headers);
      
      Object.keys(headers).forEach(key => {
        xhr.setRequestHeader(key, headers[key]);
      });
      
      // Log FormData contents (only keys, not full data)
      const formDataKeys: string[] = [];
      formData.forEach((value, key) => {
        formDataKeys.push(key);
      });
      console.log('[Upload] FormData keys:', formDataKeys);
      
      xhr.send(formData);
    });
  };

  const handleAddCourse = async () => {
      // Validation logic based on type
      if (addType === 'Exam') {
          if (!courseTitle) {
              toast.error("Please enter exam title");
              return;
          }
          if (inputMode === 'upload' && !examFile && !examContent) {
              toast.error("Please upload an exam file");
              return;
          }
          
          if (examAssignmentType === 'subject' && !courseCategory) {
              toast.error("Please select a subject");
              return;
          }
          if (examAssignmentType === 'course' && !selectedCourseId) {
              toast.error("Please select a course");
              return;
          }

          setIsSubmitting(true);
          try {
              let res;
              
              // If we have a file that's not just text content we read manually
              if (examFile && !examContent) {
                  // Use FormData for file upload with progress tracking
                  const formData = new FormData();
                  formData.append('title', courseTitle);
                  if (examAssignmentType === 'subject') formData.append('subject', courseCategory);
                  if (examAssignmentType === 'course') formData.append('courseId', selectedCourseId);
                  formData.append('file', examFile);
                  
                  // Upload with progress tracking
                  const data = await uploadWithProgress(
                      `${supabaseFunctionsUrl}/resource/past-exam/add`,
                      formData,
                      { 'Authorization': `Bearer ${publicAnonKey}` },
                      examFile.name
                  );
                  
                  res = { ok: true, json: async () => data };
          } else {
              // JSON fallback for text content
              res = await fetch(`${supabaseFunctionsUrl}/resource/past-exam/add`, {
                      method: 'POST',
                      headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${publicAnonKey}`
                      },
                      body: JSON.stringify({
                          title: courseTitle,
                          subject: examAssignmentType === 'subject' ? courseCategory : undefined,
                          courseId: examAssignmentType === 'course' ? selectedCourseId : undefined,
                          content: examContent || "File uploaded (processing pending)"
                      })
                  });
              }

              if (!res.ok) throw new Error("Failed to add past exam");

              toast.success("Past exam added successfully");
              onOpenChange(false);
          } catch (e) {
              console.error(e);
              toast.error("Failed to add past exam");
          } finally {
              setIsSubmitting(false);
          }
          return;
      }

      if (addType === 'Book') {
          if (!courseCategory) return;
          const validCourses = bookCourses.filter(c => c.name.trim() !== "");
          if (validCourses.length === 0) return;

          onOpenChange(false);
          
          const pid = startProcess(`Processing book courses...`);

          // Process extracted images
          const extractedDocs: Document[] = (extractedBookImages || []).map((img: any, idx: number) => ({
               id: `img-${Math.random()}`,
               name: img.name || `Figure ${idx + 1}`,
               type: 'url',
               icon: ImageIcon,
               url: img.url
          }));

          setTimeout(() => {
              validCourses.forEach(c => {
                   const newCourse = {
                        id: Math.random(),
                        title: c.name, // Just use the course name since we removed book title
                        category: courseCategory,
                        progress: 0,
                        difficulty: "Medium" as const,
                        type: 'Book',
                        documents: extractedDocs,
                        chapters: []
                   };
                   onAddCourse(newCourse);
              });
              stopProcess(pid);
              toast.success(`Added ${validCourses.length} courses to library`);
          }, 1500);
      } else {
          // Add single course
          if (!courseTitle || !courseCategory) return;

          onOpenChange(false);
    
          // Filter for actual files to upload
          const filesToUpload = documents.filter(d => d.type === 'file' && d.file).map(d => d.file!);
          const urlsToProcess = documents.filter(d => d.type === 'url').map(d => d.name);

          // If no files or URLs, just add empty course
          if (filesToUpload.length === 0 && urlsToProcess.length === 0) {
             const newCourse = {
                  id: Math.random(),
                  title: courseTitle,
                  category: courseCategory,
                  progress: 0,
                  difficulty: "Medium" as const,
                  type: addType,
                  documents: documents,
                  chapters: []
              };
              toast.info(`Course "${courseTitle}" created (no documents to analyze).`);
              onAddCourse(newCourse);
              return;
          }

          const pid = startProcess(`Creating course "${courseTitle}" and analyzing ${filesToUpload.length + urlsToProcess.length} documents...`, 10, "5 mins");

          const formData = new FormData();
          filesToUpload.forEach(file => {
              formData.append("files", file);
          });
          urlsToProcess.forEach(url => {
              formData.append("urls", url);
          });

          // Optimistically Add Course
          const newCourseId = Math.random();
          const optimisticCourse = {
              id: newCourseId,
              title: courseTitle,
              category: courseCategory,
              progress: 0,
              difficulty: "Medium" as const,
              type: addType,
              documents: documents,
              chapters: [],
              sourceIds: [],
              extractedImages: [],
              isProcessing: true
          };
          onAddCourse(optimisticCourse);

          try {
               if (!projectId || !publicAnonKey) {
                   throw new Error("Supabase configuration is missing. Please refresh the page.");
               }
               
               console.log(`Calling server at: ${supabaseFunctionsUrl}/chatpdf/process-course`);
               
               // Upload with progress tracking
               let data;
               try {
                   // Validate files before upload
                   console.log('[Course Upload] Files to upload:', filesToUpload.length);
                   filesToUpload.forEach((file, idx) => {
                       console.log(`[Course Upload] File ${idx}: ${file.name}, Size: ${file.size} bytes, Type: ${file.type}`);
                       if (file.size === 0) {
                           throw new Error(`File "${file.name}" is empty (0 bytes). Please select a valid file.`);
                       }
                   });
                   
                   // Get file names for display
                   const fileNames = filesToUpload.map(f => f.name).join(', ');
                   const displayName = filesToUpload.length > 0 ? fileNames : 'Documents';
                   
                   data = await uploadWithProgress(
                       `${supabaseFunctionsUrl}/chatpdf/process-course`,
                       formData,
                       { 'Authorization': `Bearer ${publicAnonKey}` },
                       displayName
                   );
                   
                   console.log('[Course Upload] Upload successful, received data:', data);
               } catch (fetchErr: any) {
                   console.error("[Course Upload] Upload failed:", fetchErr);
                   console.error("[Course Upload] Error stack:", fetchErr.stack);
                   throw new Error(`Failed to upload course documents: ${fetchErr.message || 'Upload error'}`);
               }
              
              // Process extracted images into documents
              const extractedDocs: Document[] = (data.images || []).map((img: any, idx: number) => ({
                  id: `img-${Math.random()}`,
                  name: img.name || `Extracted Figure ${idx + 1}`,
                  type: 'url',
                  icon: ImageIcon,
                  url: img.url
              }));

              const allDocuments = [...documents, ...extractedDocs];
              
              const newCourse = {
                  id: newCourseId,
                  title: courseTitle,
                  category: courseCategory,
                  progress: 0,
                  difficulty: "Medium" as const,
                  type: addType,
                  documents: allDocuments,
                  chapters: data.chapters || [],
                  sourceIds: data.sourceIds || [],
                  extractedImages: [],
                  isProcessing: false
              };

              if (onUpdateCourse) {
                  onUpdateCourse(newCourse);
              }
              
              // Migrate pre-generated practice items from temporary storage to permanent storage
              if (newCourse.chapters.length > 0 && data.practiceItemsGenerated > 0) {
                   updateProcess(pid, `Storing practice items for ${newCourse.chapters.length} chapters...`, 'loading', 40, "30 secs");
                   
                   try {
                       const { data: { session } } = await supabase.auth.getSession();
                       const userToken = session?.access_token;
                       
                       const headers: Record<string, string> = {
                           'Authorization': `Bearer ${publicAnonKey}`,
                           'Content-Type': 'application/json'
                       };
                       
                       if (userToken) {
                           headers['X-User-Token'] = userToken;
                       }

                       const migrateRes = await fetch(`${supabaseFunctionsUrl}/practice/migrate-items`, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify({
                                courseId: String(newCourseId),
                                chapters: newCourse.chapters.map((ch: any) => ({ 
                                    id: ch.id, 
                                    title: ch.title 
                                }))
                            })
                       });
                       
                       if (migrateRes.ok) {
                           const migrateData = await migrateRes.json();
                           console.log(`Migrated practice items: ${migrateData.totalMigrated}/${newCourse.chapters.length} chapters`);
                            
                           // Practice items stored permanently - load on-demand via PracticeBankContext
                           toast.success(`Practice items ready for all chapters!`);
                       }
                   } catch (migrateErr) {
                       console.error("Failed to migrate practice items:", migrateErr);
                       // Non-fatal error, course is still created
                   }
           }
           
           // 1. Generate Auxiliary Content (MindMap, Slides, Podcast)
           if (newCourse.sourceIds && newCourse.sourceIds.length > 0) {
               const sourceId = newCourse.sourceIds[0];
               let generatedMindMap = null;
               let generatedSlides = null;

               // MindMap
               updateProcess(pid, "Designing Mind Map...", 'loading', 85, "30 secs");
               try {
                   const mmRes = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-mindmap`, {
                       method: 'POST',
                       headers: { 'Authorization': `Bearer ${publicAnonKey}`, 'Content-Type': 'application/json' },
                       body: JSON.stringify({ sourceId, courseTitle: newCourse.title })
                   });
                   if (mmRes.ok) {
                       generatedMindMap = await mmRes.json();
                        
                        // Store permanently in backend to avoid regeneration costs
                        try {
                            await fetch(`${supabaseFunctionsUrl}/courses/${newCourseId}/mindmap`, {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${publicAnonKey}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({ mindmap: generatedMindMap })
                            });
                        } catch (storeErr) {
                            console.error("Failed to store mind map:", storeErr);
                        }
                   }
               } catch (e) { console.error("MindMap gen failed", e); }

               // Slides
               updateProcess(pid, "Designing Slides...", 'loading', 87, "45 secs");
               try {
                   const slRes = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-slides`, {
                       method: 'POST',
                       headers: { 'Authorization': `Bearer ${publicAnonKey}`, 'Content-Type': 'application/json' },
                       body: JSON.stringify({ sourceIds: newCourse.sourceIds, courseTitle: newCourse.title })
                   });
                   if (slRes.ok) {
                       const slData = await slRes.json();
                       generatedSlides = slData.slides;
                        
                        // Store permanently in backend to avoid regeneration costs
                        try {
                            await fetch(`${supabaseFunctionsUrl}/courses/${newCourseId}/slides`, {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${publicAnonKey}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({ slides: generatedSlides })
                            });
                        } catch (storeErr) {
                            console.error("Failed to store slides:", storeErr);
                        }
                   }
               } catch (e) { console.error("Slides gen failed", e); }

               // Update Course with Generated Content
               if (generatedMindMap || generatedSlides) {
                   if (onUpdateCourse) {
                       onUpdateCourse({
                           ...newCourse,
                           mindmap: generatedMindMap,
                           slides: generatedSlides
                       });
                   }
               }

               // Podcast Script
               updateProcess(pid, "Writing Podcast Script...", 'loading', 90, "30 secs");
               try {
                   const podRes = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-podcast-script`, {
                       method: 'POST',
                       headers: { 'Authorization': `Bearer ${publicAnonKey}`, 'Content-Type': 'application/json' },
                       body: JSON.stringify({ sourceId })
                   });
                   
                   if (podRes.ok) {
                       const podData = await podRes.json();
                       let scriptData = podData.script;
                       if (typeof scriptData === 'string') {
                           scriptData = [{ speaker: 'Expert', text: scriptData }];
                       }

                       // Save to Podcast Library
                       await fetch(`${supabaseFunctionsUrl}/podcasts/save`, {
                           method: 'POST',
                           headers: {
                               'Authorization': `Bearer ${publicAnonKey}`,
                               'Content-Type': 'application/json'
                           },
                           body: JSON.stringify({
                               id: Math.random().toString(36).substring(7),
                               title: `${newCourse.title} Summary`,
                               author: "AI Host",
                               description: `AI-generated summary of ${newCourse.title}.`,
                               duration: "~10 min",
                               date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                               category: newCourse.category,
                               type: 'podcast',
                               data: scriptData,
                               audioUrl: ""
                           })
                       });
                   }
               } catch (e) { console.error("Podcast gen failed", e); }

               // Audio Quiz
               updateProcess(pid, "Preparing Audio Quiz...", 'loading', 92, "20 secs");
               try {
                   const quizRes = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-practice-items`, {
                       method: 'POST',
                       headers: { 'Authorization': `Bearer ${publicAnonKey}`, 'Content-Type': 'application/json' },
                       body: JSON.stringify({ 
                           sourceId,
                           chapterContext: "General Course Quiz",
                           quantity: 5 // Generate 5 questions for the audio quiz
                       })
                   });
                   
                   if (quizRes.ok) {
                       const quizData = await quizRes.json();
                       if (quizData.items && quizData.items.length > 0) {
                           await fetch(`${supabaseFunctionsUrl}/podcasts/save`, {
                               method: 'POST',
                               headers: {
                                   'Authorization': `Bearer ${publicAnonKey}`,
                                   'Content-Type': 'application/json'
                               },
                               body: JSON.stringify({
                                   id: Math.random().toString(36).substring(7),
                                   title: `${newCourse.title} Quiz`,
                                   author: "AI Host",
                                   description: `Interactive audio quiz for ${newCourse.title}.`,
                                   duration: "Interactive",
                                   date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                                   category: newCourse.category,
                                   type: 'quiz',
                                   data: quizData.items,
                                   audioUrl: ""
                               })
                           });
                       }
                   }
               } catch (e) { console.error("Quiz gen failed", e); }

               // 2. Generate Video Lesson
               updateProcess(pid, "Generating AI Video Lesson...", 'loading', 95, "2-5 mins");
               
               try {
                   const displayTopic = newCourse.category || newCourse.title;
                   const chapterContext = newCourse.chapters[0]?.content;
                   
                   const publicLogoUrl = brandingLogo.startsWith('http') && !brandingLogo.startsWith('http://localhost') ? brandingLogo : undefined;

                   const res = await fetch(`${supabaseFunctionsUrl}/opennote/generate-video-v2`, {
                        method: 'POST',
                        headers: { 
                            'Authorization': `Bearer ${publicAnonKey}`,
                            'Content-Type': 'application/json' 
                        },
                        body: JSON.stringify({ 
                            topic: displayTopic,
                            subject: chapterContext ? "Educational Content" : "General Overview",
                            sourceId: newCourse.sourceIds?.[0],
                            chapters: newCourse.chapters,
                            language: language,
                            logo_url: publicLogoUrl
                        })
                    });

                    const data = await res.json();
                    if (res.ok && data.success) {
                         const videoId = data.video_id;
                         
                         // Poll for completion
                         let retries = 0;
                         const maxRetries = 60; // 5 minutes
                         
                         while (retries < maxRetries) {
                             await new Promise(r => setTimeout(r, 5000));
                             
                             try {
                                 const statusRes = await fetch(`${supabaseFunctionsUrl}/opennote/status/${videoId}`, {
                                     headers: { 'Authorization': `Bearer ${publicAnonKey}` }
                                 });
                                 const statusData = await statusRes.json();
                                 
                                 if (statusData.status === 'completed' && statusData.response?.s3_url) {
                                      if (onUpdateCourse) {
                                          onUpdateCourse({
                                              ...newCourse,
                                              aiVideoUrl: statusData.response.s3_url
                                          });
                                      }
                                      
                                      // Store video URL permanently
                                      try {
                                          await fetch(`${supabaseFunctionsUrl}/courses/${newCourseId}/video`, {
                                              method: 'POST',
                                              headers: {
                                                  'Authorization': `Bearer ${publicAnonKey}`,
                                                  'Content-Type': 'application/json'
                                              },
                                              body: JSON.stringify({
                                                  videoUrl: statusData.response.s3_url,
                                                  videoId: newCourseId,
                                                  thumbnailUrl: statusData.thumbnail_url || ''
                                              })
                                          });
                                      } catch (storeErr) {
                                          console.error("Failed to store video URL:", storeErr);
                                      }
                                      
                                      break;
                                 } else if (statusData.status === 'failed') {
                                      console.error("Video generation failed");
                                      break;
                                 }
                             } catch (e) {
                                 console.error("Poll error", e);
                             }
                             retries++;
                         }
                    }
               } catch (vErr) {
                   console.error("Video generation error", vErr);
                
                // Store video URL permanently in backend
                if (onUpdateCourse) {
                    const videoData = (newCourse as any).aiVideoUrl;
                    if (videoData) {
                        try {
                            await fetch(`${supabaseFunctionsUrl}/courses/${newCourseId}/video`, {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${publicAnonKey}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    videoUrl: videoData,
                                    videoId: newCourseId,
                                    thumbnailUrl: ''
                                })
                            });
                        } catch (storeErr) {
                            console.error("Failed to store video URL:", storeErr);
                        }
                    }
                }
                   
               }

               updateProcess(pid, "All tasks completed!", 'success', 100);
               setTimeout(() => {
                   stopProcess(pid);
               }, 1500);
           } else {
               updateProcess(pid, "Course created!", 'success', 100);
               setTimeout(() => {
                   stopProcess(pid);
                   toast.success(`"${courseTitle}" created successfully.`);
               }, 1000);
           }

          } catch (err) {
              console.error("Course creation error:", err);
              stopProcess(pid);
              const errorMessage = err instanceof Error ? err.message : "Unknown error";
              const displayMessage = errorMessage.includes("Failed to fetch") 
                  ? "Cannot connect to server. Please check your internet connection and try again."
                  : errorMessage.includes("NetworkError")
                  ? "Network error. Please check your connection."
                  : errorMessage || "Failed to analyze documents. Course created without chapters.";
              toast.error(displayMessage);
              // Fallback
              const newCourse = {
                  id: newCourseId,
                  title: courseTitle,
                  category: courseCategory,
                  progress: 0,
                  difficulty: "Medium" as const,
                  type: addType,
                  documents: documents,
                  chapters: [],
                  isProcessing: false
              };
              if (onUpdateCourse) onUpdateCourse(newCourse);
          }
      }
  };
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (documents.length >= 5) return;
      const files = e.target.files;
      if (files && files.length > 0) {
          const newDocs: Document[] = [];
          for (let i = 0; i < files.length; i++) {
              if (documents.length + newDocs.length >= 5) break;
              const file = files[i];
              // Basic icon selection based on name
              newDocs.push({
                  id: Math.random().toString(36).substr(2, 9),
                  name: file.name,
                  type: 'file',
                  icon: FileText,
                  file: file
              });
          }
          setDocuments([...documents, ...newDocs]);
      }
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleBookFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
          const file = files[0];
          
          toast.info(`Uploading and analyzing "${file.name}"... this may take a moment.`);
          
          const formData = new FormData();
          formData.append("file", file);

          try {
              const res = await fetch(`${supabaseFunctionsUrl}/chatpdf/process-book`, {
                  method: 'POST',
                  headers: {
                      'Authorization': `Bearer ${publicAnonKey}`
                      // No Content-Type for FormData, let browser set boundary
                  },
                  body: formData
              });

              if (!res.ok) {
                  const errData = await res.json();
                  throw new Error(errData.error || "Upload failed");
              }

              const data = await res.json();
              
              if (data.chapters && Array.isArray(data.chapters)) {
                  setBookCourses(data.chapters.map((c: any) => ({
                      id: Math.random().toString(36).substr(2, 9),
                      name: c.name,
                      startPage: c.startPage,
                      endPage: c.endPage
                  })));
                  
                  if (data.images && Array.isArray(data.images)) {
                      setExtractedBookImages(data.images);
                  }

                  toast.success("Book structure analyzed successfully!");
                  setAddStep('form');
              } else {
                  throw new Error("Invalid response format from analysis");
              }

          } catch (err) {
              console.error("Analysis error:", err);
              toast.error("Failed to analyze book. Please try again or enter manually.");
              
              // Fallback to manual entry
              setBookCourses([
                  { id: '1', name: 'Chapter 1' }
              ]);
              setAddStep('form');
          }
      }
      if (bookFileInputRef.current) bookFileInputRef.current.value = "";
  };
  
  const handleAddUrl = () => {
      if (documents.length >= 5 || !urlInput.trim()) return;
      
      const isYoutube = urlInput.toLowerCase().includes('youtube.com') || urlInput.toLowerCase().includes('youtu.be');
      
      setDocuments([...documents, {
          id: Math.random().toString(36).substr(2, 9),
          name: urlInput,
          type: 'url',
          icon: isYoutube ? Youtube : Link
      }]);
      setUrlInput("");
  };

  const removeDocument = (id: string) => {
      setDocuments(documents.filter(d => d.id !== id));
  };

  const isBookMode = addStep === 'form' && addType === 'Book';

  const getTitle = () => {
      if (addStep === 'selection') return 'Add New Course';
      return `Add New ${addType}`;
  };

  const getDescription = () => {
      if (addStep === 'selection') return 'Choose what you want to add to your library.';
      if (addType === 'Book') return "Upload your book to automatically generate courses.";
      if (addType === 'Exam') return "Upload a past exam to generate practice questions.";
      return `Enter the details for your new ${addType.toLowerCase()}.`;
  };

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="bg-[#1e1b4b] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            {addStep !== 'selection' && (
              <Button
                variant="ghost"
                onClick={() => setAddStep('selection')}
                className="absolute left-4 top-4 text-white/60 hover:text-white hover:bg-white/10"
              >
                <ArrowLeft size={20} />
              </Button>
            )}
            <DialogTitle>{getTitle()}</DialogTitle>
            <DialogDescription className="text-white/60">
              {getDescription()}
            </DialogDescription>
          </DialogHeader>

          {/* Selection Step - Card Grid */}
          {addStep === 'selection' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6">
              {/* Course Card */}
              <button
                onClick={() => handleTypeSelect('Course')}
                className="group relative bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/30 rounded-xl p-6 hover:border-purple-400/50 hover:from-purple-500/30 hover:to-purple-600/20 transition-all duration-300"
              >
                <div className="flex flex-col items-center gap-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                    <GraduationCap size={32} className="text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Course</h3>
                    <p className="text-sm text-white/60">Add a new course with materials</p>
                  </div>
                </div>
              </button>

              {/* Book Card */}
              <button
                onClick={() => handleTypeSelect('Book')}
                className="group relative bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-blue-500/30 rounded-xl p-6 hover:border-blue-400/50 hover:from-blue-500/30 hover:to-blue-600/20 transition-all duration-300"
              >
                <div className="flex flex-col items-center gap-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
                    <Book size={32} className="text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Book</h3>
                    <p className="text-sm text-white/60">Upload a book to create courses</p>
                  </div>
                </div>
              </button>

              {/* Past Exam Card */}
              <button
                onClick={() => handleTypeSelect('Exam')}
                className="group relative bg-gradient-to-br from-pink-500/20 to-pink-600/10 border border-pink-500/30 rounded-xl p-6 hover:border-pink-400/50 hover:from-pink-500/30 hover:to-pink-600/20 transition-all duration-300"
              >
                <div className="flex flex-col items-center gap-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-pink-500/20 flex items-center justify-center group-hover:bg-pink-500/30 transition-colors">
                    <FileText size={32} className="text-pink-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Past Exam</h3>
                    <p className="text-sm text-white/60">Upload exams for practice</p>
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Form Content */}
          {addStep === 'form' && (
            <div className="space-y-4 py-4">
              {addType === 'Course' && (
                <>
                  {/* Course Title */}
                  <div className="space-y-2">
                    <Label className="text-white">Course Title</Label>
                    <Input
                      placeholder="e.g., Introduction to Biology"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      className="bg-[#13112b] border-white/10 text-white"
                    />
                  </div>

                  {/* Subject Selection */}
                  <div className="space-y-2">
                    <Label className="text-white">Subject</Label>
                    <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={isComboboxOpen}
                          className="w-full justify-between bg-[#13112b] border-white/10 text-white hover:bg-[#13112b]/80"
                        >
                          {courseCategory || "Select subject..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0 bg-[#13112b] border-white/10">
                        <Command className="bg-[#13112b]">
                          <CommandInput placeholder="Search subject..." className="text-white" />
                          <CommandList>
                            <CommandEmpty className="text-white/60 py-2 px-4">No subject found.</CommandEmpty>
                            <CommandGroup>
                              {subjects.map((subject, index) => (
                                <CommandItem
                                  key={`course-subject-${subject.name}-${index}`}
                                  value={subject.name}
                                  onSelect={() => {
                                    setCourseCategory(subject.name);
                                    setIsComboboxOpen(false);
                                  }}
                                  className="text-white hover:bg-white/10"
                                >
                                  <Check className={cn("mr-2 h-4 w-4", courseCategory === subject.name ? "opacity-100" : "opacity-0")} />
                                  {subject.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <Button
                      variant="link"
                      onClick={onCreateSubjectRequest}
                      className="text-purple-400 p-0 h-auto text-sm"
                    >
                      + Create new subject
                    </Button>
                  </div>

                  {/* Document Upload */}
                  <div className="space-y-2">
                    <Label className="text-white">Course Materials (Optional)</Label>
                    <div className="space-y-2">
                      {/* File Upload */}
                      <div className="border border-dashed border-white/20 rounded-lg p-4">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleFileUpload}
                          className="hidden"
                          multiple
                        />
                        <Button
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full bg-transparent border-white/20 text-white hover:bg-white/5"
                        >
                          <Upload size={16} className="mr-2" />
                          Upload Files (PDF, DOC)
                        </Button>
                      </div>

                      {/* URL Input */}
                      <div className="flex gap-2">
                        <Input
                          placeholder="Paste URL (YouTube, article, etc.)"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleAddUrl()}
                          className="bg-[#13112b] border-white/10 text-white"
                        />
                        <Button
                          onClick={handleAddUrl}
                          variant="outline"
                          className="bg-transparent border-white/20 text-white hover:bg-white/5"
                        >
                          <Link size={16} />
                        </Button>
                      </div>

                      {/* Documents List */}
                      {documents.length > 0 && (
                        <div className="space-y-2 mt-4">
                          {documents.map((doc) => (
                            <div key={doc.id} className="flex items-center justify-between bg-[#13112b] p-3 rounded-lg border border-white/10">
                              <div className="flex items-center gap-2">
                                <doc.icon size={16} className="text-purple-400" />
                                <span className="text-sm text-white">{doc.name}</span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeDocument(doc.id)}
                                className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                              >
                                <X size={16} />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {addType === 'Book' && (
                <>
                  <div className="border-2 border-dashed border-white/20 rounded-lg p-8 text-center">
                    <input
                      ref={bookFileInputRef}
                      type="file"
                      accept=".pdf"
                      onChange={handleBookFileUpload}
                      className="hidden"
                    />
                    <Book size={48} className="mx-auto mb-4 text-blue-400" />
                    <p className="text-white/80 mb-2">Upload your book (PDF)</p>
                    <p className="text-white/50 text-sm mb-4">We'll automatically detect chapters and create courses</p>
                    <Button
                      onClick={() => bookFileInputRef.current?.click()}
                      className="bg-blue-500 hover:bg-blue-600"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? <LoaderCircle className="animate-spin mr-2" size={16} /> : <Upload className="mr-2" size={16} />}
                      {isSubmitting ? 'Processing...' : 'Select PDF File'}
                    </Button>
                  </div>
                </>
              )}

              {addType === 'Exam' && (
                <>
                  {/* Exam Assignment Type */}
                  <div className="space-y-2">
                    <Label className="text-white">Assign to:</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={examAssignmentType === 'subject' ? 'default' : 'outline'}
                        onClick={() => setExamAssignmentType('subject')}
                        className={examAssignmentType === 'subject' ? 'bg-purple-500 hover:bg-purple-600' : 'bg-transparent border-white/20 text-white hover:bg-white/5'}
                      >
                        Subject
                      </Button>
                      <Button
                        variant={examAssignmentType === 'course' ? 'default' : 'outline'}
                        onClick={() => setExamAssignmentType('course')}
                        className={examAssignmentType === 'course' ? 'bg-purple-500 hover:bg-purple-600' : 'bg-transparent border-white/20 text-white hover:bg-white/5'}
                      >
                        Specific Course
                      </Button>
                    </div>
                  </div>

                  {/* Subject Selection for Exam */}
                  {examAssignmentType === 'subject' && (
                    <div className="space-y-2">
                      <Label className="text-white">Subject</Label>
                      <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between bg-[#13112b] border-white/10 text-white hover:bg-[#13112b]/80"
                          >
                            {courseCategory || "Select subject..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0 bg-[#13112b] border-white/10">
                          <Command className="bg-[#13112b]">
                            <CommandInput placeholder="Search subject..." className="text-white" />
                            <CommandList>
                              <CommandEmpty className="text-white/60 py-2 px-4">No subject found.</CommandEmpty>
                              <CommandGroup>
                                {subjects.map((subject, index) => (
                                  <CommandItem
                                    key={`exam-subject-${subject.name}-${index}`}
                                    value={subject.name}
                                    onSelect={() => {
                                      setCourseCategory(subject.name);
                                      setIsComboboxOpen(false);
                                    }}
                                    className="text-white hover:bg-white/10"
                                  >
                                    <Check className={cn("mr-2 h-4 w-4", courseCategory === subject.name ? "opacity-100" : "opacity-0")} />
                                    {subject.name}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                  )}

                  {/* Course Selection for Exam */}
                  {examAssignmentType === 'course' && (
                    <div className="space-y-2">
                      <Label className="text-white">Course</Label>
                      <Popover open={isCourseComboboxOpen} onOpenChange={setIsCourseComboboxOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between bg-[#13112b] border-white/10 text-white hover:bg-[#13112b]/80"
                          >
                            {courses.find(c => c.id === selectedCourseId)?.title || "Select course..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0 bg-[#13112b] border-white/10">
                          <Command className="bg-[#13112b]">
                            <CommandInput placeholder="Search course..." className="text-white" />
                            <CommandList>
                              <CommandEmpty className="text-white/60 py-2 px-4">No course found.</CommandEmpty>
                              <CommandGroup>
                                {courses.map((course) => (
                                  <CommandItem
                                    key={course.id}
                                    value={course.id}
                                    onSelect={() => {
                                      setSelectedCourseId(course.id);
                                      setIsCourseComboboxOpen(false);
                                    }}
                                    className="text-white hover:bg-white/10"
                                  >
                                    <Check className={cn("mr-2 h-4 w-4", selectedCourseId === course.id ? "opacity-100" : "opacity-0")} />
                                    {course.title}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                  )}

                  {/* Input Mode Toggle */}
                  <div className="space-y-2">
                    <Label className="text-white">Input Method</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={inputMode === 'upload' ? 'default' : 'outline'}
                        onClick={() => setInputMode('upload')}
                        className={inputMode === 'upload' ? 'bg-purple-500 hover:bg-purple-600' : 'bg-transparent border-white/20 text-white hover:bg-white/5'}
                      >
                        <Upload size={16} className="mr-2" />
                        Upload File
                      </Button>
                      <Button
                        variant={inputMode === 'scan' ? 'default' : 'outline'}
                        onClick={() => setInputMode('scan')}
                        className={inputMode === 'scan' ? 'bg-purple-500 hover:bg-purple-600' : 'bg-transparent border-white/20 text-white hover:bg-white/5'}
                      >
                        <Smartphone size={16} className="mr-2" />
                        Scan with Phone
                      </Button>
                    </div>
                  </div>

                  {/* Upload Mode */}
                  {inputMode === 'upload' && (
                    <div className="border-2 border-dashed border-white/20 rounded-lg p-6 text-center">
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setExamFile(e.target.files?.[0] || null)}
                        className="hidden"
                        id="exam-file-input"
                      />
                      <FileText size={48} className="mx-auto mb-4 text-pink-400" />
                      <p className="text-white/80 mb-2">Upload Past Exam (PDF)</p>
                      <p className="text-white/50 text-sm mb-4">We'll generate practice questions from your exam</p>
                      <Button
                        onClick={() => document.getElementById('exam-file-input')?.click()}
                        className="bg-pink-500 hover:bg-pink-600"
                      >
                        <Upload className="mr-2" size={16} />
                        {examFile ? examFile.name : 'Select PDF File'}
                      </Button>
                    </div>
                  )}

                  {/* Scan Mode */}
                  {inputMode === 'scan' && (
                    <div className="space-y-4">
                      {scanSessionId ? (
                        <div className="border border-white/20 rounded-lg p-6">
                          <div className="flex flex-col items-center gap-4">
                            <div className="bg-white p-4 rounded-lg">
                              <QRCode
                                value={`${window.location.origin}/scan/${scanSessionId}`}
                                size={200}
                              />
                            </div>
                            <div className="text-center space-y-2">
                              <p className="text-white font-medium">Scan with your phone</p>
                              <p className="text-white/60 text-sm">Open your camera app and point it at the QR code</p>
                              <div className="flex items-center justify-center gap-2 text-sm">
                                {scanStatus === 'pending' && (
                                  <>
                                    <QrCode className="text-blue-400" size={16} />
                                    <span className="text-blue-400">Waiting for scan...</span>
                                  </>
                                )}
                                {scanStatus === 'scanning' && (
                                  <>
                                    <ScanLine className="text-yellow-400 animate-pulse" size={16} />
                                    <span className="text-yellow-400">Scanning document...</span>
                                  </>
                                )}
                                {scanStatus === 'uploading' && (
                                  <>
                                    <LoaderCircle className="text-purple-400 animate-spin" size={16} />
                                    <span className="text-purple-400">Uploading...</span>
                                  </>
                                )}
                                {scanStatus === 'completed' && (
                                  <>
                                    <Check className="text-green-400" size={16} />
                                    <span className="text-green-400">Scan complete!</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center p-8">
                          <LoaderCircle className="animate-spin text-purple-400" size={32} />
                          <span className="ml-2 text-white/60">Generating QR code...</span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Footer Actions */}
              <DialogFooter className="mt-6">
                <Button
                  onClick={handleAddCourse}
                  disabled={isSubmitting || (addType === 'Course' && !courseTitle) || (addType === 'Course' && !courseCategory) || (addType === 'Exam' && !examFile && inputMode === 'upload')}
                  className={cn(
                    "w-full",
                    addType === 'Course' && "bg-purple-500 hover:bg-purple-600",
                    addType === 'Book' && "bg-blue-500 hover:bg-blue-600",
                    addType === 'Exam' && "bg-pink-500 hover:bg-pink-600"
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle className="animate-spin mr-2" size={16} />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Plus size={16} className="mr-2" />
                      Add {addType}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
  );
}
