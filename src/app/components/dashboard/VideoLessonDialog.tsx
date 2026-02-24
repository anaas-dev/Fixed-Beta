import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from "../ui/dialog";
import { Button } from "../ui/button";
import { LoaderCircle, Play, Pause, Volume2, Maximize, EllipsisVertical, TriangleAlert } from "lucide-react";
import { projectId, publicAnonKey } from "@/utils/supabase/info";
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from "sonner";
import { useLanguage } from "../../context/LanguageContext";
import { useTimeTracking } from "../../context/TimeTrackingContext";
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';

interface VideoLessonDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  topic?: string;
  subject?: string;
}

export function VideoLessonDialog({ 
  isOpen, 
  onOpenChange, 
  topic = "Topic", 
  subject = "General" 
}: VideoLessonDialogProps) {
  const { t } = useLanguage();
  const { startTracking, stopTracking } = useTimeTracking();
  const [status, setStatus] = useState<'idle' | 'generating' | 'ready' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pollIntervalRef = useRef<number | null>(null);

  const generateVideo = async () => {
    setStatus('generating');
    setProgress(0);
    setErrorMsg(null);
    setVideoUrl(null);

    try {
      // 1. Start Generation
      const res = await fetch(`${supabaseFunctionsUrl}/opennote/create-video`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ topic, subject, logo_url: logoImage })
      });

      const data = await res.json();
      console.log(`[Video Lesson] API Response (status ${res.status}):`, data);

      if (!res.ok || !data.success) {
        // Log detailed error information
        console.error(`[Video Lesson] API Error Details:`, {
          status: res.status,
          statusText: res.statusText,
          response: data,
          error: data.error,
          details: data.details
        });
        
        // Use the error message from the API or the details field
        const errorMessage = data.error || data.details || "Failed to start video generation";
        throw new Error(errorMessage);
      }

      const videoId = data.video_id;
      
      // 2. Poll for Status
      pollIntervalRef.current = window.setInterval(async () => {
        try {
            const statusRes = await fetch(`${supabaseFunctionsUrl}/opennote/status/${videoId}`, {
                headers: {
                  'Authorization': `Bearer ${publicAnonKey}`
                }
            });
            const statusData = await statusRes.json();
            
            console.log("Video Status:", statusData);

            if (statusData.status === 'completed' && statusData.response?.s3_url) {
                setVideoUrl(statusData.response.s3_url);
                setStatus('ready');
                if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            } else if (statusData.status === 'failed') {
                setStatus('failed');
                setErrorMsg(statusData.message || "Video generation failed.");
                if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            } else {
                // Update progress if available (Opennote might provide it)
                if (typeof statusData.progress === 'number') {
                    setProgress(statusData.progress);
                } else {
                    // Fake progress increment if not provided
                    setProgress(p => Math.min(p + 5, 90));
                }
            }
        } catch (e) {
            console.error("Polling error:", e);
        }
      }, 5000); // Poll every 5s

    } catch (err: any) {
      console.error(err);
      setStatus('failed');
      
      // Extract user-friendly error message
      let userMessage = err.message || "An unexpected error occurred";
      
      // Check for network/connectivity issues
      if (userMessage.includes("Unable to connect") || 
          userMessage.includes("connection failed") ||
          userMessage.includes("temporarily unavailable")) {
          userMessage = "Cannot connect to video generation service. The Opennote API may be temporarily down. Please try again later.";
      } else if (userMessage.includes("API key is invalid")) {
          userMessage = "Video service is not configured correctly. Please contact support.";
      } else if (userMessage.includes("rate limit")) {
          userMessage = "Too many requests. Please wait a few minutes and try again.";
      }
      
      setErrorMsg(userMessage);
    }
  };

  // Clean up interval
  useEffect(() => {
    return () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        stopTracking();
    };
  }, []);

  // Track passive learning when video is ready and playing (simplified: just when dialog is open and status is ready)
  // Or better: when dialog opens? No, maybe only when playing video?
  // Let's track when status is 'ready' (viewing content).
  useEffect(() => {
      if (isOpen && status === 'ready') {
          startTracking('PASSIVE');
      } else {
          stopTracking();
      }
  }, [isOpen, status]);

  // Auto-start if opened with no video? Maybe not, let user click.
  // But the prompt image says "Generate an AI-narrated video lesson for...".
  // Let's provide a button to start.

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[900px] bg-[#1e1b4b] border-white/10 text-white p-0 overflow-hidden shadow-2xl">
        <DialogDescription className="sr-only">
          AI-generated video lesson for your course content
        </DialogDescription>
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-[#161342]">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-400">
                    <Play size={20} fill="currentColor" />
                </div>
                <div>
                    <DialogTitle className="text-xl font-bold text-white">AI Video Lesson</DialogTitle>
            </div>
            <div className="flex items-center gap-2">
                 {status === 'ready' && (
                     <Button variant="outline" className="border-white/10 text-white hover:bg-white/5" onClick={generateVideo}>
                        Create Another
                     </Button>
                 )}
                 <DialogClose className="rounded-full p-2 hover:bg-white/10 transition-colors">
                    <LoaderCircle className="w-5 h-5 opacity-0" /> {/* Spacer */}
                 </DialogClose>
            </div>
        </div>

        {/* Main Content Area */}
        <div className="p-8 min-h-[400px] flex flex-col items-center justify-center bg-[#0f0c29] relative">
            
            {status === 'idle' && (
                <div className="text-center space-y-6">
                    <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
                        <Play size={40} className="text-white/40 ml-2" />
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold mb-2">Ready to create?</h3>
                    </div>
                    <Button 
                        size="lg" 
                        onClick={generateVideo}
                        className="bg-gradient-to-r from-red-500 to-pink-600 hover:opacity-90 text-white font-bold px-8 py-6 text-lg rounded-full shadow-lg shadow-red-500/20"
                    >
                        Generate Video Lesson
                    </Button>
                </div>
            )}

            {status === 'generating' && (
                <div className="text-center space-y-6 w-full max-w-md">
                    <div className="relative w-24 h-24 mx-auto">
                        <LoaderCircle size={96} className="text-purple-500 animate-spin absolute inset-0 opacity-50" />
                        <div className="absolute inset-0 flex items-center justify-center font-bold text-white/80">
                            {progress}%
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl font-bold mb-2">Generating Video...</h3>
                        <p className="text-white/50 text-sm animate-pulse">
                            Writing script • Searching visuals • Synthesizing voice
                        </p>
                    </div>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {status === 'failed' && (
                <div className="text-center space-y-4">
                    <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                        <TriangleAlert size={40} className="text-red-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white">Generation Failed</h3>
                    <p className="text-white/50 max-w-md mx-auto bg-red-500/10 p-4 rounded-xl border border-red-500/20 text-sm font-mono">
                        {errorMsg}
                    </p>
                    <Button variant="secondary" onClick={generateVideo}>Try Again</Button>
                </div>
            )}

            {status === 'ready' && videoUrl && (
                <div className="w-full h-full absolute inset-0 bg-black flex items-center justify-center">
                    <video 
                        src={videoUrl} 
                        controls 
                        autoPlay 
                        className="w-full h-full object-contain"
                        poster="https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=1000&auto=format&fit=crop"
                        onError={(e) => {
                            console.error("Video load error:", e);
                        }}
                    >
                        Your browser does not support the video tag.
                    </video>
                </div>
            )}
        </div>

        {/* Footer */}
        {status === 'ready' && (
            <div className="p-6 bg-[#161342] border-t border-white/5 flex items-center justify-between">
                <div className="text-xs text-white/40">
                    Generated by AI
                </div>
                <div className="flex gap-2">
                    <Button variant="secondary" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-0">
                        <Play size={14} className="mr-2" /> Practice
                    </Button>
                    <Button variant="secondary" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-0">
                        Summary
                    </Button>
                    <Button variant="secondary" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-0">
                        Read Chapter
                    </Button>
                </div>
            </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
