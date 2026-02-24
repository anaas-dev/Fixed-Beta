import { useState, useRef, useEffect } from 'react';
import { X, Send, Layers, Image as ImageIcon, LoaderCircle, Maximize2, Minimize2, Mic, Plus, Check, Phone, ExternalLink } from 'lucide-react';
// import { motion, AnimatePresence } from 'motion/react';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as growthLogo } from '@/assets/images';
import { useFlashcards } from '../../context/FlashcardContext';
import { useSidebar } from '../../context/SidebarContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "../ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../ui/select";
import { toast } from 'sonner';
// import ReactMarkdown from 'react-markdown';
// import remarkGfm from 'remark-gfm';

// import { Mermaid } from "../ui/Mermaid";

export interface Message {
  id: number;
  text: string;
  sender: 'bot' | 'user';
  time: string;
  image?: string;
  suggestedImages?: string[];
  references?: Array<{ pageNumber: number }>;
  actions?: Array<{ label: string, type: 'link' | 'call' | 'navigate' | 'reply', value: string }>;
}

interface SupportModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  messages?: Message[];
  onMessagesChange?: (messages: Message[]) => void;
  startMessage?: string | null;
  startImage?: string | null;
  initialBotMessage?: string | null;
  suggestedPrompts?: string[];
  onMessageHandled?: () => void;
  sourceId?: string;
  subjectContext?: string;
  documentUrl?: string;
}

export function SupportModal({ isOpen, onOpenChange, messages: externalMessages, onMessagesChange, startMessage, startImage, initialBotMessage, suggestedPrompts, onMessageHandled, sourceId, subjectContext, documentUrl, onNavigate }: SupportModalProps & { onNavigate?: (page: string) => void }) {
  const { decks, addCardToDeck, addDeck } = useFlashcards();
  const { isCollapsed } = useSidebar();
  const { language, t } = useLanguage();
  
  // Track window width for responsive animations
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);
  useEffect(() => {
      const handleResize = () => setWindowWidth(window.innerWidth);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [internalMessages, setInternalMessages] = useState<Message[]>([]);
  
  // Use external messages if provided, otherwise internal
  const messages = externalMessages || internalMessages;
  
  const setMessages = (action: React.SetStateAction<Message[]>) => {
      if (onMessagesChange && externalMessages) {
          // Calculate new state based on action
          const newValue = typeof action === 'function' ? action(externalMessages) : action;
          onMessagesChange(newValue);
      } else {
          setInternalMessages(action);
      }
  };

  const [inputValue, setInputValue] = useState("");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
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

  const [userProfile, setUserProfile] = useState<{ fieldOfStudy?: string }>({});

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

  // Initialize greeting
  useEffect(() => {
    if (messages.length === 0) {
        const actions = suggestedPrompts?.map(prompt => ({
            label: prompt,
            type: 'reply' as const,
            value: prompt
        }));

        setMessages([
            {
                id: 1,
                text: initialBotMessage || t("Hello! I'm your Growth Student AI assistant. How can I help you today?"),
                sender: 'bot',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                actions: actions
            }
        ]);
    } else if (initialBotMessage && messages[0].text !== initialBotMessage) {
        // If there's an explicit initial message required (like Mental Check-in) and it's different, reset/prepend
        const actions = suggestedPrompts?.map(prompt => ({
            label: prompt,
            type: 'reply' as const,
            value: prompt
        }));
        
        // Resetting messages for specific context entry
        setMessages([
            {
                id: Date.now(),
                text: initialBotMessage,
                sender: 'bot',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                actions: actions
            }
        ]);
    }
  }, [t, messages.length, initialBotMessage, suggestedPrompts]);

  // Handle startMessage
  useEffect(() => {
    if (isOpen && (startMessage || startImage)) {
        // Add user message
        const userMsg: Message = {
            id: Date.now(),
            text: startMessage || t("I have a question about this image."),
            sender: 'user',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            image: startImage || undefined
        };
        setMessages(prev => [...prev, userMsg]);
        
        // Trigger bot response via API
        sendMessageToApi(startMessage || t("Explain this image"), messages);
        
        if (onMessageHandled) {
            onMessageHandled();
        }
    }
  }, [isOpen, startMessage, startImage, t]);

  const sendMessageToApi = async (userText: string, currentHistory: Message[]) => {
      setIsLoading(true);
      try {
          // Prepare history for API
          const historyForApi = currentHistory.map(m => ({
              sender: m.sender,
              text: m.text
          }));
          
          // Add the new user message
          // Append language instruction
          let instruction = language !== 'English' ? ` (Please respond in ${language})` : '';
          
          if (userProfile.fieldOfStudy) {
              instruction += ` (Context: I am studying ${userProfile.fieldOfStudy}. Please tailor your response to this field of study.)`;
          }

          historyForApi.push({ sender: 'user', text: userText + instruction });

          const response = await fetch(`${supabaseFunctionsUrl}/chatpdf/chat`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${publicAnonKey}`
              },
              body: JSON.stringify({
                  messages: historyForApi,
                  sourceId: sourceId || undefined
              })
          });
          
          if (!response.ok) {
              const errorText = await response.text();
              console.error("API Error:", response.status, errorText);
              throw new Error(`Failed to get response: ${response.status} ${errorText}`);
          }
          
          const data = await response.json();
          console.log('Chat response data:', data);
          
          // Process suggested images if available
          let suggestedImages: string[] | undefined;
          if (data.imageQuery && data.imageQuery !== 'null') {
              try {
                  const imageSearchRes = await fetch(`${supabaseFunctionsUrl}/search-images`, {
                      method: 'POST',
                      headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${publicAnonKey}`
                      },
                      body: JSON.stringify({
                          query: data.imageQuery
                      })
                  });

                  if (imageSearchRes.ok) {
                      const imageData = await imageSearchRes.json();
                      if (imageData.images && imageData.images.length > 0) {
                          // Take up to 3 images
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
            text: data.content,
            sender: 'bot',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            suggestedImages,
            references: data.references,
            actions: data.actions
          };
          setMessages(prev => [...prev, botResponse]);
          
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
  }, [messages, isOpen, isLoading]);

  const startRecording = async () => {
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            toast.error(t("Microphone is not supported in this browser."));
            return;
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
            await processAudio(audioBlob);
            
            // Stop all tracks
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
    } catch (err: any) {
        console.warn("Error accessing microphone:", err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
             toast.error(t("Microphone permission denied. Please check your browser permissions."));
        } else if (err.name === 'NotFoundError') {
             toast.error(t("No microphone found. Please connect a device."));
        } else if (err.name === 'NotReadableError') {
             toast.error(t("Microphone is busy or not readable. Check if another app is using it."));
        } else {
             toast.error(t("Could not access microphone. Please check permissions."));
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

  const processAudio = async (audioBlob: Blob) => {
      try {
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');
          
          const transcribeRes = await fetch(`${supabaseFunctionsUrl}/openai/transcribe`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`,
              },
              body: formData
          });

          if (!transcribeRes.ok) {
              const err = await transcribeRes.text();
              if (err.includes("insufficient_quota")) {
                  throw new Error("QUOTA_EXCEEDED");
              }
              throw new Error("Failed to transcribe audio");
          }

          const { text } = await transcribeRes.json();
          if (text) {
              setInputValue(prev => prev + (prev ? " " : "") + text);
          } else {
              toast.error(t("No speech detected."));
          }

      } catch (error: any) {
          console.error(error);
          if (error.message === "QUOTA_EXCEEDED") {
               toast.error(t("Voice input unavailable (Quota Exceeded). Please type your message."));
          } else {
               toast.error(t("Error processing audio"));
          }
      } finally {
          setIsProcessingAudio(false);
      }
  };

  const handleSendMessage = (text?: string) => {
    const textToSend = text || inputValue;
    if (!textToSend.trim() && !attachedImage) return;

    const newUserMessage: Message = {
      id: Date.now(),
      text: textToSend,
      sender: 'user',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      image: attachedImage || undefined
    };

    setMessages(prev => [...prev, newUserMessage]);
    setInputValue("");
    setAttachedImage(null);

    // Intercept "oral preparation" intent
    if (textToSend.toLowerCase().includes('oral') && (textToSend.toLowerCase().includes('prep') || textToSend.toLowerCase().includes('practice'))) {
         setIsLoading(true);
         setTimeout(() => {
             const botResponse: Message = {
                id: Date.now() + 1,
                text: t("Preparing for an oral presentation can sometimes feel challenging, but with some planning and practice, you can feel more confident. Here are a few steps to help you prepare:\n\n1. Know your material inside out.\n2. Practice speaking clearly and at a good pace.\n3. Anticipate questions.\n\nWould you like to start a practice session?"),
                sender: 'bot',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                actions: [{ label: t("Start Oral Practice"), type: 'navigate', value: 'OralPreparation' }]
             };
             setMessages(prev => [...prev, botResponse]);
             setIsLoading(false);
         }, 1000);
         return;
    }

    // Call API
    sendMessageToApi(textToSend, messages);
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
      
      // Find the most recent preceding user message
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
      
      // Determine default deck selection
      let defaultDeckId = "";
      
      if (subjectContext) {
        // Try exact match first
        let subjectDeck = decks.find(d => d.title === subjectContext);
        
        // If not found, try case-insensitive match
        if (!subjectDeck) {
             subjectDeck = decks.find(d => d.title.toLowerCase() === subjectContext.toLowerCase());
        }

        // If still not found, try partial match (e.g. "Cardiology" matches "Cardio")
        if (!subjectDeck) {
             subjectDeck = decks.find(d => d.title.toLowerCase().includes(subjectContext.toLowerCase()) || subjectContext.toLowerCase().includes(d.title.toLowerCase()));
        }

        if (subjectDeck) {
            defaultDeckId = subjectDeck.id;
        }
      }
      
      if (!defaultDeckId && decks.length > 0) {
          defaultDeckId = decks[0].id;
      }
      
      if (defaultDeckId) {
          setSelectedDeckId(defaultDeckId);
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

  return (
    <>
      {isOpen && (
        <div
          style={{ 
            width: isExpanded 
                ? (isCollapsed ? 'calc(100vw - 112px)' : 'calc(100vw - 288px)') 
                : (windowWidth < 768 ? 350 : 380),
            height: isExpanded ? 'calc(100vh - 32px)' : 500,
            right: isExpanded ? 16 : 32,
            bottom: isExpanded ? 16 : 96,
            borderRadius: 16
          }}
          className={`fixed bg-[#1e1b4b] border border-white/10 shadow-2xl shadow-purple-900/40 flex flex-col overflow-hidden z-[60] ${
             !isExpanded ? 'w-[350px] md:w-[380px]' : ''
          }`}
        >
          {/* Header */}
          <div className="bg-[#1e1b4b] p-4 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
                 <img src={growthLogo} alt="Growth AI" className="w-full h-full object-cover" />
              </div>
              <div>
                <h3 className="text-white font-bold text-base">Growth Student</h3>
                <p className="text-white/60 text-xs">{t("Always here to help")}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
                <button 
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-white/40 hover:text-white transition-colors p-1"
                  title={isExpanded ? t("Minimize") : t("Maximize")}
                >
                  {isExpanded ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
                </button>
                <button 
                  onClick={() => onOpenChange(false)}
                  className="text-white/40 hover:text-white transition-colors p-1"
                >
                  <X size={20} />
                </button>
            </div>
          </div>

          {/* Chat Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#17153b]/50">
            {messages.map((msg, index) => (
              <div 
                key={msg.id} 
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className={`flex items-end gap-2 max-w-[85%] ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div 
                      className={`p-3 rounded-2xl text-sm leading-relaxed ${
                        msg.sender === 'user' 
                          ? 'bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] text-white rounded-tr-none' 
                          : 'bg-[#2e2b5b] text-white rounded-tl-none border border-white/5'
                      }`}
                    >
                      {msg.suggestedImages && msg.suggestedImages.length > 0 && (
                          <div className="mb-3 pb-3 border-b border-white/10">
                              <div className="overflow-x-auto pb-2 flex gap-2 -mx-1 px-1 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
                                  {msg.suggestedImages.map((img, i) => (
                                      <div key={i} className="shrink-0 w-48 h-32 rounded-lg overflow-hidden border border-white/10 bg-black/20 group relative">
                                          <img src={img} alt="Visual Aid" className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700" />
                                          <a href={img} target="_blank" rel="noopener noreferrer" className="absolute inset-0 z-10" />
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}

                      {/* ReactMarkdown removed temporarily to fix undefined export error in Figma */}
                      <div className="whitespace-pre-wrap">
                          {documentUrl ? msg.text.split(/(\[P\d+\])/g).map((part, i) => {
                              const match = part.match(/^\[P(\d+)\]$/);
                              if (match) {
                                  return (
                                      <a 
                                          key={i} 
                                          href={`${documentUrl}#page=${match[1]}`} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-purple-300 hover:text-purple-200 hover:underline font-bold mx-0.5 cursor-pointer inline-block"
                                      >
                                          {part}
                                      </a>
                                  );
                              }
                              return part;
                          }) : msg.text}
                      </div>

                      {/* Display references list if available */}
                      {msg.references && msg.references.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-white/10 flex flex-wrap gap-2">
                              <span className="text-[10px] text-white/50 uppercase tracking-wider font-bold my-auto">Sources:</span>
                              {msg.references.map((ref, idx) => (
                                   <a 
                                      key={idx}
                                      href={documentUrl ? `${documentUrl}#page=${ref.pageNumber}` : '#'}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs bg-white/10 px-2 py-1 rounded text-purple-300 hover:bg-white/20 hover:text-purple-200 transition-colors"
                                   >
                                      Page {ref.pageNumber}
                                   </a>
                              ))}
                          </div>
                      )}
                      
                      {/* Action Buttons (Emergency Contacts / Links) */}
                      {msg.actions && msg.actions.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-white/10 flex flex-wrap gap-2">
                              {msg.actions.map((action, idx) => {
                                  if (action.type === 'navigate') {
                                      return (
                                          <button
                                              key={idx}
                                              onClick={() => {
                                                  if (onNavigate) {
                                                      onNavigate(action.value);
                                                  } else {
                                                      toast.error("Navigation not available");
                                                  }
                                              }}
                                              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all shadow-lg bg-purple-500/20 text-purple-100 hover:bg-purple-500/40 border border-purple-500/50"
                                          >
                                              <ExternalLink size={14} />
                                              {action.label}
                                          </button>
                                      );
                                  }
                                  if (action.type === 'reply') {
                                      return (
                                          <button
                                              key={idx}
                                              onClick={() => handleSendMessage(action.value)}
                                              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all shadow-lg bg-purple-500/20 text-purple-100 hover:bg-purple-500/40 border border-purple-500/50 text-left"
                                          >
                                              {action.label}
                                          </button>
                                      );
                                  }
                                  return (
                                    <a 
                                      key={idx}
                                      href={action.type === 'call' ? `tel:${action.value}` : action.value}
                                      target={action.type === 'link' ? "_blank" : undefined}
                                      rel="noopener noreferrer"
                                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all shadow-lg ${
                                          action.type === 'call' 
                                            ? (action.label.toLowerCase().includes('emergency') || action.label.includes('112') || action.label.includes('911') || action.label.includes('999')
                                                ? 'bg-red-500/20 text-red-100 hover:bg-red-500/40 border border-red-500/50'
                                                : 'bg-purple-500/20 text-purple-100 hover:bg-purple-500/40 border border-purple-500/50')
                                            : 'bg-blue-500/20 text-blue-100 hover:bg-blue-500/40 border border-blue-500/50'
                                      }`}
                                    >
                                      {action.type === 'call' ? <Phone size={14} /> : <ExternalLink size={14} />}
                                      {action.label}
                                    </a>
                                  );
                              })}
                          </div>
                      )}

                      {msg.image && (
                          <div className="mt-2 rounded-lg overflow-hidden">
                              <img src={msg.image} alt="Attached" className="max-w-full h-auto max-h-48 object-contain" />
                          </div>
                      )}
                    </div>
                    
                    {msg.sender === 'bot' && (
                        <button 
                            onClick={() => handleAddToFlashcard(msg.text, index, msg.image)}
                            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors shrink-0"
                            title={t("Add to Flashcards")}
                        >
                            <Layers size={14} />
                        </button>
                    )}
                </div>
                <span className="text-[10px] text-white/30 mt-1 px-1">
                  {msg.time}
                </span>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex flex-col items-start">
                  <div className="flex items-end gap-2 max-w-[85%] justify-start">
                      <div className="p-3 rounded-2xl bg-[#2e2b5b] text-white rounded-tl-none border border-white/5 flex items-center gap-2">
                          <LoaderCircle size={16} className="animate-spin text-purple-400" />
                          <span className="text-white/60 text-xs">{t("Thinking...")}</span>
                      </div>
                  </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="p-4 bg-[#1e1b4b] border-t border-white/5 space-y-2">
            {attachedImage && (
                <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-white/10 group">
                    <img src={attachedImage} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                        onClick={() => setAttachedImage(null)}
                        className="absolute top-1 right-1 p-0.5 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}
            <div className="relative flex items-center gap-2">
              <input 
                type="file" 
                accept="image/*" 
                id="chat-image-upload" 
                className="hidden" 
                onChange={handleImageUpload}
              />
              <button 
                onClick={() => document.getElementById('chat-image-upload')?.click()}
                className="p-2 rounded-lg bg-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                title={t("Attach Image")}
              >
                  <ImageIcon size={20} />
              </button>
              <button 
                onClick={toggleRecording}
                className={`p-2 rounded-lg transition-all ${
                    isRecording 
                        ? 'bg-red-500/20 text-red-400 animate-pulse' 
                        : isProcessingAudio 
                            ? 'bg-purple-500/20 text-purple-400' 
                            : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'
                }`}
                title={isRecording ? t("Stop Recording") : t("Voice Input")}
                disabled={isProcessingAudio}
              >
                  {isProcessingAudio ? <LoaderCircle size={20} className="animate-spin" /> : <Mic size={20} />}
              </button>
              <div className="relative flex-1">
                <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t("Type your message...")}
                    className="w-full bg-[#17153b] text-white text-sm rounded-xl py-3 pl-4 pr-12 border border-white/10 focus:outline-none focus:border-purple-500/50 placeholder:text-white/30"
                />
                <button 
                    onClick={() => handleSendMessage()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] text-white shadow-lg hover:scale-105 transition-transform"
                >
                    <Send size={16} className="ml-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    {/* Add to Deck Dialog */}
    <Dialog open={isAddToDeckOpen} onOpenChange={setIsAddToDeckOpen}>
        <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
            <DialogHeader>
                <DialogTitle>{t("Add to Flashcards")}</DialogTitle>
                <DialogDescription className="text-sm text-white/60">
                    {t("Create a new flashcard from this conversation.")}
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
                    <div className="flex items-center gap-2">
                        <input 
                            type="file" 
                            accept="image/*"
                            id="flashcard-front-upload"
                            className="hidden"
                            onChange={(e) => handleFlashcardImageUpload(e, 'front')}
                        />
                        <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full border-dashed border-white/20 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                            onClick={() => document.getElementById('flashcard-front-upload')?.click()}
                        >
                            <ImageIcon size={14} className="mr-2" /> 
                            {cardFrontImage ? t("Change Image") : t("Add Image")}
                        </Button>
                    </div>
                    {cardFrontImage && (
                        <div className="relative w-full h-32 bg-black/20 rounded-lg overflow-hidden mt-2 group">
                            <img src={cardFrontImage} alt="Front Preview" className="w-full h-full object-contain" />
                            <button 
                                onClick={() => setCardFrontImage(null)}
                                className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-white/60">{t("Back (Answer)")}</label>
                    <Textarea 
                        value={cardBack}
                        onChange={(e) => setCardBack(e.target.value)}
                        className="bg-white/5 border-white/10 text-white resize-none"
                    />
                    <div className="flex items-center gap-2">
                        <input 
                            type="file" 
                            accept="image/*"
                            id="flashcard-back-upload"
                            className="hidden"
                            onChange={(e) => handleFlashcardImageUpload(e, 'back')}
                        />
                        <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full border-dashed border-white/20 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                            onClick={() => document.getElementById('flashcard-back-upload')?.click()}
                        >
                            <ImageIcon size={14} className="mr-2" /> 
                            {cardBackImage ? t("Change Image") : t("Add Image")}
                        </Button>
                    </div>
                    {cardBackImage && (
                        <div className="relative w-full h-32 bg-black/20 rounded-lg overflow-hidden mt-2 group">
                            <img src={cardBackImage} alt="Back Preview" className="w-full h-full object-contain" />
                            <button 
                                onClick={() => setCardBackImage(null)}
                                className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}
                </div>
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-white/60">{t("Select Deck")}</label>
                        {!isCreatingDeck && (
                            <button 
                                onClick={() => setIsCreatingDeck(true)}
                                className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors"
                            >
                                <Plus size={12} /> {t("New Deck")}
                            </button>
                        )}
                    </div>

                    {isCreatingDeck ? (
                        <div className="flex items-center gap-2">
                             <Input 
                                value={newDeckName} 
                                onChange={(e) => setNewDeckName(e.target.value)} 
                                placeholder={t("New deck name...")}
                                className="bg-white/5 border-white/10 text-white flex-1"
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleCreateDeck()}
                            />
                            <Button size="icon" onClick={handleCreateDeck} className="shrink-0 bg-purple-600 hover:bg-purple-700 w-9 h-9">
                                <Check size={16} />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setIsCreatingDeck(false)} className="shrink-0 text-white/40 hover:text-white w-9 h-9">
                                <X size={16} />
                            </Button>
                        </div>
                    ) : (
                        <>
                            <Select value={selectedDeckId} onValueChange={setSelectedDeckId}>
                                <SelectTrigger className="bg-white/5 border-white/10 text-white w-full">
                                    <SelectValue placeholder={t("Select a deck")} />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    {decks.map(deck => (
                                        <SelectItem key={deck.id} value={deck.id}>{deck.title}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {decks.length === 0 && (
                                <p className="text-xs text-red-400">{t("Please create a deck first.")}</p>
                            )}
                        </>
                    )}
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddToDeckOpen(false)} className="bg-transparent border-white/10 text-white hover:bg-white/5">{t("Cancel")}</Button>
                <Button onClick={handleConfirmAddCard} disabled={!selectedDeckId || (!cardFront && !cardFrontImage) || (!cardBack && !cardBackImage)} className="bg-purple-600 hover:bg-purple-700 text-white">{t("Add Card")}</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    </>
  );
}