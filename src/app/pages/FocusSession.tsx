import { useState, useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { Headphones, Mic, MicOff, Video, VideoOff, X, ThumbsUp, ThumbsDown, Meh, Wifi, Users, CheckCircle2, ShieldAlert, Lock, PictureInPicture2, Minimize2, Zap, MessageSquare, Flag } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { motion, AnimatePresence } from 'motion/react';
import { useFocusConnection, ConnectionState } from '../hooks/useFocusConnection';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { FocusChat } from '../components/focus/FocusChat';
import { ReportDialog } from '../components/focus/ReportDialog';
import { supabase } from '../utils/supabaseClient';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { toast } from 'sonner';

interface FocusSessionProps {
  onNavigate: (page: string) => void;
  isPageActive?: boolean;
  onSessionStart?: () => void;
  onSessionEnd?: () => void;
  isDialog?: boolean;
}

type SessionState = 'setup' | 'matching' | 'connecting' | 'active' | 'failure' | 'feedback';
type FocusMode = 'silent' | 'talk' | 'camera' | 'live';
type FailureReason = 'network' | 'permission';

export default function FocusSession({ onNavigate, isPageActive = true, onSessionStart, onSessionEnd, isDialog = false }: FocusSessionProps) {
  // Force dark theme styles always for Focus Session to ensure Deepblue background
  const isDarkTheme = true;
  const { preferences } = useUserPreferences();
  
  // Setup State
  const [state, setState] = useState<SessionState>('setup');
  const [mode, setMode] = useState<FocusMode>((preferences.autoLaunchFocusSessionMode as FocusMode) || 'silent');
  
  // Auto-configured settings
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(false);
  
  // Other settings
  const [screenShareEnabled, setScreenShareEnabled] = useState(false);
  const [miniPlayerEnabled, setMiniPlayerEnabled] = useState(true);
  const [failureReason, setFailureReason] = useState<FailureReason>('network');

  // Focus Together Features State
  const [myProfile, setMyProfile] = useState<{ username: string, avatarUrl: string } | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<{ username: string, avatarUrl: string } | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [userId, setUserId] = useState<string>('');
  
  // Helper to get local profile defaults
  const getLocalProfileDefaults = () => {
    let username = '';
    let avatarUrl = '';
    try {
        const savedProfile = localStorage.getItem('userProfile');
        if (savedProfile) {
             const parsed = JSON.parse(savedProfile);
             if (parsed.firstName) {
                 username = parsed.firstName;
                 // Add last initial if available to make it more unique
                 if (parsed.lastName) username += parsed.lastName[0];
             }
        }
        const savedImage = localStorage.getItem('profileImage');
        if (savedImage) avatarUrl = savedImage;
    } catch (e) { console.error(e); }
    return { username, avatarUrl };
  };
  
  // Sync Audio/Video defaults with Mode
  useEffect(() => {
    switch (mode) {
      case 'silent':
        setAudioEnabled(false);
        setVideoEnabled(false);
        break;
      case 'talk':
        setAudioEnabled(true);
        setVideoEnabled(false);
        break;
      case 'camera':
        setAudioEnabled(false);
        setVideoEnabled(true);
        break;
      case 'live':
        setAudioEnabled(true);
        setVideoEnabled(true);
        break;
    }
  }, [mode]);

  // Active Session State
  const [micOn, setMicOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  
  // Media State
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // Connection Hook
  const handleIncomingMessage = (msg: any) => {
      setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          text: msg.text,
          senderId: 'them',
          timestamp: msg.timestamp
      }]);
      
      // If chat is closed, maybe show a toast or indicator?
      if (!isChatOpen) {
          toast("New message from partner");
      }
  };

  const { connectionState, remoteStream, error, endConnection, peerId, sendMessage } = useFocusConnection(
    state === 'matching' || state === 'connecting' || state === 'active',
    mode,
    localStream,
    handleIncomingMessage
  );

  // Initialize & Check Ban Status
  useEffect(() => {
      const init = async () => {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
              setUserId(session.user.id);
              // Check Ban
              try {
                  const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/focus/status`, {
                      headers: { 'Authorization': `Bearer ${session.access_token}` }
                  });
                  const data = await res.json();
                  if (data.status === 'banned') {
                      toast.error(`You are restricted from Focus Together until ${new Date(data.bannedUntil).toLocaleTimeString()}`);
                      onNavigate('Home');
                      return;
                  }
                  
                  // Fetch My Profile
                  const profRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/focus/profile/${session.user.id}`);
                  if (profRes.ok) {
                      const prof = await profRes.json();
                      setMyProfile(prof);
                  } else {
                      // Use local defaults if server profile missing
                      const defaults = getLocalProfileDefaults();
                      setMyProfile({
                          username: defaults.username || "Student",
                          avatarUrl: defaults.avatarUrl || ""
                      });
                  }
              } catch (e) {
                  console.error("Init error", e);
              }
          }
      };
      init();
      
      // Periodic Ban Check
      const interval = setInterval(async () => {
          if (state !== 'active') return;
           const { data: { session } } = await supabase.auth.getSession();
           if (session) {
               try {
                  const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/focus/status`, {
                      headers: { 'Authorization': `Bearer ${session.access_token}` }
                  });
                  const data = await res.json();
                  if (data.status === 'banned') {
                      toast.error("Session terminated due to restriction.");
                      handleEndSession();
                  }
               } catch (e) {}
           }
      }, 60000); // Every minute
      
      return () => clearInterval(interval);
  }, [state]);

  // Fetch Partner Profile
  useEffect(() => {
      if (peerId) {
          fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/focus/profile/${peerId}`)
             .then(res => res.json())
             .then(data => {
                 if (!data.error) setPartnerProfile(data);
             })
             .catch(e => console.error("Failed to fetch partner profile", e));
      } else {
          setPartnerProfile(null);
          setMessages([]); // Clear chat on new connection
      }
  }, [peerId]);

  // Feedback State
  const [feedback, setFeedback] = useState<'yes' | 'neutral' | 'no' | null>(null);
  const [feedbackText, setFeedbackText] = useState('');

  // 1. Manage Media Stream
  useEffect(() => {
    if (state === 'matching') {
      let active = true;
      const getMedia = async () => {
        if (!audioEnabled && !videoEnabled) {
            if (active) {
                setLocalStream(null);
                setMicOn(false);
                setCameraOn(false);
            }
            return;
        }

        try {
          const constraints = {
            audio: audioEnabled,
            video: videoEnabled
          };
          
          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          if (active) {
            setLocalStream(stream);
            setMicOn(audioEnabled);
            setCameraOn(videoEnabled);
          } else {
            stream.getTracks().forEach(t => t.stop());
          }
        } catch (err: any) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
             console.log("Media permission denied by user (handled by UI)");
             setFailureReason('permission');
             setState('failure');
          } else {
             console.error("Failed to get media", err);
             setFailureReason('network');
             setState('failure');
          }
        }
      };
      
      if (!localStream) {
          getMedia();
      }
    }

    // Cleanup when session ends
    if (state === 'feedback' || state === 'setup') {
      if (localStream) {
        localStream.getTracks().forEach(t => t.stop());
        setLocalStream(null);
      }
    }
  }, [state, audioEnabled, videoEnabled]);

  // 2. Sync Connection State to UI State
  useEffect(() => {
    if (connectionState === 'connected') {
        setState('active');
        onSessionStart?.();
    }
    if (connectionState === 'connecting') setState('connecting');
    if (connectionState === 'failed') {
        setFailureReason('network');
        setState('failure');
    }
  }, [connectionState]);

  // 3. Attach Streams to Video Elements
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, cameraOn, state, isPageActive]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, state, isPageActive]);

  // 4. Toggle Tracks
  useEffect(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach(t => t.enabled = micOn);
      localStream.getVideoTracks().forEach(t => t.enabled = cameraOn);
    }
  }, [micOn, cameraOn, localStream]);

  // Timer Effect
  useEffect(() => {
    let interval: any;
    if (state === 'active') {
      interval = setInterval(() => {
        setTimer(t => {
          if (t === 60 * 60 - 1) setShowTimeoutWarning(true);
          return t + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [state]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleEndSession = () => {
    endConnection();
    onSessionEnd?.();
    setState('feedback');
    setIsChatOpen(false);
  };

  const handleSendMessage = (text: string) => {
      if (sendMessage) {
          sendMessage(text);
          setMessages(prev => [...prev, {
              id: crypto.randomUUID(),
              text,
              senderId: 'me',
              timestamp: Date.now()
          }]);
      }
  };

  // MINI PLAYER RENDER
  if (!isPageActive) {
      if (state === 'active' && miniPlayerEnabled) {
          // Render Mini Player
          return (
              <div className="fixed bottom-4 right-4 z-[100] w-80 bg-black rounded-2xl shadow-2xl overflow-hidden border border-white/10 group animate-in slide-in-from-bottom-10 fade-in duration-300 pointer-events-auto">
                  <div className="relative aspect-video bg-gray-900">
                      {videoEnabled || remoteStream ? (
                          <>
                              <video 
                                 ref={remoteVideoRef}
                                 autoPlay 
                                 playsInline 
                                 className="w-full h-full object-cover"
                                 onError={(e) => {
                                     // Suppress errors for video elements waiting for WebRTC streams
                                     e.preventDefault();
                                 }}
                              />
                              {cameraOn && (
                                  <div className="absolute bottom-2 right-2 w-20 aspect-video bg-gray-800 rounded-lg overflow-hidden border border-white/20 shadow-lg">
                                      <video 
                                         ref={localVideoRef}
                                         autoPlay 
                                         muted 
                                         playsInline 
                                         className="w-full h-full object-cover"
                                         onError={(e) => e.preventDefault()}
                                      />
                                  </div>
                              )}
                          </>
                      ) : (
                         <div className="flex items-center justify-center h-full flex-col gap-2">
                             {partnerProfile?.avatarUrl ? (
                                 <img src={partnerProfile.avatarUrl} className="w-10 h-10 rounded-full object-cover border-2 border-white/20" />
                             ) : (
                                 <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center">
                                     <User size={20} className="text-white" />
                                 </div>
                             )}
                             <span className="text-xs text-white/60 font-medium">{partnerProfile?.username || "Focusing..."}</span>
                             <video ref={remoteVideoRef} autoPlay playsInline className="hidden" onError={(e) => e.preventDefault()} />
                         </div>
                      )}

                      {/* Mini Controls Overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                          <button 
                             onClick={() => setMicOn(!micOn)}
                             className={`p-2 rounded-full ${micOn ? 'bg-white text-black' : 'bg-red-500 text-white'}`}
                             disabled={!audioEnabled}
                          >
                              {micOn ? <Mic size={16} /> : <MicOff size={16} />}
                          </button>
                          <button 
                             onClick={() => handleEndSession()}
                             className="p-2 rounded-full bg-red-600 text-white"
                          >
                              <X size={16} />
                          </button>
                          <button 
                             onClick={() => onNavigate('FocusSession')}
                             className="p-2 rounded-full bg-white/20 text-white hover:bg-white/40"
                          >
                             <PictureInPicture2 size={16} />
                          </button>
                      </div>
                  </div>
              </div>
          );
      }
      return null;
  }

  // FULL SCREEN RENDER
  const renderBackground = () => {
    if (isDialog) return null;
    return (
        <div className={`fixed inset-0 z-0 transition-colors duration-500 ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-slate-50'}`}>
        <div className={`absolute inset-0 opacity-20 ${isDarkTheme ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/40 via-[#1e1b4b] to-[#1e1b4b]' : 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-100 via-white to-white'}`}></div>
        </div>
    );
  };

  const { username: localUsername, avatarUrl: localAvatar } = getLocalProfileDefaults();

  return (
    <div className={`${isDialog ? 'h-auto' : 'min-h-screen'} font-sans ${isDarkTheme ? 'text-white' : 'text-slate-900'} relative`}>
      {renderBackground()}

      {/* Header / Top Bar */}
      <div className={`relative z-20 p-6 flex items-start justify-between ${state !== 'active' && !isDialog ? 'absolute top-0 left-0 right-0' : ''}`}>
         {state === 'active' ? (
             <div className="flex items-center gap-3">
                 <div className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-2 ${isDarkTheme ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-green-100 text-green-700 border border-green-200'}`}>
                     <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                     Connected
                 </div>
                 <span className="font-mono text-xl font-medium tracking-widest">{formatTime(timer)}</span>
             </div>
         ) : (
            <div className="flex flex-col items-start pointer-events-auto">
                <h1 className="text-xl font-bold flex items-center gap-2">
                    <Users className="w-6 h-6" />
                    Focus Together
                </h1>
                <p className={`text-sm ${isDarkTheme ? 'text-white/60' : 'text-slate-500'}`}>Find a partner for deep work.</p>
            </div>
         )}
         
         <div className="flex items-center gap-2 pointer-events-auto">
             <button 
                onClick={() => {
                    if (state === 'active' && miniPlayerEnabled) {
                        onNavigate('Home');
                    } else {
                        if (state === 'active') handleEndSession();
                        else onNavigate('Home');
                    }
                }}
                className={`p-1.5 rounded-full transition-colors ${isDarkTheme ? 'hover:bg-white/10 text-white/60 hover:text-white' : 'hover:bg-slate-200 text-slate-500 hover:text-slate-900'}`}
             >
                {state === 'active' && miniPlayerEnabled ? <Minimize2 size={16} /> : <X size={16} />}
             </button>
         </div>
      </div>

      {/* Main Content Area */}
      <div className={`relative z-10 max-w-md mx-auto px-6 py-4 flex flex-col ${isDialog ? 'h-auto py-6' : 'h-[calc(100vh-100px)]'} justify-center`}>
        
        <AnimatePresence mode="wait">
          
          {/* SCREEN 1: SETUP */}
          {state === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
               <div className="grid grid-cols-2 gap-3">
                   {[
                       { id: 'silent', label: 'Silent Focus', icon: Headphones, desc: 'Audio OFF • Video OFF' },
                       { id: 'talk', label: 'Talk & Study', icon: Mic, desc: 'Audio ON • Video OFF' },
                       { id: 'camera', label: 'Camera Focus', icon: Video, desc: 'Audio OFF • Video ON' },
                       { id: 'live', label: 'Live Study', icon: Zap, desc: 'Audio ON • Video ON' },
                   ].map((item) => {
                       const isSelected = mode === item.id;
                       return (
                           <button
                             key={item.id}
                             onClick={() => setMode(item.id as FocusMode)}
                             className={`relative flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 text-center space-y-2
                                ${isDarkTheme 
                                    ? isSelected
                                        ? 'border-purple-500 bg-[#1e1b4b] shadow-lg shadow-purple-900/20'
                                        : 'border-white/5 bg-[#1e1b4b]/40 text-white/60 hover:bg-[#1e1b4b]/60 hover:border-white/10'
                                    : isSelected
                                        ? 'border-purple-500 bg-purple-50 text-purple-900'
                                        : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200 hover:bg-slate-50'
                                }`}
                           >
                               <div className={`p-2 rounded-full ${isSelected ? 'bg-purple-500 text-white' : 'bg-white/10 text-current'}`}>
                                   <item.icon size={20} />
                               </div>
                               <div>
                                   <h3 className={`font-bold text-sm ${isSelected ? 'text-white' : 'text-current'}`}>{item.label}</h3>
                                   <p className="text-[10px] opacity-60 mt-0.5">{item.desc}</p>
                               </div>
                               
                               {isSelected && (
                                   <div className="absolute top-2 right-2 text-purple-500">
                                       <CheckCircle2 size={16} fill="currentColor" className="text-white" />
                                   </div>
                               )}
                           </button>
                       );
                   })}
               </div>

               <div className={`flex items-center justify-between p-4 rounded-xl border ${isDarkTheme ? 'bg-[#1e1b4b]/40 border-white/5' : 'bg-white border-slate-100'}`}>
                    <div className="flex items-center gap-3">
                        <PictureInPicture2 size={18} className={isDarkTheme ? 'text-white/60' : 'text-slate-400'} />
                        <span className="text-sm font-medium">Mini Player Mode</span>
                    </div>
                    <Switch checked={miniPlayerEnabled} onCheckedChange={setMiniPlayerEnabled} className="scale-75 origin-right" />
               </div>

               <Button 
                 onClick={() => {
                     if (!myProfile) {
                         const defaults = getLocalProfileDefaults();
                         setMyProfile({
                             username: defaults.username || "Student",
                             avatarUrl: defaults.avatarUrl || ""
                         });
                     }
                     setState('matching');
                 }}
                 className="w-full h-12 rounded-xl text-base font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 transition-all shadow-lg shadow-purple-500/20"
               >
                   Find a study partner
               </Button>
            </motion.div>
          )}

          {/* SCREEN 2: MATCHING */}
          {state === 'matching' && (
            <motion.div 
              key="matching"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="flex flex-col items-center text-center space-y-12"
            >
                <div className="relative w-48 h-48 flex items-center justify-center">
                    <motion.div 
                        className="absolute inset-0 rounded-full border-4 border-purple-500/20"
                        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                    />
                    <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center shadow-2xl shadow-purple-500/30">
                        {mode === 'silent' && <Headphones size={40} className="text-white" />}
                        {mode === 'talk' && <Mic size={40} className="text-white" />}
                        {mode === 'camera' && <Video size={40} className="text-white" />}
                        {mode === 'live' && <Zap size={40} className="text-white" />}
                    </div>
                </div>

                <div className="space-y-4">
                    <h2 className="text-2xl font-bold">Finding a partner...</h2>
                    <p className={`max-w-xs mx-auto ${isDarkTheme ? 'text-white/60' : 'text-slate-500'}`}>
                        Looking for a partner for <span className="font-bold text-purple-400 capitalize">{mode.replace('-', ' ')}</span>.
                    </p>
                </div>

                <div className={`px-4 py-2 rounded-full text-sm font-medium ${isDarkTheme ? 'bg-white/5 text-white/40' : 'bg-slate-100 text-slate-500'}`}>
                    Average wait: &lt; 30s
                </div>

                <Button variant="ghost" onClick={() => setState('setup')} className="text-white/40 hover:text-white">
                    Cancel
                </Button>
            </motion.div>
          )}

          {/* SCREEN 3: CONNECTING */}
          {state === 'connecting' && (
             <motion.div 
                key="connecting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center space-y-8"
             >
                 <Wifi size={48} className="text-purple-400 animate-pulse" />
                 <h2 className="text-2xl font-bold">Connecting...</h2>
             </motion.div>
          )}

          {/* SCREEN 4: FAILURE */}
           {state === 'failure' && (
             <motion.div 
                key="failure"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center text-center space-y-6 max-w-sm mx-auto"
             >
                 {failureReason === 'permission' ? (
                     <>
                        <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 mb-4">
                            <Lock size={40} />
                        </div>
                        <h2 className="text-2xl font-bold">Permission Required</h2>
                        <p className="text-white/60 leading-relaxed">
                            We need access to your {videoEnabled ? 'camera and ' : ''}microphone to start the session.
                            <br/>
                            Please check your browser settings.
                        </p>
                        <div className="flex flex-col gap-3 w-full pt-4">
                            <Button 
                                onClick={() => {
                                    setMode('silent');
                                    setState('matching');
                                }} 
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                            >
                                <Headphones size={16} className="mr-2" />
                                Switch to Silent Focus
                            </Button>
                            <div className="flex gap-3 w-full">
                                <Button variant="outline" onClick={() => onNavigate('Home')} className="flex-1">Back</Button>
                                <Button onClick={() => {
                                    setState('matching');
                                }} className="flex-1 bg-white text-purple-900 hover:bg-white/90">Retry</Button>
                            </div>
                        </div>
                     </>
                 ) : (
                     <>
                        <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 mb-4">
                            <ShieldAlert size={40} />
                        </div>
                        <h2 className="text-2xl font-bold">Connection Failed</h2>
                        <p className="text-white/60 leading-relaxed">
                            Could not connect to a partner. Please check your internet connection.
                        </p>
                        <div className="flex gap-4 w-full pt-4">
                            <Button variant="outline" onClick={() => onNavigate('Home')} className="flex-1">Close</Button>
                            <Button onClick={() => {
                                setState('matching');
                            }} className="flex-1 bg-white text-purple-900 hover:bg-white/90">Retry</Button>
                        </div>
                     </>
                 )}
             </motion.div>
          )}

          {/* SCREEN 5: ACTIVE SESSION */}
          {state === 'active' && (
             <motion.div 
                key="active"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col"
             >
                 <div className="flex-1 flex flex-col items-center justify-center relative">
                     {/* Partner View */}
                     {videoEnabled || remoteStream ? (
                         <div className="w-full max-w-lg aspect-video bg-black rounded-3xl overflow-hidden relative shadow-2xl border border-white/10 group">
                             <video 
                                ref={remoteVideoRef}
                                autoPlay 
                                playsInline 
                                className="w-full h-full object-cover opacity-100"
                                onError={(e) => e.preventDefault()}
                             />
                             <div className="absolute bottom-4 left-4 text-white font-medium bg-black/50 px-3 py-1 rounded-full backdrop-blur-md flex items-center gap-2">
                                 {partnerProfile?.avatarUrl ? (
                                     <img src={partnerProfile.avatarUrl} className="w-6 h-6 rounded-full object-cover" />
                                 ) : (
                                     <div className="w-6 h-6 rounded-full bg-green-500"></div>
                                 )}
                                 <span>{partnerProfile?.username || "Partner"} • {mode}</span>
                             </div>
                             
                             {/* Self View (PIP) */}
                             {cameraOn && (
                                 <div className="absolute bottom-4 right-4 w-32 aspect-video bg-gray-800 rounded-xl overflow-hidden border border-white/20 shadow-lg">
                                     <video 
                                        ref={localVideoRef}
                                        autoPlay 
                                        muted 
                                        playsInline 
                                        className="w-full h-full object-cover"
                                        onError={(e) => e.preventDefault()}
                                     />
                                 </div>
                             )}
                         </div>
                     ) : (
                         <div className="relative">
                             <div className="absolute inset-0 bg-purple-500/20 blur-[100px] rounded-full animate-pulse"></div>
                             <div className="w-64 h-64 rounded-full bg-gradient-to-b from-[#2e1065] to-[#1e1b4b] border border-white/10 flex items-center justify-center relative z-10 shadow-2xl">
                                 <div className="text-center space-y-4">
                                     <div className="w-20 h-20 bg-white/5 rounded-full mx-auto flex items-center justify-center relative overflow-hidden">
                                         {partnerProfile?.avatarUrl ? (
                                             <img src={partnerProfile.avatarUrl} className="w-full h-full object-cover" />
                                         ) : (
                                            <>
                                                {mode === 'silent' && <Headphones size={32} className="text-purple-300" />}
                                                {mode === 'talk' && <Mic size={32} className="text-purple-300" />}
                                                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-[#1e1b4b]"></div>
                                            </>
                                         )}
                                     </div>
                                     <div>
                                        <h3 className="text-xl font-bold text-white">{partnerProfile?.username || "Study Partner"}</h3>
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 text-white/60 text-xs mt-2">
                                            <span>{mode === 'silent' ? 'Deep Work' : 'Discussion'}</span>
                                        </div>
                                     </div>
                                 </div>
                             </div>
                         </div>
                     )}
                 </div>

                 {/* Session Controls */}
                 <div className="mt-8 flex items-center justify-center gap-4">
                      {audioEnabled && (
                          <button 
                            onClick={() => setMicOn(!micOn)}
                            className={`p-4 rounded-2xl transition-all duration-200 ${micOn ? 'bg-white text-black hover:bg-slate-200' : 'bg-white/10 text-white hover:bg-white/20'}`}
                          >
                             {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                          </button>
                      )}
                      
                      {videoEnabled && (
                          <button 
                            onClick={() => setCameraOn(!cameraOn)}
                            className={`p-4 rounded-2xl transition-all duration-200 ${cameraOn ? 'bg-white text-black hover:bg-slate-200' : 'bg-white/10 text-white hover:bg-white/20'}`}
                          >
                             {cameraOn ? <Video size={24} /> : <VideoOff size={24} />}
                          </button>
                      )}

                      <button 
                         onClick={() => setIsChatOpen(!isChatOpen)}
                         className={`p-4 rounded-2xl transition-all duration-200 relative ${isChatOpen ? 'bg-purple-600 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                      >
                         <MessageSquare size={24} />
                         {messages.some(m => m.timestamp > Date.now() - 3000) && (
                             <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                         )}
                      </button>

                      <button 
                         onClick={() => setIsReportOpen(true)}
                         className="p-4 rounded-2xl bg-white/10 text-white hover:bg-red-500/20 hover:text-red-400 transition-all duration-200"
                         title="Report User"
                      >
                         <Flag size={24} />
                      </button>

                      <button 
                        onClick={handleEndSession}
                        className="px-6 py-4 rounded-2xl bg-red-600 text-white font-bold hover:bg-red-700 transition-colors"
                      >
                         End Session
                      </button>
                 </div>
             </motion.div>
          )}

          {/* SCREEN 6: FEEDBACK */}
          {state === 'feedback' && (
              <motion.div
                  key="feedback"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center space-y-8 max-w-sm mx-auto text-center"
              >
                  <div className="space-y-2">
                      <h2 className="text-2xl font-bold">Session Ended</h2>
                      <p className={isDarkTheme ? "text-white/60" : "text-slate-500"}>How was your focus session?</p>
                  </div>

                  <div className="flex gap-4">
                      {[
                          { id: 'yes', icon: ThumbsUp, label: 'Productive' },
                          { id: 'neutral', icon: Meh, label: 'Okay' },
                          { id: 'no', icon: ThumbsDown, label: 'Distracted' }
                      ].map((item) => (
                          <button
                              key={item.id}
                              onClick={() => setFeedback(item.id as any)}
                              className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all w-24
                                  ${feedback === item.id 
                                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/20' 
                                      : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white'
                                  }`}
                          >
                              <item.icon size={24} />
                              <span className="text-xs">{item.label}</span>
                          </button>
                      ))}
                  </div>

                  <Button onClick={() => onNavigate('Home')} className="w-full">
                      Return Home
                  </Button>
              </motion.div>
          )}

        </AnimatePresence>
      </div>

      <FocusChat
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          messages={messages}
          onSendMessage={handleSendMessage}
          isFocusMode={mode === 'silent' || mode === 'camera'}
      />
      
      {peerId && (
          <ReportDialog 
             isOpen={isReportOpen} 
             onClose={() => setIsReportOpen(false)}
             targetUserId={peerId}
             onReportSubmitted={() => {
                 handleEndSession();
                 toast("Thanks for helping keep Focus Together safe.");
             }}
          />
      )}
    </div>
  );
}