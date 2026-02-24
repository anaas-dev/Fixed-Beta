import { useState, useRef, useEffect } from 'react';
import { 
  ArrowLeft, 
  Undo2, 
  Redo2, 
  Bookmark, 
  Search, 
  Image as ImageIcon, 
  Type, 
  Bold, 
  Italic, 
  Underline, 
  Share,
  Download,
  ChevronDown,
  List,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Ban,
  PanelLeft,
  Mic,
  LoaderCircle,
  X,
  Play,
  Pause,
  Clock,
  FileAudio
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { auth } from '../utils/auth';
import { ToolsBar } from '../components/dashboard/ToolsBar';

interface OutlineItem {
  id: string;
  text: string;
  level: number;
  elementIndex: number;
}

interface NotesEditorProps {
  onNavigate: (page: string) => void;
  onClockClick?: () => void;
}

const FONTS = [
  { name: 'Optima', value: 'Optima, sans-serif' },
  { name: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { name: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { name: 'Courier New', value: '"Courier New", Courier, monospace' },
  { name: 'Georgia', value: 'Georgia, serif' },
  { name: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { name: 'Helvetica', value: 'Helvetica, Arial, sans-serif' }
];

const SIZES = [
  { label: '12', value: '1' },
  { label: '14', value: '2' },
  { label: '18', value: '3' },
  { label: '24', value: '4' },
  { label: '30', value: '5' },
  { label: '36', value: '6' },
  { label: '48', value: '7' }
];

const COLORS = [
  '#000000', // Black
  '#6B7280', // Gray
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#10B981', // Green
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#EC4899', // Pink
];

const HIGHLIGHT_COLORS = [
  '#facc15', // Yellow 400 - Vivid
  '#4ade80', // Green 400 - Vivid
  '#60a5fa', // Blue 400 - Vivid
  '#c084fc', // Purple 400 - Vivid
  '#f472b6', // Pink 400 - Vivid
  '#fb923c', // Orange 400 - Vivid
];

const DEFAULT_CONTENT = `
  <h1 class="text-3xl font-bold mb-6 text-gray-900">Anatomy: Thoracic Cavity Notes</h1>
  
  <p class="mb-4">
      <span class="font-bold text-purple-700">10/24/2025:</span> Remember to review the mediastinum divisions. The sternal angle is the key landmark.
  </p>
  <p class="mb-4">
      <span class="font-bold text-purple-700">10/25/2025:</span> Superior mediastinum contains:
      <br/>- Thymus
      <br/>- Great vessels
      <br/>- Trachea
      <br/>- Esophagus
  </p>
  <p class="mb-8">
      <span class="font-bold text-purple-700">Note:</span> Focus on the relationship between the aortic arch and the recurrent laryngeal nerve for the exam.
  </p>
  
  <h2 class="text-xl font-bold mb-4 text-gray-800">Mediastinum Compartments</h2>
  <ul class="list-disc pl-5 space-y-2 mb-6">
      <li><span class="font-medium">Superior:</span> Above the sternal angle (T4/T5)</li>
      <li><span class="font-medium">Anterior:</span> Between sternum and pericardium</li>
      <li><span class="font-medium">Middle:</span> Pericardium and heart</li>
      <li><span class="font-medium">Posterior:</span> Between pericardium and vertebrae</li>
  </ul>
`;

export default function NotesEditor({ onNavigate, onClockClick }: NotesEditorProps) {
  const { isDarkTheme } = useTheme();
  
  // -- State --
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [title, setTitle] = useState("Untitled (Draft)");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [selectedTool, setSelectedTool] = useState<'text' | 'image' | 'highlighter'>('text');
  const [zoom, setZoom] = useState(100);
  const [outlines, setOutlines] = useState<OutlineItem[]>([]);
  const [showOutline, setShowOutline] = useState(true);
  const [showAudioSidebar, setShowAudioSidebar] = useState(false);
  const [audioTranscript, setAudioTranscript] = useState<string>("");
  
  // Toolbar State
  const [currentFont, setCurrentFont] = useState(FONTS[0]);
  const [currentSize, setCurrentSize] = useState(SIZES[2]); // Default 18
  const [currentColor, setCurrentColor] = useState(COLORS[0]);
  const [currentHighlight, setCurrentHighlight] = useState(HIGHLIGHT_COLORS[0]);
  
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [showSizeMenu, setShowSizeMenu] = useState(false);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);

  // -- Refs --
  const editorRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontMenuRef = useRef<HTMLDivElement>(null);
  const sizeMenuRef = useRef<HTMLDivElement>(null);
  const colorMenuRef = useRef<HTMLDivElement>(null);
  const highlightMenuRef = useRef<HTMLDivElement>(null);

  // -- Helper: Parse Headings for Outline --
  const parseOutlines = () => {
    if (!editorRef.current) return;
    const headers = editorRef.current.querySelectorAll('h1, h2, h3');
    const newOutlines: OutlineItem[] = Array.from(headers).map((header, index) => ({
      id: `header-${index}`,
      text: header.textContent || 'Untitled Section',
      level: parseInt(header.tagName.substring(1)),
      elementIndex: index
    }));
    setOutlines(newOutlines);
  };

  // -- Helper: Scroll to Heading --
  const scrollToHeading = (index: number) => {
    if (!editorRef.current) return;
    const headers = editorRef.current.querySelectorAll('h1, h2, h3');
    const target = headers[index];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (target as HTMLElement).classList.add('bg-yellow-200/30', 'transition-colors', 'duration-500');
      setTimeout(() => {
        (target as HTMLElement).classList.remove('bg-yellow-200/30');
      }, 1000);
    }
  };

  // -- Speech to Text --
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingStartTime, setRecordingStartTime] = useState<number>(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [noteEvents, setNoteEvents] = useState<Array<{ time: number, text: string }>>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement>(null);
  const lastNoteCaptureTime = useRef<number>(0);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error("Microphone is not supported in this browser or environment.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        
        const file = new File([blob], "recording.webm", { type: "audio/webm" });
        handleTranscribe(file);
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingStartTime(Date.now());
      setNoteEvents([]);
      setAudioBlob(null);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
      setShowAudioSidebar(true);
      setAudioTranscript("");
      toast.info("Recording started... Click mic to stop.");
    } catch (err: any) {
      console.warn("Error accessing microphone:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        toast.error("Microphone permission denied. Please check your browser permissions.");
      } else if (err.name === 'NotFoundError') {
        toast.error("No microphone found. Please connect a device.");
      } else if (err.name === 'NotReadableError') {
        toast.error("Microphone is busy or not readable.");
      } else {
        toast.error("Could not access microphone.");
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleTranscribe = async (file: File) => {
      setIsTranscribing(true);
      // const loadingToast = toast.loading("Transcribing audio...");
      try {
          const token = (await auth.getToken()) || publicAnonKey;
          const formData = new FormData();
          formData.append('file', file);
          
          const res = await fetch(`${supabaseFunctionsUrl}/openai/transcribe`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${token}`
              },
              body: formData
          });

          if (!res.ok) throw new Error("Transcription failed");
          
          const data = await res.json();
          if (data.text) {
              setAudioTranscript(data.text);
              toast.success("Transcription complete");
          } else {
             toast.error("No speech detected");
          }
      } catch (err) {
          console.error(err);
          // Fallback for demo if backend fails
          toast.error("Failed to transcribe audio (Backend might be offline). Using mock data for demo.");
          setAudioTranscript("This is a simulated transcript of the anatomy lecture. The thoracic cavity is divided into three main compartments. The mediastinum is the central compartment. Remember that the sternal angle is a key landmark for locating the superior mediastinum.");
      } finally {
          setIsTranscribing(false);
      }
  };


  const toggleRecording = () => {
      if (isRecording) {
          stopRecording();
      } else {
          startRecording();
      }
  };

  // Cleanup audio URL on unmount
  useEffect(() => {
      return () => {
          if (audioUrl) {
              URL.revokeObjectURL(audioUrl);
          }
      };
  }, [audioUrl]);

  // -- Initialization --
  useEffect(() => {
    if (editorRef.current) {
        editorRef.current.innerHTML = content;
        parseOutlines();
    }
  }, []);

  // -- Content Change Handler --
  const handleContentInput = () => {
    if (editorRef.current) {
        parseOutlines();

        // Capture note events during recording
        if (isRecording) {
            const now = Date.now();
            // Throttle captures to avoid too many events
            if (now - lastNoteCaptureTime.current > 3000) { 
                const selection = window.getSelection();
                let text = "";
                
                // Try to get meaningful text from current selection/line
                if (selection && selection.anchorNode) {
                    text = selection.anchorNode.textContent || "";
                }
                
                // If text is too short, try to look at the whole paragraph or line
                if (text.trim().length < 5 && selection?.anchorNode?.parentElement) {
                    text = selection.anchorNode.parentElement.textContent || "";
                }

                if (text.trim().length > 3) {
                    setNoteEvents(prev => [...prev, {
                        time: now - recordingStartTime,
                        text: text.trim().substring(0, 60) + (text.length > 60 ? "..." : "")
                    }]);
                    lastNoteCaptureTime.current = now;
                }
            }
        }
    }
  };

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const seekAudio = (timeMs: number) => {
      if (audioPlayerRef.current) {
          audioPlayerRef.current.currentTime = timeMs / 1000;
          audioPlayerRef.current.play().catch(e => console.error("Play error:", e));
      }
  };

  // -- Click Outside Handlers for Menus --
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (fontMenuRef.current && !fontMenuRef.current.contains(event.target as Node)) {
        setShowFontMenu(false);
      }
      if (sizeMenuRef.current && !sizeMenuRef.current.contains(event.target as Node)) {
        setShowSizeMenu(false);
      }
      if (colorMenuRef.current && !colorMenuRef.current.contains(event.target as Node)) {
        setShowColorMenu(false);
      }
      if (highlightMenuRef.current && !highlightMenuRef.current.contains(event.target as Node)) {
        setShowHighlightMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // -- Editor Commands --
  const execCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    
    // Ensure focus is returned to the editor if lost
    if (editorRef.current && document.activeElement !== editorRef.current) {
      editorRef.current.focus();
    }
    
    parseOutlines();
  };

  // Utility to prevent focus loss when clicking toolbar buttons
  const preventFocusLoss = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  const handleFontChange = (font: typeof FONTS[0]) => {
    setCurrentFont(font);
    execCommand('fontName', font.value);
    setShowFontMenu(false);
  };

  const handleSizeChange = (size: typeof SIZES[0]) => {
    setCurrentSize(size);
    execCommand('fontSize', size.value);
    setShowSizeMenu(false);
  };

  const handleColorChange = (color: string) => {
    setCurrentColor(color);
    execCommand('foreColor', color);
    setShowColorMenu(false);
  };

  const handleHighlightChange = (color: string) => {
    setCurrentHighlight(color);
    // If the highlighter tool is NOT active, apply immediately and close menu.
    // If the highlighter tool IS active, just change the color for future swipes.
    if (selectedTool !== 'highlighter') {
        execCommand('hiliteColor', color);
        setShowHighlightMenu(false);
    } else {
        // Just update state, keep menu open or closed? 
        // Better UX: Close menu, user continues highlighting with new color
        setShowHighlightMenu(false);
    }
  };

  const removeHighlight = () => {
    if (selectedTool !== 'highlighter') {
        execCommand('hiliteColor', 'transparent');
    } else {
        setCurrentHighlight('transparent');
    }
    setShowHighlightMenu(false);
  };

  // -- Image Upload --
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageUrl = e.target?.result as string;
        if (editorRef.current) {
          editorRef.current.focus();
          document.execCommand('insertImage', false, imageUrl);
          parseOutlines();
          toast.success("Image uploaded");
        }
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // -- Auto-Highlight on Selection (When Tool Active) --
  const handleEditorMouseUp = () => {
    if (selectedTool === 'highlighter') {
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && editorRef.current?.contains(selection.anchorNode)) {
            // Check if selection is within editor
            document.execCommand('hiliteColor', false, currentHighlight);
            // Optionally clear selection so user can highlight next thing immediately without clicking away?
            // Standard behavior usually keeps selection. Let's keep it.
        }
    }
  };

  return (
    <div className={`min-h-screen flex flex-col ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'} text-white font-sans transition-colors duration-500`}>
      <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />

      {/* -- Header -- */}
      <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#1e1b4b]/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => onNavigate('Courses')} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/70 hover:text-white" title="Back to Courses">
            <ArrowLeft size={20} />
          </button>
          
          <button 
            onClick={() => setShowOutline(!showOutline)} 
            className={`p-2 rounded-lg transition-colors ${showOutline ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
            title={showOutline ? "Hide Outline" : "Show Outline"}
          >
            <PanelLeft size={20} />
          </button>

          <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setIsEditingTitle(true)}>
            {isEditingTitle ? (
                <input 
                    type="text" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={() => setIsEditingTitle(false)}
                    onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
                    autoFocus
                    className="bg-transparent border-b border-purple-500 outline-none text-lg font-medium w-48"
                />
            ) : (
                <>
                    <h1 className="text-lg font-medium group-hover:text-purple-400 transition-colors">{title}</h1>
                    <ChevronDown size={16} className="text-white/40 group-hover:text-purple-400" />
                </>
            )}
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 border border-white/5 relative">
             <button 
                className="p-2 hover:bg-white/10 rounded-md text-white/70 hover:text-white transition-colors" 
                title="Undo" 
                onClick={() => execCommand('undo')}
                onMouseDown={preventFocusLoss}
             >
                <Undo2 size={18} />
            </button>
            <button 
                className="p-2 hover:bg-white/10 rounded-md text-white/70 hover:text-white transition-colors" 
                title="Redo" 
                onClick={() => execCommand('redo')}
                onMouseDown={preventFocusLoss}
            >
                <Redo2 size={18} />
            </button>
            <div className="w-px h-5 bg-white/10 mx-1" />

            <button 
                className={`p-2 rounded-md transition-colors ${selectedTool === 'image' ? 'bg-[#d946ef] text-white shadow-lg' : 'text-white/70 hover:bg-white/10'}`} 
                onClick={() => { setSelectedTool('image'); fileInputRef.current?.click(); }}
                title="Insert Image"
            >
                <ImageIcon size={18} />
            </button>
            
            <button 
                className={`p-2 rounded-md transition-colors ${isRecording ? 'bg-red-500 text-white shadow-lg animate-pulse' : 'text-white/70 hover:bg-white/10'}`} 
                onClick={toggleRecording}
                disabled={isTranscribing}
                title={isRecording ? "Stop Recording" : "Voice Note"}
            >
                {isTranscribing ? <LoaderCircle size={18} className="animate-spin" /> : <Mic size={18} />}
            </button>

             <button 
                className={`p-2 rounded-md transition-colors ${selectedTool === 'text' ? 'bg-[#d946ef] text-white shadow-lg' : 'text-white/70 hover:bg-white/10'}`} 
                onClick={() => setSelectedTool('text')}
                title="Text Tool"
            >
                <Type size={18} />
            </button>
            
            <div className="w-px h-5 bg-white/10 mx-1" />
            
            {/* Font Dropdown */}
            <div className="relative" ref={fontMenuRef}>
              <button 
                className="px-3 py-1.5 hover:bg-white/10 rounded-md text-white/90 text-sm font-medium flex items-center gap-2 min-w-[100px] justify-between" 
                onClick={() => setShowFontMenu(!showFontMenu)}
                onMouseDown={preventFocusLoss}
                title="Font Family"
              >
                  <span className="truncate max-w-[80px]">{currentFont.name}</span>
                  <ChevronDown size={14} className="text-white/40" />
              </button>
              {showFontMenu && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-[#1e1b4b] border border-white/10 rounded-lg shadow-xl overflow-hidden z-50">
                  {FONTS.map(font => (
                    <button
                      key={font.name}
                      className="w-full text-left px-4 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                      style={{ fontFamily: font.value }}
                      onClick={() => handleFontChange(font)}
                      onMouseDown={preventFocusLoss}
                    >
                      {font.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Size Dropdown */}
            <div className="relative" ref={sizeMenuRef}>
               <button 
                  className="px-2 py-1.5 hover:bg-white/10 rounded-md text-white/90 text-sm font-medium flex items-center gap-1" 
                  onClick={() => setShowSizeMenu(!showSizeMenu)}
                  onMouseDown={preventFocusLoss}
                  title="Font Size"
              >
                  {currentSize.label} <ChevronDown size={14} className="text-white/40" />
              </button>
              {showSizeMenu && (
                <div className="absolute top-full left-0 mt-1 w-20 bg-[#1e1b4b] border border-white/10 rounded-lg shadow-xl overflow-hidden z-50">
                  {SIZES.map(size => (
                    <button
                      key={size.label}
                      className="w-full text-center px-2 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                      onClick={() => handleSizeChange(size)}
                      onMouseDown={preventFocusLoss}
                    >
                      {size.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {/* Color Picker */}
            <div className="relative mx-1" ref={colorMenuRef}>
              <button 
                className="w-6 h-6 rounded-full border border-white/20 ml-1 cursor-pointer hover:scale-110 transition-transform flex items-center justify-center"
                style={{ backgroundColor: currentColor }}
                onClick={() => setShowColorMenu(!showColorMenu)}
                onMouseDown={preventFocusLoss}
                title="Text Color"
              />
              {showColorMenu && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-40 p-2 bg-[#1e1b4b] border border-white/10 rounded-lg shadow-xl z-50 grid grid-cols-5 gap-2">
                  {COLORS.map(color => (
                    <button
                      key={color}
                      className="w-6 h-6 rounded-full border border-white/10 hover:scale-110 transition-transform"
                      style={{ backgroundColor: color }}
                      onClick={() => handleColorChange(color)}
                      onMouseDown={preventFocusLoss}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Highlighter */}
            <div className="relative mx-1 flex items-center" ref={highlightMenuRef}>
              <div className="flex bg-white/5 rounded-md overflow-hidden">
                <button 
                    className={`p-1.5 transition-colors ${selectedTool === 'highlighter' ? 'bg-[#d946ef] text-white' : 'hover:bg-white/10 text-white/70 hover:text-white'}`}
                    onClick={() => setSelectedTool(current => current === 'highlighter' ? 'text' : 'highlighter')}
                    onMouseDown={preventFocusLoss}
                    title="Highlight Tool"
                >
                    <Highlighter size={18} style={{ color: selectedTool === 'highlighter' ? 'white' : currentHighlight }} />
                </button>
                <button
                    className="p-0.5 hover:bg-white/10 text-white/40 hover:text-white transition-colors border-l border-white/10"
                    onClick={() => setShowHighlightMenu(!showHighlightMenu)}
                    onMouseDown={preventFocusLoss}
                >
                    <ChevronDown size={12} />
                </button>
              </div>
              
              {showHighlightMenu && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-32 p-2 bg-[#1e1b4b] border border-white/10 rounded-lg shadow-xl z-50">
                   <div className="grid grid-cols-3 gap-2 mb-2">
                      {HIGHLIGHT_COLORS.map(color => (
                        <button
                          key={color}
                          className="w-6 h-6 rounded-full border border-white/10 hover:scale-110 transition-transform"
                          style={{ backgroundColor: color }}
                          onClick={() => handleHighlightChange(color)}
                          onMouseDown={preventFocusLoss}
                        />
                      ))}
                   </div>
                   <button 
                      onClick={removeHighlight}
                      onMouseDown={preventFocusLoss}
                      className="w-full flex items-center justify-center gap-2 text-xs text-white/70 hover:text-white hover:bg-white/10 py-1 rounded transition-colors"
                   >
                      <Ban size={12} /> No Color
                   </button>
                </div>
              )}
            </div>

            <div className="w-px h-5 bg-white/10 mx-1" />
            
            <div className="flex items-center gap-0.5 px-1">
                <button className="p-1.5 hover:bg-white/10 rounded-md text-white/70" onClick={() => execCommand('bold')} onMouseDown={preventFocusLoss}><Bold size={16} /></button>
                <button className="p-1.5 hover:bg-white/10 rounded-md text-white/70" onClick={() => execCommand('italic')} onMouseDown={preventFocusLoss}><Italic size={16} /></button>
                <button className="p-1.5 hover:bg-white/10 rounded-md text-white/70" onClick={() => execCommand('underline')} onMouseDown={preventFocusLoss}><Underline size={16} /></button>
            </div>
        </div>

        <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-white/10 rounded-lg text-white/70 transition-colors"><Bookmark size={20} /></button>
            <button className="p-2 hover:bg-white/10 rounded-lg text-white/70 transition-colors"><Download size={20} /></button>
            <button className="p-2 bg-[#d946ef] hover:bg-[#c026d3] text-white rounded-lg shadow-lg transition-colors"><Share size={20} /></button>
            
            <div className="w-px h-6 bg-white/10 mx-2" />
            
            <ToolsBar 
                onClockClick={onClockClick}
                onWellbeingClick={() => onNavigate('Wellbeing')}
                onProfileClick={() => onNavigate('Settings')}
                theme="dark"
            />
        </div>
      </header>

      {/* -- Main Layout -- */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* -- Outline Sidebar -- */}
        {showOutline && (
          <div className="w-64 border-r border-white/10 bg-[#17153b]/50 flex flex-col hidden md:flex transition-all duration-300">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-medium">
                      <List size={18} />
                      <span>Note Outline</span>
                  </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  {outlines.length === 0 ? (
                      <div className="text-white/40 text-sm italic text-center mt-4">No headings found. Add H1, H2, or H3 to your notes to see an outline here.</div>
                  ) : (
                      <div className="space-y-1">
                          {outlines.map((item, i) => (
                              <button
                                  key={item.id}
                                  onClick={() => scrollToHeading(item.elementIndex)}
                                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors hover:bg-white/5 text-white/70 hover:text-white truncate flex items-center gap-2
                                      ${item.level === 1 ? 'font-bold text-white' : ''}
                                      ${item.level === 2 ? 'pl-6' : ''}
                                      ${item.level === 3 ? 'pl-9 text-xs' : ''}
                                  `}
                              >
                                  {item.level === 1 && <Heading1 size={12} className="opacity-50 shrink-0" />}
                                  {item.level === 2 && <Heading2 size={12} className="opacity-50 shrink-0" />}
                                  {item.level === 3 && <Heading3 size={12} className="opacity-50 shrink-0" />}
                                  <span className="truncate">{item.text}</span>
                              </button>
                          ))}
                      </div>
                  )}
              </div>
          </div>
        )}

        {/* -- Editor Area -- */}
        <div className="flex-1 bg-[#0f0e24] overflow-y-auto relative flex justify-center p-8 lg:p-12 custom-scrollbar">
            
            {/* Infinite Paper Container */}
            <div 
                ref={containerRef}
                className="w-full max-w-[850px] bg-white text-black shadow-2xl rounded-sm p-16 relative origin-top min-h-[1100px] h-fit"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center', marginBottom: '20vh' }}
            >
                {/* Editable Text Layer */}
                <div 
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={handleContentInput}
                    onMouseUp={handleEditorMouseUp}
                    className={`w-full h-full outline-none font-serif text-lg leading-relaxed empty:before:content-[attr(placeholder)] empty:before:text-gray-300 relative z-10 min-h-[1000px] ${selectedTool === 'highlighter' ? 'cursor-text selection:bg-transparent' : 'cursor-text'}`}
                    placeholder="Start typing your notes here..."
                    style={{
                         caretColor: 'black' // Ensure caret is visible
                    }}
                />
            </div>

            {/* Zoom Controls */}
            <div className="fixed bottom-6 right-8 bg-[#1e1b4b]/90 border border-white/10 backdrop-blur rounded-full px-4 py-2 flex items-center gap-4 text-sm font-medium text-white shadow-lg z-50">
                <button className="hover:text-purple-400 transition-colors" onClick={() => setZoom(z => Math.max(50, z - 10))}>-</button>
                <span className="w-8 text-center">{zoom}%</span>
                <button className="hover:text-purple-400 transition-colors" onClick={() => setZoom(z => Math.min(200, z + 10))}>+</button>
            </div>
        </div>

        {/* -- Audio Notes Sidebar -- */}
        {showAudioSidebar && (
            <div className="w-80 border-l border-white/10 bg-[#17153b]/50 flex flex-col transition-all duration-300 backdrop-blur-sm z-40">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-white font-medium">
                        <Mic size={18} className={isRecording ? "text-red-500 animate-pulse" : "text-purple-400"} />
                        <span>Audio Notes</span>
                    </div>
                    <button 
                        onClick={() => setShowAudioSidebar(false)} 
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                    {isRecording ? (
                        <div className="flex flex-col gap-6 mt-4">
                            <div className="flex flex-col items-center gap-3 text-white/60">
                                <span className="relative flex h-16 w-16">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-20"></span>
                                  <span className="relative inline-flex rounded-full h-16 w-16 bg-red-500/10 items-center justify-center border border-red-500/50">
                                      <Mic size={32} className="text-red-500" />
                                  </span>
                                </span>
                                <p className="italic animate-pulse">Recording in progress...</p>
                                <p className="text-xs font-mono bg-white/5 px-2 py-1 rounded">
                                    {formatTime(Date.now() - recordingStartTime)}
                                </p>
                            </div>

                            {/* Live Events Feed */}
                            {noteEvents.length > 0 && (
                                <div className="space-y-2 px-2">
                                    <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">Note Sync</h4>
                                    {noteEvents.slice(-3).map((event, i) => ( // Show last 3 only while recording
                                        <div key={i} className="flex items-start gap-2 text-xs text-white/50 animate-in fade-in slide-in-from-left-2">
                                            <span className="font-mono text-purple-400 whitespace-nowrap">{formatTime(event.time)}</span>
                                            <span className="truncate">{event.text}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (audioUrl || audioTranscript) ? (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                           {/* Audio Player */}
                           {audioUrl && (
                               <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                   <div className="flex items-center gap-2 mb-2 text-xs text-white/50">
                                       <FileAudio size={12} />
                                       <span>Recording</span>
                                   </div>
                                   <audio 
                                       ref={audioPlayerRef} 
                                       src={audioUrl} 
                                       controls 
                                       className="w-full h-8" 
                                       style={{ filter: 'invert(1) hue-rotate(180deg)', borderRadius: '4px' }}
                                       onError={(e) => console.error("Audio load error:", e)}
                                   />
                               </div>
                           )}

                           {/* Transcript Section */}
                           {audioTranscript && (
                               <div className="space-y-2">
                                   <h3 className="text-sm font-bold text-white/80 flex items-center gap-2">
                                       Transcript
                                   </h3>
                                   <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-sm text-white/70 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto custom-scrollbar">
                                       {audioTranscript}
                                   </div>
                               </div>
                           )}

                           {/* Timeline Association */}
                           {noteEvents.length > 0 && (
                               <div className="space-y-2">
                                    <h3 className="text-sm font-bold text-white/80 flex items-center gap-2">
                                        <Clock size={14} className="text-purple-400" />
                                        Notes Timeline
                                    </h3>
                                    <div className="space-y-2">
                                        {noteEvents.map((event, i) => (
                                            <button 
                                                key={i}
                                                onClick={() => seekAudio(event.time)}
                                                className="w-full text-left p-2.5 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 hover:border-purple-500/30 transition-all group flex gap-3"
                                            >
                                                <span className="text-xs font-mono text-purple-400 group-hover:text-purple-300 py-0.5 px-1.5 bg-purple-500/10 rounded shrink-0">
                                                    {formatTime(event.time)}
                                                </span>
                                                <span className="text-sm text-white/70 group-hover:text-white line-clamp-2 break-all">
                                                    {event.text}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                               </div>
                           )}
                           
                           {!audioTranscript && !audioUrl && (
                               <div className="text-center text-white/30 py-8">
                                   Processing recording...
                               </div>
                           )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-white/20 gap-3">
                           <div className="p-4 rounded-full bg-white/5">
                                <Mic size={32} />
                           </div>
                           <p className="text-center italic px-4 text-sm">Tap the microphone to start recording audio notes</p>
                           <p className="text-xs text-white/10 text-center px-6">Your notes will be automatically synced with the audio timeline.</p>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>
    </div>
  );
}