import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Video, LoaderCircle, Play, Pause, CircleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { useLanguage } from '../../context/LanguageContext';
import { useProcessing } from '../../context/ProcessingContext';
import { getVideoThumbnail } from './videoUtils';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as brandingLogo } from '@/assets/images';

interface VideoGenerationDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
  sourceId?: string;
  chapterContext?: string;
  topic?: string;
  chapters?: any[];
}

export function VideoGenerationDialog({ isOpen, onOpenChange, courseTitle, sourceId, chapterContext, topic, chapters }: VideoGenerationDialogProps) {
  const { t, language } = useLanguage();
  const { startProcess, updateProcess, stopProcess } = useProcessing();
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const intervalRef = useRef<number | null>(null);

  // Use the provided topic or fallback to courseTitle, but prefer topic for display and generation
  const displayTopic = topic || courseTitle;
  const videoPoster = thumbnailUrl || getVideoThumbnail(displayTopic);

  // Reset state ONLY when sourceId changes (new course/context)
  useEffect(() => {
      setVideoUrl(null);
      setThumbnailUrl(null);
      setError(null);
      setIsGenerating(false);
      
      // Cleanup on unmount or sourceId change
      return () => {
          if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
              console.log("[Video] Cleaned up polling interval");
          }
      };
  }, [sourceId]);
  
  // Additional cleanup when dialog closes
  useEffect(() => {
      if (!isOpen && intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          console.log("[Video] Dialog closed, stopped polling");
      }
  }, [isOpen]);

  const handleGenerateVideo = async () => {
    setIsGenerating(true);
    setError(null);
    
    // Set a maximum polling time (5 minutes)
    const MAX_POLLING_TIME = 5 * 60 * 1000;
    const pollStartTime = Date.now();
    
    try {
        // Validation
        if (!displayTopic || displayTopic.trim() === '') {
            throw new Error("Topic cannot be empty. Please provide a valid topic for video generation.");
        }
        
        // 1. Create Video Job
        console.log(`[Video] Requesting generation for topic: "${displayTopic}", sourceId: ${sourceId || 'none'}`);
        console.log(`[Video] Request URL: ${supabaseFunctionsUrl}/opennote/generate-video-v2`);
        
        let res;
        let data;
        
        try {
            res = await fetch(`${supabaseFunctionsUrl}/opennote/generate-video-v2`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${publicAnonKey}`,
                    'Content-Type': 'application/json' 
                },
                body: JSON.stringify({ 
                    topic: displayTopic,
                    sourceId: sourceId
                })
            });

            data = await res.json();
            console.log(`[Video] API Response (status ${res.status}):`, data);
        } catch (fetchError: any) {
            console.error(`[Video] Network/Fetch error:`, fetchError);
            throw new Error(`Network error while connecting to video service: ${fetchError.message}`);
        }

        if (!res.ok || !data.success) {
            // Log detailed error information
            console.error(`[Video] API Error Details:`, {
                status: res.status,
                statusText: res.statusText,
                response: data,
                error: data.error,
                details: data.details
            });
            
            // Use the error message from the API or the details field
            const errorMessage = data.error || data.details || `HTTP ${res.status}: ${res.statusText}`;
            throw new Error(errorMessage);
        }

        if (!data.video_id) {
            console.error(`[Video] No video_id in response:`, data);
            throw new Error("Video generation started but no video ID was returned");
        }

        const videoId = data.video_id;
        console.log(`[Video] Generation started. Video ID: ${videoId}`);
        
        // 2. Poll for Completion with timeout protection
        intervalRef.current = window.setInterval(async () => {
            try {
                // Check if we've exceeded maximum polling time
                if (Date.now() - pollStartTime > MAX_POLLING_TIME) {
                    if (intervalRef.current) clearInterval(intervalRef.current);
                    setError("Video generation is taking longer than expected. Please check back later.");
                    setIsGenerating(false);
                    console.error("[Video] Polling timeout exceeded");
                    return;
                }
                
                const statusRes = await fetch(`${supabaseFunctionsUrl}/opennote/status/${videoId}`, {
                    headers: { 'Authorization': `Bearer ${publicAnonKey}` }
                });
                
                if (!statusRes.ok) {
                    console.error(`[Video] Status check failed: ${statusRes.status}`);
                    return;
                }
                
                const statusData = await statusRes.json();
                console.log(`[Video] Status: ${statusData.status}`);
                
                if (statusData.status === 'completed' && statusData.response?.s3_url) {
                    setVideoUrl(statusData.response.s3_url);
                    if (statusData.thumbnail_url) setThumbnailUrl(statusData.thumbnail_url);
                    setIsGenerating(false);
                    if (intervalRef.current) clearInterval(intervalRef.current);
                    toast.success("Video generated successfully!");
                    console.log(`[Video] Generation completed successfully`);
                } else if (statusData.status === 'failed') {
                    const errorMsg = statusData.message || "Video generation failed";
                    setError(errorMsg);
                    setIsGenerating(false);
                    if (intervalRef.current) clearInterval(intervalRef.current);
                    console.error(`[Video] Generation failed: ${errorMsg}`);
                }
            } catch (pollErr) {
                console.error("[Video] Polling error:", pollErr);
            }
        }, 5000);

    } catch (err: any) {
        console.error("[Video] Generation error:", err);
        
        // Extract user-friendly error message
        let userMessage = err.message || "An unexpected error occurred";
        
        // Check for network/connectivity issues
        if (userMessage.includes("Unable to connect") || 
            userMessage.includes("connection failed") ||
            userMessage.includes("temporarily unavailable")) {
            userMessage = "⚠️ Cannot connect to video generation service. The Opennote API may be temporarily down. Please try again in a few minutes.";
        } else if (userMessage.includes("API key is invalid")) {
            userMessage = "⚠️ Video service API key is not configured correctly. Please contact support.";
        } else if (userMessage.includes("rate limit")) {
            userMessage = "⚠️ Too many video generation requests. Please wait a few minutes and try again.";
        }
        
        setError(userMessage);
        setIsGenerating(false);
        if (intervalRef.current) clearInterval(intervalRef.current);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] bg-[#1e1b4b] border-white/10 text-white p-0 overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-white/5">
            <DialogHeader>
                <DialogTitle className="text-xl font-bold flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                        <Video className="text-red-400" size={18} />
                    </div>
                    AI Video Lesson
                </DialogTitle>
                <DialogDescription className="text-white/60">
                    Generate an AI-narrated video lesson for "{displayTopic}".
                </DialogDescription>
            </DialogHeader>
        </div>

        <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
            {!videoUrl && !isGenerating && !error && (
                <div className="text-center space-y-6 max-w-md">
                    <div className="w-24 h-24 rounded-full bg-red-500/10 flex items-center justify-center mx-auto border border-red-500/20">
                        <Video size={48} className="text-red-400" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-xl font-bold">Ready to Create</h3>
                        <p className="text-white/50 text-sm">
                            Use AI to transform your course materials into an engaging video lesson with narration.
                        </p>
                    </div>
                    <Button 
                        onClick={handleGenerateVideo}
                        className="bg-red-600 hover:bg-red-700 text-white px-8 py-6 rounded-xl text-lg font-bold shadow-lg shadow-red-900/20 transition-all hover:scale-105"
                    >
                        Generate Video
                    </Button>
                </div>
            )}

            {isGenerating && (
                <div className="text-center space-y-6">
                    <div className="relative w-24 h-24 mx-auto">
                        <div className="absolute inset-0 border-4 border-white/10 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                        <Video size={32} className="absolute inset-0 m-auto text-white/50" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-xl font-bold animate-pulse">Generating Video...</h3>
                        <p className="text-white/50 text-sm">This may take a minute. You can close this window.</p>
                    </div>
                </div>
            )}

            {error && (
                <div className="text-center space-y-6 max-w-md">
                    <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
                        <CircleAlert size={40} className="text-red-500" />
                    </div>
                    <div className="space-y-3">
                        <h3 className="text-lg font-bold text-red-400">Generation Failed</h3>
                        <p className="text-white/70 text-sm leading-relaxed">{error}</p>
                        {error.includes("connect") || error.includes("unavailable") || error.includes("timeout") ? (
                            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 mt-3">
                                <p className="text-yellow-400 text-xs">
                                    💡 The Opennote API may be experiencing downtime. Check the 
                                    <a 
                                        href={`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/opennote/diagnostics`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="underline ml-1 hover:text-yellow-300"
                                    >
                                        service diagnostics
                                    </a>
                                    {" "}or try again later.
                                </p>
                            </div>
                        ) : null}
                    </div>
                    <Button variant="outline" onClick={handleGenerateVideo} className="border-white/10 hover:bg-white/5">
                        Try Again
                    </Button>
                </div>
            )}

            {videoUrl && (
                <div className="w-full space-y-4 animate-in fade-in zoom-in duration-500">
                    <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl bg-black relative aspect-video group">
                        <video 
                            ref={videoRef}
                            src={videoUrl || ''} 
                            poster={videoPoster}
                            controls 
                            className="w-full h-full object-contain"
                            autoPlay
                            onError={(e) => {
                                console.error("Video load error:", e);
                                setError("Failed to load video. The URL may be invalid or the video is still processing.");
                            }}
                        />
                    </div>
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-white/50"></p>
                        <div className="flex gap-2">
                            {/* Actions from Image */}
                            {/* Buttons removed as per request */}
                        </div>
                    </div>
                </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}