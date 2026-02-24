import { useState, useMemo, useEffect } from 'react';
import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { ArrowLeft, Search, Upload, FileText, Download, ExternalLink, BookOpen, Video, ListFilter, Play, Minus, Plus, Eye, Copy, Send, MessageSquare, Globe, Minimize2, Maximize2, Headphones, Book, GraduationCap, File, X, LoaderCircle } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { toast } from 'sonner';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
} from "../components/ui/dialog";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { type Subject } from '../components/courses/types';
import { OrganizeBookModal } from '../components/courses/OrganizeBookModal';

interface ResourceLibraryProps {
  onNavigate: (page: string) => void;
  subjects: Subject[];
  courses: any[];
  onUploadClick?: () => void;
  onAddClick?: () => void;
  onAddCourses?: (courses: any[]) => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

interface Resource {
    id: string;
    title: string;
    type: 'pdf' | 'link' | 'video' | 'article';
    category: string;
    subject: string;
    date: string;
    size?: string;
    previewContent?: string;
    url?: string;
    file?: File;
}

const DEFAULT_RESOURCES: Resource[] = [
    { id: '1', title: 'Calculus II Final Review Guide', type: 'pdf', category: 'Study Guide', subject: 'Math', date: '2025-10-15', size: '2.4 MB' },
    { id: '2', title: 'Introduction to Mechanics - Lecture 5', type: 'video', category: 'Lecture', subject: 'Physics', date: '2025-10-12', url: 'https://youtube.com' },
    { id: '3', title: 'MIT OpenCourseWare - Linear Algebra', type: 'link', category: 'Reference', subject: 'Math', date: '2025-09-20', url: 'https://ocw.mit.edu' },
    { id: '4', title: 'Spanish Verb Conjugation Chart', type: 'pdf', category: 'Cheat Sheet', subject: 'Spanish', date: '2025-10-01', size: '1.1 MB' },
    { id: '5', title: 'Physics Past Exam 2024', type: 'pdf', category: 'Past Paper', subject: 'Physics', date: '2025-10-10', size: '3.5 MB' },
    { id: '6', title: 'Anatomy: Thoracic Cavity Notes', type: 'article', category: 'Notes', subject: 'Biology', date: '2025-10-20' },
];

interface TextSelectionMenuProps {
    onSend: (message: string) => void;
    onOpenChat: () => void;
    onUnselect?: () => void;
}

const TextSelectionMenu = ({ onSend, onOpenChat, onUnselect }: TextSelectionMenuProps) => {
    const { t } = useLanguage();
    const [menuInput, setMenuInput] = useState("");
    
    const handleSend = () => {
        if (!menuInput.trim()) return;
        onSend(menuInput);
        onOpenChat();
        setMenuInput("");
    };

    const handleComment = () => {
        onSend(t("I'd like to add a comment to this section."));
        onOpenChat();
    };

    return (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 w-[340px] bg-[#1e1b4b] rounded-2xl border border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pl-4 pr-3 py-3 border-b border-white/5">
                <div className="flex items-center gap-4 text-xs font-bold text-white/60">
                    <button className="text-white hover:text-purple-400 transition-colors">{t("Explain")}</button>
                    <div className="w-px h-3 bg-white/10"></div>
                    <button className="hover:text-purple-400 transition-colors">{t("Summarize")}</button>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-px h-3 bg-white/10 mr-1"></div>
                    <div className="flex gap-3 text-white/40">
                        <button onClick={handleComment} className="hover:text-white transition-colors" title={t("Add Comment")}>
                            <MessageSquare size={16} />
                        </button>
                        <button className="hover:text-white transition-colors" title="Copy">
                            <Copy size={16} />
                        </button>
                    </div>
                </div>
            </div>
            <div className="p-3">
                <div className="relative">
                    <input 
                        type="text" 
                        value={menuInput}
                        onChange={(e) => { e.stopPropagation(); setMenuInput(e.target.value); }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                e.stopPropagation();
                                handleSend();
                            }
                        }}
                        placeholder={t("Type your message...")} 
                        className="w-full bg-[#13112b] border border-white/10 rounded-2xl py-3 pl-4 pr-12 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50"
                    />
                    <button 
                        onClick={handleSend}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-gradient-to-br from-[#d946ef] to-[#ec4899] flex items-center justify-center text-white hover:opacity-90 transition-opacity shadow-lg shadow-purple-500/20"
                    >
                        <Send size={14} />
                    </button>
                </div>
                <div className="flex justify-between mt-4 px-2 items-center">
                    {['bg-[#ff3b30]', 'bg-[#ff9500]', 'bg-[#ffcc00]', 'bg-[#34c759]', 'bg-[#007aff]', 'bg-[#af52de]', 'bg-[#ff2d55]', 'bg-[#8e8e93]'].map((color, i) => (
                        <button key={i} className={`w-6 h-6 rounded-full ${color} hover:scale-110 transition-transform shadow-lg shadow-black/20 ring-2 ring-transparent hover:ring-white/20`} />
                    ))}
                </div>
            </div>
            <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 bg-[#1e1b4b] border-r border-b border-white/10 rotate-45"></div>
        </div>
    );
};

export default function ResourceLibrary({ onNavigate, subjects, courses, onUploadClick, onAddClick, onAddCourses, onClockClick, onProfileClick, onFocusSessionClick }: ResourceLibraryProps) {
  const { isDarkTheme } = useTheme();
  const { t } = useLanguage();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  
  // New State for Modals
  const [isAddLibraryModalOpen, setIsAddLibraryModalOpen] = useState(false);
  const [isAddPastExamOpen, setIsAddPastExamOpen] = useState(false);
  const [isOrganizeBookOpen, setIsOrganizeBookOpen] = useState(false);
  const [bookTitle, setBookTitle] = useState("");
  const [draftCourses, setDraftCourses] = useState<any[]>([]);

  const [extractedImages, setExtractedImages] = useState<any[]>([]);

  const handleBookUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      const fileName = file.name.replace(/\.[^/.]+$/, "");
      setBookTitle(fileName);
      setIsAddLibraryModalOpen(false);

      // Custom Upload Toast matching the design
      const toastId = toast.custom((t) => (
        <div className="bg-white text-black p-4 rounded-xl shadow-2xl flex items-start gap-3 w-[400px] pointer-events-auto border border-gray-100">
            <div className="mt-1 shrink-0">
                <LoaderCircle className="animate-spin text-black" size={20} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-black leading-tight">
                   {t("Uploading and analyzing")} "{file.name}"...
                </p>
                <p className="text-xs text-gray-500 mt-1">{t("this may take a moment.")}</p>
            </div>
            <button onClick={() => toast.dismiss(t)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={16} />
            </button>
        </div>
      ), { duration: Infinity, position: 'bottom-right' });
      
      const formData = new FormData();
      formData.append('file', file);

      try {
          // 1. Upload and Process Book for TOC
          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/chatpdf/process-book`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`
              },
              body: formData
          });

          if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              throw new Error(err.error || "Failed to analyze book");
          }

          const data = await res.json();
          
          // 2. Map Chapters to Draft Courses
          if (data.chapters && Array.isArray(data.chapters)) {
              const drafts = data.chapters.map((chap: any, i: number) => ({
                  id: `draft-${i}`,
                  title: chap.name || `Chapter ${i+1}`,
                  startPage: chap.startPage,
                  endPage: chap.endPage
              }));
              setDraftCourses(drafts);
          } else {
              setDraftCourses([{ id: 'draft-1', title: 'General Content' }]);
          }
          
          if (data.images) {
              setExtractedImages(data.images);
          }

          // 3. Open Organize Modal
          toast.dismiss(toastId);
          setIsOrganizeBookOpen(true);

      } catch (error: any) {
          console.error("Book processing failed:", error);
          toast.dismiss(toastId);
          toast.error(error.message || "Failed to process book");
      }
  };

  const handleConfirmOrganize = (newCourses: any[], subject: string) => {
      // Create documents from extracted images
      const imageDocs = extractedImages.map((img: any, idx: number) => ({
           id: `img-${Math.random()}`,
           name: img.name || `Figure ${idx + 1}`,
           type: 'url',
           url: img.url
      }));

      const coursesToAdd = newCourses.map(draft => ({
          id: Math.random().toString(36).substr(2, 9),
          title: draft.title,
          category: subject,
          progress: 0,
          difficulty: "Medium",
          type: 'Book',
          chapters: [],
          documents: imageDocs, // Attach extracted images to each course
          status: 'Not Started',
          // Store page range if available for future processing
          metadata: {
              startPage: draft.startPage,
              endPage: draft.endPage
          }
      }));
      
      if (onAddCourses) {
          onAddCourses(coursesToAdd);
          toast.success(`${t("Added")} ${coursesToAdd.length} ${t("courses from")} "${bookTitle}"`);
      }
      setIsOrganizeBookOpen(false);
  };
  
  // Past Exam Form State
  const [examTitle, setExamTitle] = useState("");
  const [examSubject, setExamSubject] = useState("");
  const [examContent, setExamContent] = useState("");
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);
  
  // Fetched Past Exams
  const [pastExams, setPastExams] = useState<Resource[]>([]);

  useEffect(() => {
      fetchPastExams();
  }, []);

  const fetchPastExams = async () => {
      try {
          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/resource/past-exam/list`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${publicAnonKey}`
              }
          });
          
          if (res.ok) {
              const data = await res.json();
              if (data.exams) {
                  const mappedExams: Resource[] = data.exams.map((e: any) => ({
                      id: `past-exam-${e.id}`,
                      title: e.title,
                      type: 'pdf', // Visual fallback
                      category: 'Past Paper',
                      subject: e.subject,
                      date: new Date(e.date).toISOString().split('T')[0],
                      previewContent: e.content,
                      size: 'Text'
                  }));
                  setPastExams(mappedExams);
              }
          }
      } catch (e) {
          console.error("Failed to fetch past exams", e);
      }
  };

  const handleAddPastExam = async () => {
      if (!examTitle || !examSubject || !examContent) {
          toast.error("Please fill in all fields");
          return;
      }

      setIsSubmittingExam(true);
      try {
          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/resource/past-exam/add`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${publicAnonKey}`
              },
              body: JSON.stringify({
                  title: examTitle,
                  subject: examSubject,
                  content: examContent
              })
          });

          if (!res.ok) throw new Error("Failed to save");

          toast.success("Past Exam added to Library!");
          setIsAddPastExamOpen(false);
          setIsAddLibraryModalOpen(false);
          setExamTitle("");
          setExamSubject("");
          setExamContent("");
          fetchPastExams(); // Refresh list
      } catch (e) {
          toast.error("Failed to add past exam");
      } finally {
          setIsSubmittingExam(false);
      }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          if (event.target?.result) {
              setExamContent(event.target.result as string);
              if (!examTitle) setExamTitle(file.name.replace(/\.[^/.]+$/, ""));
          }
      };
      reader.readAsText(file);
  };

  const allResources = useMemo(() => {
    let extracted: Resource[] = [];
    
    // Ensure courses is an array
    const safeCourses = Array.isArray(courses) ? courses : [];

    safeCourses.forEach(course => {
        // Extract Documents (Files/URLs)
        if (course.documents && Array.isArray(course.documents)) {
            course.documents.forEach((doc: any) => {
                let type: Resource['type'] = 'link';
                let category = 'Reference';
                let size = undefined;
                
                if (doc.type === 'url') {
                     const urlToCheck = doc.url || doc.name;
                     if (urlToCheck.toLowerCase().includes('youtube') || urlToCheck.toLowerCase().includes('youtu.be')) {
                         type = 'video';
                         category = 'Lecture';
                     } else if (urlToCheck.match(/\.(jpeg|jpg|gif|png|webp)(\?.*)?$/i)) {
                         type = 'article'; // Treat as article/image view
                         category = 'Diagram';
                     } else {
                         type = 'link';
                     }
                } else if (doc.type === 'file') {
                    // Check extension
                    const name = doc.name.toLowerCase();
                    if (name.endsWith('.pdf')) {
                        type = 'pdf';
                        category = 'Study Guide'; // Default guess
                    } else if (name.match(/\.(png|jpg|jpeg|webp)$/)) {
                         type = 'article'; // View as image/article
                         category = 'Diagram';
                    } else {
                         type = 'article';
                         category = 'Notes';
                    }
                    
                    if (doc.file) {
                        size = (doc.file.size / (1024 * 1024)).toFixed(1) + ' MB';
                    }
                }
                
                extracted.push({
                    id: doc.id || Math.random().toString(),
                    title: doc.name,
                    type,
                    category,
                    subject: course.category || 'General',
                    date: new Date().toISOString().split('T')[0], // Today
                    size,
                    url: doc.url || (doc.type === 'url' ? doc.name : undefined),
                    file: doc.file
                });
            });
        }
        
        // Extract Chapters (Notes)
        if (course.chapters && Array.isArray(course.chapters)) {
             course.chapters.forEach((chap: any) => {
                 extracted.push({
                     id: `chap-${chap.id}-${Math.random()}`,
                     title: chap.title || `Chapter ${chap.id}`,
                     type: 'article',
                     category: 'Notes',
                     subject: course.category || 'General',
                     date: new Date().toISOString().split('T')[0],
                     previewContent: chap.content
                 });
             });
        }
    });
    
    // Combine and sort by date (newest first)
    const combined = [...DEFAULT_RESOURCES, ...extracted, ...pastExams];
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [courses, pastExams]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [viewResource, setViewResource] = useState<Resource | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [chatbotMessage, setChatbotMessage] = useState<string | null>(null);
  const [isTextSelected, setIsTextSelected] = useState(true);

  const filteredResources = allResources.filter(res => {
      const matchesSearch = res.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || res.category === selectedCategory;
      const matchesSubject = selectedSubject === 'all' || res.subject === selectedSubject;
      return matchesSearch && matchesCategory && matchesSubject;
  });

  const categories = useMemo(() => {
      const cats = new Set(allResources.map(r => r.category));
      return Array.from(cats).sort();
  }, [allResources]);

  const getIcon = (type: string) => {
      switch (type) {
          case 'pdf': return <FileText size={20} className="text-red-400" />;
          case 'video': return <Video size={20} className="text-blue-400" />;
          case 'link': return <ExternalLink size={20} className="text-green-400" />;
          default: return <BookOpen size={20} className="text-purple-400" />;
      }
  };

  const renderViewer = (resource: Resource) => {
      switch (resource.type) {
          case 'pdf':
              return (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/40 bg-white/5 rounded-lg border-2 border-dashed border-white/10 p-8">
                       <DialogTitle className="sr-only">{resource.title}</DialogTitle>
                       <DialogDescription className="sr-only">PDF Preview for {resource.title}</DialogDescription>
                      <FileText size={64} className="mb-4 opacity-50" />
                      <p className="text-lg font-medium mb-2">PDF Preview</p>
                      <p className="text-sm text-center max-w-xs">{resource.file ? "File loaded in memory" : "This is a placeholder for the PDF viewer."}</p>
                  </div>
              );
          case 'video':
              return (
                  <div className="w-full h-full flex items-center justify-center bg-black/40 rounded-lg relative group cursor-pointer overflow-hidden">
                       <DialogTitle className="sr-only">{resource.title}</DialogTitle>
                       <DialogDescription className="sr-only">Video player for {resource.title}</DialogDescription>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                      <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform border border-white/20">
                          <Play size={32} className="text-white fill-white ml-1" />
                      </div>
                      <div className="absolute bottom-4 left-4 right-4">
                          <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                              <div className="h-full w-1/3 bg-blue-500"></div>
                          </div>
                          <div className="flex justify-between text-xs text-white/60 mt-2">
                              <span>12:45</span>
                              <span>45:20</span>
                          </div>
                      </div>
                  </div>
              );
          case 'link':
              return (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/40 bg-white/5 rounded-lg border border-white/10 p-8">
                      <DialogTitle className="sr-only">{resource.title}</DialogTitle>
                      <DialogDescription className="sr-only">External link to {resource.title}</DialogDescription>
                      <Globe size={64} className="mb-4 text-blue-400 opacity-50" />
                      <h3 className="text-xl font-bold text-white mb-2">{resource.title}</h3>
                      <p className="text-blue-400 underline mb-6 truncate max-w-md">{resource.url || 'https://example.com/resources/' + resource.id}</p>
                      <Button asChild className="bg-white/10 hover:bg-white/20 text-white gap-2">
                          <a href={resource.url || '#'} target="_blank" rel="noopener noreferrer">
                            <ExternalLink size={16} /> Open in Browser
                          </a>
                      </Button>
                  </div>
              );
          case 'article':
              return (
                  <div className="w-full h-full bg-[#13112b] flex flex-col overflow-hidden">
                      <DialogTitle className="sr-only">{resource.title}</DialogTitle>
                      <DialogDescription className="sr-only">Article content for {resource.title}</DialogDescription>
                      {/* Top Bar */}
                      <div className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#1e1b4b]/80 backdrop-blur-md z-20 flex-shrink-0">
                           <div className="flex items-center gap-4">
                               <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300">
                                   <BookOpen size={20} />
                               </div>
                               <div>
                                   <h2 className="text-white font-bold text-sm">{resource.title}</h2>
                                   <p className="text-white/40 text-xs">{resource.category}</p>
                               </div>
                           </div>

                           <div className="flex items-center gap-6">
                               <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/5">
                                   <button className="p-1.5 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                                       <Search size={16} />
                                   </button>
                                   <div className="w-px h-4 bg-white/10 mx-1"></div>
                                   <button className="p-1.5 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                                       <Minus size={16} />
                                   </button>
                                   <span className="text-xs font-medium text-white px-2">100%</span>
                                   <button className="p-1.5 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                                       <Plus size={16} />
                                   </button>
                               </div>

                               <div className="w-48 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                   <div className="h-full w-[35%] bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
                               </div>
                               
                               <button className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                                   <Headphones size={20} />
                               </button>
                               <button className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                                   <Eye size={20} />
                               </button>
                               <button 
                                   onClick={() => setIsFullScreen(!isFullScreen)}
                                   className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                               >
                                   {isFullScreen ? (
                                       <Minimize2 size={20} />
                                   ) : (
                                       <Maximize2 size={20} />
                                   )}
                               </button>
                           </div>
                      </div>

                      <div className="flex-1 flex overflow-hidden">
                          {/* Sidebar */}
                          <div className="w-72 bg-[#13112b] border-r border-white/10 flex-shrink-0 flex flex-col overflow-y-auto custom-scrollbar">
                              <div className="p-6">
                                  <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-4">Course Outline</h3>
                                  <div className="space-y-1">
                                      <div className="p-3 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group">
                                          <div className="flex items-center gap-3">
                                              <span className="text-sm font-bold text-purple-400">1.</span>
                                              <span className="text-sm font-medium text-white/80 group-hover:text-white">Introduction</span>
                                          </div>
                                      </div>
                                      {/* Mock outline items */}
                                      <div className="p-3 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group">
                                          <div className="flex items-center gap-3">
                                              <span className="text-sm font-bold text-purple-400">2.</span>
                                              <span className="text-sm font-medium text-white/80 group-hover:text-white">Content Overview</span>
                                          </div>
                                      </div>
                                  </div>
                              </div>
                          </div>

                          {/* Main Content Area */}
                          <div className="flex-1 overflow-y-auto bg-[#0f0e17] p-8 md:p-12 relative custom-scrollbar">
                               <div className="max-w-3xl mx-auto pb-24">
                                    {/* Floating Menu Trigger (Simulated) */}
                                    {isTextSelected && (
                                        <div className="absolute top-[320px] left-1/2 -translate-x-1/2 h-0 flex justify-center z-30 pointer-events-none">
                                            <div className="pointer-events-auto">
                                                <TextSelectionMenu 
                                                    onSend={(msg) => setChatbotMessage(msg)}
                                                    onOpenChat={() => setIsChatbotOpen(true)}
                                                    onUnselect={() => setIsTextSelected(false)}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Content Card */}
                                    <div className="bg-[#1e1b4b] rounded-[2.5rem] p-10 md:p-14 border border-purple-500/20 shadow-[0_0_50px_rgba(168,85,247,0.1)] relative overflow-hidden">
                                        {/* Decorative Glow */}
                                        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-600/10 blur-[100px] rounded-full pointer-events-none -translate-y-1/2 translate-x-1/3"></div>

                                        <h1 className="text-4xl md:text-5xl font-bold text-white mb-10 tracking-tight">{resource.title}</h1>
                                        
                                        <div className="space-y-10 text-white/80 leading-relaxed text-lg">
                                            {resource.previewContent ? (
                                                <div className="markdown-content">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                        {resource.previewContent}
                                                    </ReactMarkdown>
                                                </div>
                                            ) : resource.id === '6' ? (
                                                <>
                                                    <section>
                                                        <h2 className="text-2xl font-bold text-[#d946ef] mb-4">1. Introduction</h2>
                                                        <p className="mb-4 text-indigo-100/70">
                                                            The thoracic cavity houses vital organs including the heart, lungs, and major vessels. Its central compartment, the mediastinum, contains structures critical for respiration and circulation.
                                                        </p>
                                                    </section>

                                                    <section>
                                                        <h2 className="text-2xl font-bold text-[#d946ef] mb-4">2. Boundaries of the Thoracic Cavity</h2>
                                                        <p className="mb-4 text-indigo-100/70">
                                                            The thoracic cavity is bounded by the thoracic inlet superiorly, the diaphragm inferiorly, the ribs and intercostal spaces laterally, and the sternum and vertebral column anteriorly and posteriorly.
                                                        </p>
                                                    </section>

                                                    <section>
                                                        <h2 className="text-2xl font-bold text-[#d946ef] mb-4">3. Subdivisions of the Thoracic Cavity</h2>
                                                        <p className="mb-4 text-indigo-100/70">
                                                            It is divided into two pleural cavities (containing the lungs) and the mediastinum centrally.
                                                        </p>
                                                    </section>

                                                    <section className="relative">
                                                        {isTextSelected && (
                                                            <div className="absolute inset-0 bg-purple-500/20 -mx-6 px-6 py-4 rounded-2xl border border-dashed border-purple-500/40 transform -translate-y-2"></div>
                                                        )}
                                                        
                                                        <h2 className="text-2xl font-bold text-[#d946ef] mb-4 relative z-10">4. Mediastinum</h2>
                                                        <p className="mb-6 relative z-10 text-indigo-100/90 font-medium">
                                                            The mediastinum is divided into four parts:
                                                        </p>
                                                        
                                                        <div className="bg-[#13112b]/80 p-8 rounded-3xl border border-white/10 relative z-10 backdrop-blur-sm">
                                                            <h3 className="text-xl font-bold text-white mb-3">4.1 Superior Mediastinum</h3>
                                                            <p className="text-white/60">
                                                                Contains the thymus, great vessels (aortic arch, brachiocephalic veins, SVC), trachea, esophagus, thoracic duct, and vagus and phrenic nerves.
                                                            </p>
                                                        </div>
                                                    </section>
                                                </>
                                            ) : (
                                                <p className="text-white/40 italic">Content not available for preview.</p>
                                            )}
                                        </div>
                                    </div>
                               </div>
                          </div>
                      </div>
                  </div>
              );
          default:
              return (
                   <div className="w-full h-full flex items-center justify-center text-white/40">
                      <DialogTitle className="sr-only">Resource Preview</DialogTitle>
                      <DialogDescription className="sr-only">No preview available</DialogDescription>
                      <p>Preview not available</p>
                   </div>
              );
      }
  };

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      <Sidebar currentPage="ResourceLibrary" onNavigate={onNavigate} onSupportClick={() => setIsSupportPopupOpen(true)} />

      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1400px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                <button 
                    onClick={() => onNavigate('Home')}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                >
                    <ArrowLeft size={24} />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">{t("Resource Library")}</h1>
                    <p className="text-white/60">{t("Your central hub for study materials")}</p>
                </div>
             </div>
             
             <div className="flex items-center gap-4">
                 <div className="[&>div]:mb-0">
                    <Header 
                        showGreeting={false} 
                        onAddClick={() => setIsAddLibraryModalOpen(true)}
                        onClockClick={onClockClick}
                        onWellbeingClick={() => onNavigate('Wellbeing')}
                        onProfileClick={onProfileClick}
                        onFocusSessionClick={onFocusSessionClick}
                    />
                 </div>
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Filters Sidebar */}
              <div className="lg:col-span-1 space-y-6">
                  <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                      <div className="flex items-center gap-2 mb-6 text-white/80">
                          <ListFilter size={18} />
                          <span className="font-bold">{t("Filters")}</span>
                      </div>
                      
                      <div className="space-y-6">
                          <div className="space-y-2">
                              <label className="text-xs font-bold text-white/40 uppercase tracking-wider">{t("Subject")}</label>
                              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                                  <SelectTrigger className="bg-white/5 border-white/10 text-white w-full">
                                      <SelectValue placeholder={t("Select Subject")} />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                      <SelectItem value="all">{t("All Subjects")}</SelectItem>
                                      {subjects.map((subject, index) => (
                                          <SelectItem key={`${subject.name}-${index}`} value={subject.name}>{subject.name}</SelectItem>
                                      ))}
                                  </SelectContent>
                              </Select>
                          </div>

                          <div className="space-y-2">
                              <label className="text-xs font-bold text-white/40 uppercase tracking-wider">{t("Category")}</label>
                              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                  <SelectTrigger className="bg-white/5 border-white/10 text-white w-full">
                                      <SelectValue placeholder={t("Select Category")} />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                      <SelectItem value="all">{t("All Categories")}</SelectItem>
                                      {categories.map(cat => (
                                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                      ))}
                                  </SelectContent>
                              </Select>
                          </div>
                      </div>
                  </div>
              </div>

              {/* Main Content */}
              <div className="lg:col-span-3 space-y-6">
                  {/* Search Bar */}
                  <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                      <Input 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={t("Search resources by title...")} 
                          className="bg-[#2e2b5b]/40 backdrop-blur-md border-white/5 text-white pl-12 h-12 text-lg rounded-xl focus-visible:ring-purple-500/50"
                      />
                  </div>

                  {/* Resource Grid */}
                  <div className="space-y-3">
                      {filteredResources.length > 0 ? (
                          filteredResources.map(resource => (
                              <div 
                                  key={resource.id} 
                                  onClick={() => setViewResource(resource)}
                                  className="group bg-[#2e2b5b]/40 backdrop-blur-md border border-white/5 hover:border-white/10 p-4 rounded-xl flex items-center gap-4 transition-all hover:bg-[#2e2b5b]/60 hover:shadow-lg cursor-pointer"
                              >
                                  <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                                      {getIcon(resource.type)}
                                  </div>
                                  
                                  <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 mb-1">
                                          <h3 className="text-white font-bold truncate">{resource.title}</h3>
                                          <span className="px-2 py-0.5 rounded-full bg-white/5 text-white/40 text-[10px] font-bold uppercase tracking-wider">
                                              {resource.subject}
                                          </span>
                                      </div>
                                      <div className="flex items-center gap-4 text-xs text-white/40">
                                          <span>{resource.category}</span>
                                          <span>•</span>
                                          <span>{resource.date}</span>
                                          {resource.size && (
                                              <>
                                                  <span>•</span>
                                                  <span>{resource.size}</span>
                                              </>
                                          )}
                                      </div>
                                  </div>

                                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10 rounded-full">
                                          <Download size={18} />
                                      </Button>
                                  </div>
                              </div>
                          ))
                      ) : (
                          <div className="text-center py-12 text-white/40">
                              <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
                              <p className="text-lg">{t("No resources found matching your filters.")}</p>
                          </div>
                      )}
                  </div>
              </div>
          </div>
        </div>

        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        {/* Enhanced Resource Viewer Dialog */}
        <Dialog open={!!viewResource} onOpenChange={(open) => { if (!open) { setViewResource(null); setIsFullScreen(false); setIsTextSelected(true); } }} modal={false}>
            <DialogContent className={`bg-[#1e1b4b] border-white/10 text-white p-0 gap-0 overflow-hidden flex flex-row shadow-2xl transition-all duration-300 ${
                isFullScreen 
                    ? 'w-screen h-screen max-w-none rounded-none border-0' 
                    : 'max-w-6xl h-[80vh]'
            }`}>
                {viewResource && (
                    viewResource.type === 'article' ? (
                        renderViewer(viewResource)
                    ) : (
                        <>
                    {/* Left Side: Preview Area */}
                    <div className="w-[320px] bg-[#13112b] relative flex flex-col border-r border-white/5 shrink-0 p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div className="px-3 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-bold flex items-center gap-2 w-fit">
                                 <ExternalLink size={12} />
                                 <span>{t("Preview")}</span>
                            </div>
                        </div>
                        
                        <div className="flex-1 flex flex-col items-center justify-center gap-6">
                            <div className="w-24 h-24 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shadow-[0_0_40px_rgba(59,130,246,0.2)] border border-blue-500/20">
                                 <Globe size={48} />
                            </div>
                            <div className="text-center">
                                <h3 className="text-lg font-bold text-white mb-1">{viewResource.title}</h3>
                                <p className="text-white/40 text-sm">{viewResource.subject}</p>
                            </div>
                             <a href="#" className="text-blue-400 text-xs underline opacity-60 hover:opacity-100 truncate max-w-[200px]">
                                {viewResource.url || 'https://example.com'}
                             </a>
                        </div>

                        <Button variant="outline" className="w-full mt-4 bg-white/5 hover:bg-white/10 border-white/10 text-white gap-2" asChild>
                            <a href={viewResource.url || '#'} target="_blank" rel="noopener noreferrer">
                                <ExternalLink size={16} /> {t("Open in Browser")}
                            </a>
                        </Button>
                    </div>

                    {/* Right Side: Details & Actions */}
                    <div className="flex-1 bg-[#1e1b4b] flex flex-col h-full min-w-0">
                        <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar flex-1">
                            {/* Header */}
                            <div>
                                <div className="flex justify-between items-start mb-4">
                                    <DialogTitle className="text-3xl font-bold leading-tight text-white">{viewResource.title}</DialogTitle>
                                </div>
                                <DialogDescription className="sr-only">Resource details and download options</DialogDescription>
                                
                                <div className="flex flex-wrap gap-2">
                                    <span className="px-3 py-1 rounded-lg bg-white/5 border border-white/5 text-sm font-medium text-white/60">
                                        {viewResource.subject}
                                    </span>
                                    <span className="px-3 py-1 rounded-lg bg-white/5 border border-white/5 text-sm font-medium text-white/60">
                                        {viewResource.category}
                                    </span>
                                </div>
                            </div>

                            {/* Info Grid */}
                            <div className="grid grid-cols-2 gap-4">
                                 <div className="bg-[#13112b] rounded-2xl p-5 border border-white/5">
                                    <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-2">{t("Date Added")}</span>
                                    <span className="text-lg font-bold text-white">{viewResource.date}</span>
                                 </div>
                                 
                                 <div className="bg-[#13112b] rounded-2xl p-5 border border-white/5">
                                    <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-2">{t("Type")}</span>
                                    <span className="text-lg font-bold text-white capitalize">{viewResource.type}</span>
                                 </div>
                                 
                                 <div className="col-span-2 bg-[#13112b] rounded-2xl p-5 border border-white/5">
                                    <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-2">{t("Status")}</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
                                        <span className="text-lg font-bold text-green-400">{t("Available")}</span>
                                    </div>
                                 </div>
                            </div>

                            {/* Info Box */}
                            <div className="bg-blue-600/10 border border-blue-500/20 rounded-2xl p-6">
                                <p className="text-blue-200 text-sm leading-relaxed">
                                    {t("This resource is available for immediate access. Download to save a copy for offline viewing or quick reference.")}
                                </p>
                            </div>
                        </div>

                        {/* Footer Action */}
                        <div className="p-8 pt-0 mt-auto">
                            <Button className="w-full h-14 text-lg font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/20 gap-2 rounded-xl">
                                {viewResource.type === 'link' ? <ExternalLink size={20} /> : <Download size={20} />}
                                {viewResource.type === 'link' ? t('Open Link') : t('Download Resource')}
                            </Button>
                        </div>
                    </div>
                        </>
                    )
                )}
            </DialogContent>
        </Dialog>

        <SupportModal 
            isOpen={isChatbotOpen} 
            onOpenChange={setIsChatbotOpen} 
            startMessage={chatbotMessage}
            onMessageHandled={() => setChatbotMessage(null)}
            onNavigate={onNavigate}
        />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />

        {/* Add To Library Selection Modal */}
        <Dialog open={isAddLibraryModalOpen} onOpenChange={setIsAddLibraryModalOpen}>
            <DialogContent className="bg-[#1e1b4b] border-white/10 text-white p-8 max-w-2xl">
                <DialogTitle className="text-2xl font-bold mb-2">{t("Add to Library")}</DialogTitle>
                <DialogDescription className="text-white/60 mb-8">{t("Choose what you want to add to your learning plan.")}</DialogDescription>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="relative group flex flex-col items-center justify-center p-8 rounded-2xl bg-[#13112b] border border-white/10 hover:border-purple-500/50 hover:bg-[#13112b]/80 transition-all gap-4 cursor-pointer">
                        <input 
                            type="file" 
                            accept=".pdf" 
                            onChange={handleBookUpload}
                            className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        />
                        <div className="w-16 h-16 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Book size={32} />
                        </div>
                        <span className="font-bold text-lg whitespace-nowrap">{t("Add Book")}</span>
                    </div>

                    <button 
                        className="group flex flex-col items-center justify-center p-8 rounded-2xl bg-[#13112b] border border-white/10 hover:border-purple-500/50 hover:bg-[#13112b]/80 transition-all gap-4"
                        onClick={() => {
                            setIsAddLibraryModalOpen(false);
                            if (onUploadClick) onUploadClick();
                            else if (onAddClick) onAddClick();
                        }}
                    >
                        <div className="w-16 h-16 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <GraduationCap size={32} />
                        </div>
                        <span className="font-bold text-lg whitespace-nowrap">{t("Add Course")}</span>
                    </button>
                    
                    <button 
                        className="group flex flex-col items-center justify-center p-8 rounded-2xl bg-[#13112b] border border-white/10 hover:border-purple-500/50 hover:bg-[#13112b]/80 transition-all gap-4"
                        onClick={() => {
                            setIsAddLibraryModalOpen(false);
                            setIsAddPastExamOpen(true);
                        }}
                    >
                        <div className="w-16 h-16 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <FileText size={32} />
                        </div>
                        <span className="font-bold text-lg whitespace-nowrap">{t("Add Past Exam")}</span>
                    </button>
                </div>
            </DialogContent>
        </Dialog>

        {/* Organize Book Modal */}
        <OrganizeBookModal 
            isOpen={isOrganizeBookOpen}
            onClose={() => setIsOrganizeBookOpen(false)}
            bookTitle={bookTitle}
            initialCourses={draftCourses}
            subjects={subjects}
            onConfirm={handleConfirmOrganize}
        />

        {/* Add Past Exam Modal */}
        <Dialog open={isAddPastExamOpen} onOpenChange={setIsAddPastExamOpen}>
            <DialogContent className="bg-[#1e1b4b] border-white/10 text-white p-6 max-w-lg">
                <DialogTitle className="text-xl font-bold mb-1">Upload Past Exam</DialogTitle>
                <DialogDescription className="text-white/60 mb-6">
                    Add a past exam to your library to help AI generate practice questions in this style.
                </DialogDescription>
                
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Exam Title</label>
                        <Input 
                            value={examTitle}
                            onChange={(e) => setExamTitle(e.target.value)}
                            placeholder="e.g. Calculus Final 2024"
                            className="bg-white/5 border-white/10 text-white"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Subject</label>
                        <Select value={examSubject} onValueChange={setExamSubject}>
                            <SelectTrigger className="bg-white/5 border-white/10 text-white">
                                <SelectValue placeholder="Select Subject" />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                {subjects.map((subject, index) => (
                                    <SelectItem key={`exam-${subject.name}-${index}`} value={subject.name}>{subject.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Content</label>
                        <div className="border border-dashed border-white/20 rounded-lg p-4 bg-white/5 hover:bg-white/10 transition-colors relative cursor-pointer">
                            <input 
                                type="file" 
                                accept=".txt,.md"
                                onChange={handleFileUpload}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center justify-center text-center gap-2">
                                <Upload size={24} className="text-white/40" />
                                <span className="text-sm text-white/60">Click to upload .txt or .md file</span>
                            </div>
                        </div>
                        <div className="relative">
                            <Textarea 
                                value={examContent}
                                onChange={(e) => setExamContent(e.target.value)}
                                placeholder="Or paste exam content here..."
                                className="min-h-[150px] bg-white/5 border-white/10 text-white resize-none"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <Button 
                            variant="ghost" 
                            onClick={() => setIsAddPastExamOpen(false)}
                            className="flex-1 hover:bg-white/10 text-white"
                        >
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleAddPastExam}
                            disabled={isSubmittingExam || !examTitle || !examSubject || !examContent}
                            className="flex-1 bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] hover:opacity-90 text-white font-bold"
                        >
                            {isSubmittingExam ? (
                                <div className="flex items-center gap-2">
                                    <LoaderCircle className="animate-spin" size={16} />
                                    <span>Saving...</span>
                                </div>
                            ) : "Add to Library"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    </main>
    </div>
  );
}