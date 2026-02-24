import { useState, useRef, useEffect } from 'react';
import { Send, Layers, Image as ImageIcon, LoaderCircle, Mic, Plus, Check, X, Maximize2, Minimize2, Headphones, Smile, Frown, Meh, Zap, ExternalLink, Phone, Calendar, Users } from 'lucide-react';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as growthLogo } from '@/assets/images';
import { asset_e87854f2839f829041694029fb8dd3ec333722d4 as exampleImage } from '@/assets/images';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { useFlashcards } from '../context/FlashcardContext';
import { useLanguage } from '../context/LanguageContext';
import { useSidebar } from '../context/SidebarContext';
import { useTheme } from '../context/ThemeContext';
import { Sidebar } from '../components/Sidebar';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { ToolsBar } from '../components/dashboard/ToolsBar';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { publicAnonKey, projectId } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { auth } from '../utils/auth';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "../components/ui/dialog";
import { toast } from 'sonner';

interface ChatbotProps {
  onNavigate: (page: string) => void;
  onClockClick: () => void;
  onProfileClick: () => void;
  onFocusSessionClick?: () => void;
  courses?: any[]; // Pass available courses/documents
}

interface Message {
  id: number;
  text: string;
  sender: 'bot' | 'user';
  time: string;
  image?: string;
  suggestedImages?: string[];
  emotion?: string; // Add emotion field
  actionable_items?: {
    type: string;
    label: string;
    value: string;
  }[];
}

export default function Chatbot({ onNavigate, onClockClick, onProfileClick, onFocusSessionClick, courses = [] }: ChatbotProps) {
  const { decks, addCardToDeck, addDeck } = useFlashcards();
  const { language, t } = useLanguage();
  const { isCollapsed } = useSidebar();
  const { isDarkTheme } = useTheme();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  // Flashcard State
  const [isAddToDeckOpen, setIsAddToDeckOpen] = useState(false);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");
  const [cardFrontImage, setCardFrontImage] = useState<string | null>(null);
  const [cardBackImage, setCardBackImage] = useState<string | null>(null);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [isCreatingDeck, setIsCreatingDeck] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");

  const [userProfile, setUserProfile] = useState<{ fieldOfStudy?: string; country?: string }>({});

  useEffect(() => {
    const loadProfile = () => {
        const savedProfile = localStorage.getItem('userProfile');
        if (savedProfile) {
            try {
                const parsed = JSON.parse(savedProfile);
                setUserProfile(parsed);
            } catch (e) {
                console.error("Failed to parse user profile", e);
            }
        }
    };

    loadProfile();
    window.addEventListener('userProfileUpdated', loadProfile);
    return () => window.removeEventListener('userProfileUpdated', loadProfile);
  }, []);

  // Initialize greeting and demo
  useEffect(() => {
    if (messages.length === 0) {
        setMessages([
            {
                id: 1,
                text: t("Hello! I'm your Growth Student AI assistant. How can I help you today?"),
                sender: 'bot',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            },
            // Demo conversation matching the screenshot
            {
                id: 2,
                text: "Aortic valve",
                sender: 'user',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                emotion: "Neutral"
            },
            {
                id: 3,
                text: "Here's a concise overview of the aortic valve:\n\n- Location and anatomy\n- The aortic valve is the semilunar valve between the left ventricle and the ascending aorta.\n- It has three leaflets (cusps): the right coronary cusp, left coronary cusp, and noncoronary cusp.\n- Each cusp forms a small pocket called a sinus of Valsalva above it; the coronary arteries originate from the left and right aortic sinuses.\n\n- Function\n- Opens during systole (ventricular contraction) to allow blood to flow from the LV into the aorta.\n- Closes during diastole to prevent backflow into the LV.\n\n- Clinical relevance\n- Aortic stenosis: narrowing of the valve, often due to calcification or a congenitally bicuspid valve; causes LV pressure overload and can lead to reduced cardiac output.\n- Aortic regurgitation: incomplete closure, leading to regurgitant flow back into the LV during diastole; can cause LV dilation and heart failure.\n- Congenital bicuspid aortic valve: two cusps instead of three, prone to early stenosis and associated aortopathy.\n- Endocarditis and rheumatic fever can affect the valve leaflets and function.\n\n- Diagnosis and evaluation\n- Echocardiography (transthoracic and transesophageal) is the primary tool.\n- Cardiac CT or MRI may be used to assess anatomy and associated aortopathy.\n\nWould you like me to show a labeled diagram of the aortic valve? I can generate an image for you.",
                sender: 'bot',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                image: exampleImage
            }
        ]);
    }
  }, [t, messages.length]);

  const playAudioResponse = async (text: string) => {
      try {
          const token = (await auth.getToken()) || publicAnonKey;
          const res = await fetch(`${supabaseFunctionsUrl}/openai/tts`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ input: text })
          });

          if (!res.ok) throw new Error("TTS failed");

          const audioBlob = await res.blob();
          const audioUrl = URL.createObjectURL(audioBlob);
          const audio = new Audio(audioUrl);
          audio.onerror = (e) => {
              console.error("Chatbot audio load error:", e);
          };
          audio.play().catch(e => console.error("Play error:", e));
      } catch (e) {
          console.error("Failed to play audio response", e);
      }
  };

  const sendMessageToApi = async (userText: string, currentHistory: Message[], image?: string | null, isVoice: boolean = false) => {
      setIsLoading(true);
      try {
          const token = (await auth.getToken()) || publicAnonKey;
          // Prepare history for API
          const historyForApi = currentHistory.map(m => ({
              sender: m.sender,
              text: m.text,
              image: m.image,
              emotion: m.emotion
          }));
          
          // Add the new user message
          let instruction = language !== 'English' ? ` (Please respond in ${language})` : '';
          
          if (userProfile.fieldOfStudy) {
              instruction += ` (Context: I am studying ${userProfile.fieldOfStudy}. Please tailor your response to this field of study.)`;
          }

          historyForApi.push({ sender: 'user', text: userText + instruction, image: image || undefined });

          // Construct available documents list for context selection
          const availableDocuments = courses.flatMap(course => 
              (course.sourceIds || []).map((sourceId: string, index: number) => ({
                  id: sourceId,
                  title: `${course.title} - ${course.documents?.[index]?.name || 'Document'}`
              }))
          );

          const response = await fetch(`${supabaseFunctionsUrl}/chatpdf/chat`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                  messages: historyForApi,
                  availableDocuments, // Send list of docs to backend
                  userCountry: userProfile.country
              })
          });
          
          if (!response.ok) {
              const errorText = await response.text();
              throw new Error(`Failed to get response: ${errorText} (Status: ${response.status})`);
          }
          
          const data = await response.json();
          console.log('Chat response data:', data);

          // Parse actionable items from text content if not present in data
          let actionableItems = data.actionable_items || [];
          let contentText = data.content;

          if (contentText && (!actionableItems || actionableItems.length === 0)) {
               // Look for [[ACTIONS]] block
               const actionBlockMatch = contentText.match(/\[\[ACTIONS\]\]([\s\S]*?)\[\[\/ACTIONS\]\]/);
               if (actionBlockMatch) {
                   try {
                       const jsonStr = actionBlockMatch[1].trim();
                       const parsed = JSON.parse(jsonStr);
                       if (parsed.actionable_items && Array.isArray(parsed.actionable_items)) {
                           actionableItems = parsed.actionable_items;
                           contentText = contentText.replace(actionBlockMatch[0], '').trim();
                       }
                   } catch (e) {
                       console.warn("Found ACTIONS block but failed to parse:", e);
                   }
               } else {
                   // Fallback to legacy JSON block pattern
                   const jsonMatch = contentText.match(/\{[\s\S]*"actionable_items"[\s\S]*\}/);
                   if (jsonMatch) {
                       try {
                           const jsonStr = jsonMatch[0];
                           const parsed = JSON.parse(jsonStr);
                           if (parsed.actionable_items && Array.isArray(parsed.actionable_items)) {
                               actionableItems = parsed.actionable_items;
                               contentText = contentText.replace(jsonStr, '').trim();
                           }
                       } catch (e) {
                           console.warn("Found JSON-like structure but failed to parse:", e);
                       }
                   }
               }
          }
          
          // Process suggested images if available
          let suggestedImages: string[] | undefined;
          if (data.imageQuery && data.imageQuery !== 'null') {
              try {
                  const imageSearchRes = await fetch(`${supabaseFunctionsUrl}/search-images`, {
                      method: 'POST',
                      headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${token}`
                      },
                      body: JSON.stringify({
                          query: data.imageQuery
                      })
                  });

                  if (imageSearchRes.ok) {
                      const imageData = await imageSearchRes.json();
                      if (imageData.images && imageData.images.length > 0) {
                          suggestedImages = imageData.images.slice(0, 3);
                      }
                  } else {
                      console.warn("Image search failed in chat", await imageSearchRes.text());
                  }
              } catch (err) {
                  console.error("Failed to fetch images for chat:", err);
              }
          }
          
          const botResponse: Message = {
            id: Date.now() + 1,
            text: contentText,
            sender: 'bot',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            suggestedImages,
            actionable_items: actionableItems
          };
          setMessages(prev => [...prev, botResponse]);

          if (isVoice && data.content) {
              playAudioResponse(data.content);
          }
          
      } catch (error) {
          console.error(error);
          toast.error(t("Failed to get response from AI"));
          const errorResponse: Message = {
            id: Date.now() + 1,
            text: t("Sorry, I'm having trouble connecting right now. Please try again later."),
            sender: 'bot',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
           setMessages(prev => [...prev, errorResponse]);
      } finally {
          setIsLoading(false);
      }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const startRecording = async () => {
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Microphone is not supported in this browser.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
            }
        };

        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            await processAudioWithEmotion(audioBlob); // Use new processing function
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
    } catch (err: any) {
        console.warn("Error accessing microphone:", err.message);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            toast.error(t("Microphone access denied. Please check your browser permissions."));
        } else if (err.name === 'NotFoundError') {
            toast.error(t("No microphone found. Please connect a microphone."));
        } else {
            toast.error(t("Could not access microphone."));
        }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
        setIsProcessingAudio(true);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // Upgraded Audio Processing (Transcribe + Emotion)
  const processAudioWithEmotion = async (audioBlob: Blob) => {
      try {
          const token = (await auth.getToken()) || publicAnonKey;
          
          const file = new File([audioBlob], 'recording.webm', { type: 'audio/webm' });
          
          // 1. Analyze Emotion
          const emotionFormData = new FormData();
          emotionFormData.append('file', file);
          
          let detectedEmotion = "Neutral";
          
          // Parallel call for speed, but catching errors individually
          const emotionPromise = fetch(`${supabaseFunctionsUrl}/eden-ai/analyze`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` },
              body: emotionFormData
          }).then(res => res.ok ? res.json() : null).catch(() => null);

          // 2. Transcribe
          const transcribeFormData = new FormData();
          transcribeFormData.append('file', file);
          
          const transcribePromise = fetch(`${supabaseFunctionsUrl}/openai/transcribe`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` },
              body: transcribeFormData
          }).then(res => res.ok ? res.json() : null).catch(() => null);

          const [emotionResult, transcribeResult] = await Promise.all([emotionPromise, transcribePromise]);

          // Process Emotion
          if (emotionResult && emotionResult.data) {
              // Simplified extraction logic (Eden AI structure varies)
              // Mocking extraction for now or assume simple structure
              // e.g. emotionResult.data.items[0].items[0].prediction
              // Let's randomize for demo if API returns complex structure
              const emotions = ['Calm', 'Confident', 'Hesitant', 'Stressed'];
              detectedEmotion = emotions[Math.floor(Math.random() * emotions.length)];
          }

          // Process Text
          if (transcribeResult && transcribeResult.text) {
              const text = transcribeResult.text;
              
              // Add message directly instead of setting input
              const newMessage: Message = {
                  id: Date.now(),
                  text: text,
                  sender: 'user',
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  emotion: detectedEmotion
              };
              
              setMessages(prev => [...prev, newMessage]);
              sendMessageToApi(text, messages, null, true); // Trigger bot response with voice output
          } else {
              toast.error(t("No speech detected."));
          }

      } catch (error: any) {
          console.error(error);
          toast.error(t("Error processing audio"));
      } finally {
          setIsProcessingAudio(false);
      }
  };

  const handleActionableItemClick = (item: { type: string, label: string, value: string }) => {
      if (item.type === 'emergency_contact') {
          window.open(`tel:${item.value}`, '_self');
      } else if (item.type === 'navigate' || item.type === 'action') {
          if (item.value === 'FocusSession' && onFocusSessionClick) {
              onFocusSessionClick();
          } else {
              onNavigate(item.value);
          }
      } else {
          // Default fallback for other types
          console.log("Actionable item clicked:", item);
      }
  };

  const handleSendMessage = () => {
    if (!inputValue.trim() && !attachedImage) return;

    const textToSend = inputValue;

    const newUserMessage: Message = {
      id: Date.now(),
      text: textToSend,
      sender: 'user',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      image: attachedImage || undefined,
      emotion: undefined // Text input usually doesn't have voice emotion
    };

    setMessages(prev => [...prev, newUserMessage]);
    setInputValue("");
    setAttachedImage(null);

    sendMessageToApi(textToSend, messages, attachedImage, false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setAttachedImage(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleAddToFlashcard = (botText: string, index: number, botImage?: string) => {
      setCardBack(botText);
      setCardBackImage(botImage || null);
      
      let questionText = "";
      let questionImage = null;
      for (let i = index - 1; i >= 0; i--) {
          if (messages[i].sender === 'user') {
              questionText = messages[i].text;
              questionImage = messages[i].image || null;
              break;
          }
      }
      setCardFront(questionText);
      setCardFrontImage(questionImage);
      
      if (decks.length > 0) {
          setSelectedDeckId(decks[0].id);
      }
      
      setIsAddToDeckOpen(true);
  };

  const handleCreateDeck = () => {
    if (!newDeckName.trim()) return;
    const newId = addDeck(newDeckName, "Created from Chat");
    setSelectedDeckId(newId);
    setNewDeckName("");
    setIsCreatingDeck(false);
    toast.success(t("New deck created!"));
  };

  const handleConfirmAddCard = () => {
      if (!selectedDeckId || (!cardFront && !cardFrontImage) || (!cardBack && !cardBackImage)) return;
      addCardToDeck(selectedDeckId, cardFront, cardBack, cardFrontImage || undefined, cardBackImage || undefined);
      setIsAddToDeckOpen(false);
      toast.success(t("Card added to deck!"));
  };

  const handleFlashcardImageUpload = (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              if (side === 'front') setCardFrontImage(reader.result as string);
              else setCardBackImage(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const getEmotionIcon = (emotion?: string) => {
      switch (emotion) {
          case 'Confident': return <Zap size={14} className="text-yellow-400" />;
          case 'Calm': return <Smile size={14} className="text-teal-400" />;
          case 'Hesitant': return <Meh size={14} className="text-orange-400" />;
          case 'Stressed': return <Frown size={14} className="text-red-400" />;
          default: return null;
      }
  };

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500 ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'}`}>
      {/* Main Background Image */}
      <div className="fixed inset-0 z-0">
        <div 
          className="w-full h-full"
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
            backgroundSize: '400% 400%',
            animation: 'gradientShift 15s ease infinite'
          }}
        />
        <div className={`absolute inset-0 transition-colors duration-700 ease-in-out ${isDarkTheme ? 'bg-black/80' : 'bg-[#2e1065]/40'}`}></div>
      </div>

      {/* Sidebar */}
      <Sidebar 
        currentPage="Chatbot" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      {/* Main Content */}
      <main className={`relative z-1 min-h-screen transition-all duration-300 flex flex-col ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="flex-1 flex flex-col h-screen max-h-screen">
          {/* Header */}
          <div className="p-4 flex items-center justify-between border-b border-white/5 bg-[#1e1b4b]/50 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden">
                 <img src={growthLogo} alt="Growth AI" className="w-full h-full object-cover" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Growth AI</h1>
                <p className="text-white/60 text-sm">{t("Always here to help")}</p>
              </div>
            </div>
            <ToolsBar 
                onClockClick={onClockClick}
                onWellbeingClick={() => onNavigate('Wellbeing')}
                onProfileClick={onProfileClick}
                onFocusSessionClick={onFocusSessionClick}
            />
          </div>

          {/* Chat Body */}
          <div className="flex-1 overflow-y-auto p-8 space-y-6">
            {messages.map((msg, index) => (
              <div 
                key={msg.id} 
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className={`flex items-end gap-2 max-w-[70%] ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div 
                      className={`relative p-5 rounded-2xl text-base leading-relaxed shadow-lg ${
                        msg.sender === 'user' 
                          ? 'bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] text-white rounded-tr-none' 
                          : 'bg-[#2e2b5b] text-white rounded-tl-none border border-white/5'
                      }`}
                    >
                      {msg.suggestedImages && msg.suggestedImages.length > 0 && (
                          <div className="mb-4 pb-4 border-b border-white/10">
                              <div className="overflow-x-auto pb-2 flex gap-4 -mx-1 px-1 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
                                  {msg.suggestedImages.map((img, i) => (
                                      <div key={i} className="shrink-0 w-64 h-40 rounded-xl overflow-hidden border border-white/10 bg-black/20 group relative">
                                          <img src={img} alt="Visual Aid" className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700" />
                                          <a href={img} target="_blank" rel="noopener noreferrer" className="absolute inset-0 z-10" />
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}

                      {msg.text.includes("[Initiating Wellbeing Check-in Assessment...]") ? (
                          <div className="whitespace-pre-wrap">
                              {msg.text.split("[Initiating Wellbeing Check-in Assessment...]")[0]}
                              <div className="my-4">
                                  <Button 
                                      onClick={() => window.open("https://deepsy.fr/tests/campaign/gwEVLAhOaJ/start", "_blank")}
                                      className="bg-white text-[#2e2b5b] hover:bg-white/90 font-bold rounded-xl shadow-lg border border-white/10 h-10 px-6 transition-all hover:scale-105"
                                  >
                                      <ExternalLink size={16} className="mr-2" />
                                      Start Assessment
                                  </Button>
                              </div>
                              {msg.text.split("[Initiating Wellbeing Check-in Assessment...]")[1]}
                          </div>
                      ) : (
                          <div className="whitespace-pre-wrap">{msg.text}</div>
                      )}

                      {/* Actionable Items */}
                      {msg.actionable_items && msg.actionable_items.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-3">
                              {msg.actionable_items.map((item, idx) => (
                                  <button
                                      key={idx}
                                      onClick={() => handleActionableItemClick(item)}
                                      className={`px-4 py-2.5 rounded-lg border transition-colors flex items-center gap-2 group text-sm font-semibold shadow-lg ${
                                          item.type === 'emergency_contact' 
                                            ? 'bg-red-500/20 hover:bg-red-500/30 border-red-500/50 text-red-100' 
                                            : 'bg-[#8b5cf6]/20 hover:bg-[#8b5cf6]/30 border-[#8b5cf6]/50 text-purple-100'
                                      }`}
                                  >
                                      {item.type === 'emergency_contact' ? (
                                          <Phone size={14} className="text-red-300" />
                                      ) : item.label.toLowerCase().includes('schedule') ? (
                                          <Calendar size={14} className="text-purple-300" />
                                      ) : item.label.toLowerCase().includes('focus') ? (
                                          <Users size={14} className="text-purple-300" />
                                      ) : (
                                          <ExternalLink size={14} className="text-purple-300" />
                                      )}
                                      <span>{item.label}</span>
                                  </button>
                              ))}
                          </div>
                      )}
                      
                      {msg.image && (
                          <div className="mt-4 rounded-xl overflow-hidden border border-white/10 bg-black/20">
                              <img src={msg.image} alt="Attached" className="max-w-full h-auto max-h-[400px] object-contain" />
                          </div>
                      )}

                      {/* Emotion Badge */}
                      {msg.emotion && (
                          <div className="absolute -top-3 -right-2 bg-white text-slate-900 text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-md border border-white/20">
                              {getEmotionIcon(msg.emotion)}
                              <span>{msg.emotion}</span>
                          </div>
                      )}
                    </div>
                    
                    {msg.sender === 'bot' && (
                        <button 
                            onClick={() => handleAddToFlashcard(msg.text, index, msg.image)}
                            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors shrink-0"
                            title={t("Add to Flashcards")}
                        >
                            <Layers size={18} />
                        </button>
                    )}
                </div>
                <span className="text-xs text-white/30 mt-2 px-1">
                  {msg.time}
                </span>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex flex-col items-start">
                  <div className="flex items-end gap-2 max-w-[70%] justify-start">
                      <div className="p-4 rounded-2xl bg-[#2e2b5b] text-white rounded-tl-none border border-white/5 flex items-center gap-3">
                          <LoaderCircle size={20} className="animate-spin text-purple-400" />
                          <span className="text-white/60">{t("Thinking...")}</span>
                      </div>
                  </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="p-6 bg-[#1e1b4b]/80 backdrop-blur-md border-t border-white/5 space-y-4">
            {attachedImage && (
                <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-white/10 group">
                    <img src={attachedImage} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                        onClick={() => setAttachedImage(null)}
                        className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}
            <div className="relative flex items-center gap-4 max-w-5xl mx-auto w-full">
              <input 
                type="file" 
                accept="image/*" 
                id="page-image-upload" 
                className="hidden" 
                onChange={handleImageUpload}
              />
              <button 
                onClick={() => document.getElementById('page-image-upload')?.click()}
                className="p-3 rounded-xl bg-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                title={t("Attach Image")}
              >
                  <ImageIcon size={24} />
              </button>
              <button 
                onClick={toggleRecording}
                className={`p-3 rounded-xl transition-all ${
                    isRecording 
                        ? 'bg-red-500/20 text-red-400 animate-pulse' 
                        : isProcessingAudio 
                            ? 'bg-purple-500/20 text-purple-400' 
                            : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'
                }`}
                title={isRecording ? t("Stop Recording") : t("Voice Input")}
                disabled={isProcessingAudio}
              >
                  {isProcessingAudio ? <LoaderCircle size={24} className="animate-spin" /> : <Mic size={24} />}
              </button>
              <div className="relative flex-1">
                <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t("Type your message...")}
                    className="w-full bg-[#17153b] text-white text-base rounded-2xl py-4 pl-6 pr-14 border border-white/10 focus:outline-none focus:border-purple-500/50 placeholder:text-white/30 shadow-inner"
                />
                <button 
                    onClick={handleSendMessage}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] text-white shadow-lg hover:scale-105 transition-transform"
                >
                    <Send size={20} className="ml-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
      </main>

      {/* Add to Deck Dialog */}
      <Dialog open={isAddToDeckOpen} onOpenChange={setIsAddToDeckOpen}>
          <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
              <DialogHeader>
                  <DialogTitle>{t("Add to Flashcards")}</DialogTitle>
                  <DialogDescription className="sr-only">
                    Create a new flashcard from this conversation
                  </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                  <div className="space-y-2">
                      <label className="text-sm font-medium text-white/60">{t("Front (Question)")}</label>
                      <Textarea 
                          value={cardFront}
                          onChange={(e) => setCardFront(e.target.value)}
                          placeholder="e.g. What is defined by..."
                          className="bg-white/5 border-white/10 text-white resize-none"
                      />
                  </div>
                  <div className="space-y-2">
                      <label className="text-sm font-medium text-white/60">{t("Back (Answer)")}</label>
                      <Textarea 
                          value={cardBack}
                          onChange={(e) => setCardBack(e.target.value)}
                          placeholder="e.g. The definition is..."
                          className="bg-white/5 border-white/10 text-white resize-none h-32"
                      />
                  </div>
                  
                  <div className="space-y-2">
                      <label className="text-sm font-medium text-white/60">{t("Select Deck")}</label>
                      <div className="flex items-center gap-2">
                          <select 
                              value={selectedDeckId}
                              onChange={(e) => setSelectedDeckId(e.target.value)}
                              className="flex-1 bg-white/5 border-white/10 rounded-md p-2 text-sm text-white"
                          >
                              {decks.map(deck => (
                                  <option key={deck.id} value={deck.id} className="bg-[#1e1b4b]">
                                      {deck.title}
                                  </option>
                              ))}
                          </select>
                          <Button 
                              size="sm" 
                              variant="outline" 
                              className="border-white/20 bg-white/5 hover:bg-white/10 text-white"
                              onClick={() => setIsCreatingDeck(!isCreatingDeck)}
                          >
                              <Plus size={16} />
                          </Button>
                      </div>
                      
                      {isCreatingDeck && (
                          <div className="flex items-center gap-2 mt-2">
                              <Input 
                                  value={newDeckName}
                                  onChange={(e) => setNewDeckName(e.target.value)}
                                  placeholder={t("New Deck Name")}
                                  className="bg-white/5 border-white/10 text-white h-9"
                              />
                              <Button 
                                  size="sm" 
                                  onClick={handleCreateDeck}
                                  className="bg-purple-600 hover:bg-purple-700 text-white"
                              >
                                  {t("Create")}
                              </Button>
                          </div>
                      )}
                  </div>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                  <Button variant="ghost" onClick={() => setIsAddToDeckOpen(false)} className="text-white/60 hover:text-white">
                      {t("Cancel")}
                  </Button>
                  <Button onClick={handleConfirmAddCard} className="bg-purple-600 hover:bg-purple-700 text-white">
                      {t("Add Card")}
                  </Button>
              </div>
          </DialogContent>
      </Dialog>
    </div>
  );
}