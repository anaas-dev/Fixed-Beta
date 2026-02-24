import React, { useEffect, useState, useRef } from 'react';
import { LoaderCircle, CheckCircle, AlertCircle, Upload, Smartphone, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

export default function MobileScan() {
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'completed' | 'expired'>('loading');
    const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const sid = params.get('session_id');
        setSessionId(sid);

        if (sid) {
            checkSession(sid);
        } else {
            setStatus('invalid');
        }
    }, []);

    const checkSession = async (sid: string) => {
        try {
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/scan-sessions/${sid}/status`, {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            
            if (res.ok) {
                const data = await res.json();
                if (data.status === 'completed') {
                    setStatus('completed');
                } else {
                    setStatus('valid');
                }
            } else {
                if (res.status === 410) setStatus('expired');
                else setStatus('invalid');
            }
        } catch (e) {
            console.error(e);
            setStatus('invalid');
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files);
            setUploadedFiles(prev => [...prev, ...newFiles]);
        }
    };

    const removeFile = (index: number) => {
        setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSend = async () => {
        if (!sessionId || uploadedFiles.length === 0) return;
        
        setIsSubmitting(true);
        setIsUploading(true);
        
        try {
            // Upload files to S3
            const formData = new FormData();
            uploadedFiles.forEach(file => {
                formData.append('files', file);
            });

            const uploadRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/s3/upload-multiple`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${publicAnonKey}`
                },
                body: formData
            });

            if (!uploadRes.ok) {
                throw new Error('Upload failed');
            }

            const uploadData = await uploadRes.json();
            setIsUploading(false);

            // Complete the session with S3 group ID
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/scan-sessions/${sessionId}/complete`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${publicAnonKey}`
                },
                body: JSON.stringify({ s3_group_id: uploadData.groupId })
            });

            if (res.ok) {
                setStatus('completed');
            } else {
                alert("Failed to send. Please try again.");
            }
        } catch (e) {
            console.error(e);
            alert("Error uploading to Growth Student.");
        } finally {
            setIsSubmitting(false);
            setIsUploading(false);
        }
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    if (status === 'loading') {
        return (
            <div className="min-h-screen bg-[#0f0e24] flex items-center justify-center text-white">
                <LoaderCircle className="animate-spin" size={32} />
            </div>
        );
    }

    if (status === 'invalid' || status === 'expired') {
        return (
            <div className="min-h-screen bg-[#0f0e24] p-6 flex items-center justify-center">
                <Card className="w-full max-w-md bg-[#1e1b4b] border-white/10 text-white">
                    <CardHeader className="text-center">
                        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-2" />
                        <CardTitle className="text-red-400">Invalid or Expired Session</CardTitle>
                        <CardDescription className="text-white/60">
                            This scan session is no longer valid. Please start a new scan from the Growth Student web app.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    if (status === 'completed') {
        return (
            <div className="min-h-screen bg-[#0f0e24] p-6 flex items-center justify-center">
                <Card className="w-full max-w-md bg-[#1e1b4b] border-white/10 text-white">
                    <CardHeader className="text-center">
                        <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                        <CardTitle className="text-2xl">Document Received</CardTitle>
                        <CardDescription className="text-white/60 text-lg mt-2">
                            Your documents have been successfully sent to Growth Student. You can close this window.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0f0e24] text-white p-4 flex flex-col">
            <header className="py-4 text-center border-b border-white/5 mb-6">
                <h1 className="text-xl font-bold flex items-center justify-center gap-2">
                    <Smartphone size={24} className="text-purple-400" />
                    Growth Student
                </h1>
            </header>

            <main className="flex-1 flex flex-col items-center max-w-md mx-auto w-full gap-6">
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-bold">Scan Your Document</h2>
                    <p className="text-white/60 text-sm px-4">
                        Scan all pages of your document using your phone's camera. When you're done, upload them to Growth Student.
                    </p>
                </div>

                <div className="w-full bg-white/5 rounded-2xl border border-white/10 p-6 flex flex-col items-center justify-center min-h-[200px]">
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf,.heic"
                        capture="environment"
                        onChange={handleFileSelect}
                        className="hidden"
                    />
                    
                    {uploadedFiles.length === 0 ? (
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="flex flex-col items-center justify-center gap-3 p-8 rounded-xl hover:bg-white/5 transition-colors w-full"
                        >
                            <Upload size={48} className="text-purple-400" />
                            <div className="text-center">
                                <p className="font-medium">Tap to select files</p>
                                <p className="text-xs text-white/50 mt-1">or use your camera</p>
                            </div>
                        </button>
                    ) : (
                        <div className="w-full space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium">{uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''} selected</p>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="text-purple-400 hover:text-purple-300"
                                >
                                    Add More
                                </Button>
                            </div>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                                {uploadedFiles.map((file, index) => (
                                    <div key={index} className="flex items-center justify-between bg-white/5 rounded-lg p-3">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{file.name}</p>
                                            <p className="text-xs text-white/50">{formatFileSize(file.size)}</p>
                                        </div>
                                        <button
                                            onClick={() => removeFile(index)}
                                            className="ml-2 p-1 hover:bg-white/10 rounded transition-colors"
                                        >
                                            <X size={16} className="text-white/50" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    <div className="mt-4 text-xs text-white/40 text-center">
                        Supported: PDF, JPG, PNG, HEIC
                    </div>
                </div>

                <Button 
                    className="w-full h-14 text-lg font-bold bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-500/20 disabled:opacity-50"
                    onClick={handleSend}
                    disabled={uploadedFiles.length === 0 || isSubmitting}
                >
                    {isUploading ? (
                        <span className="flex items-center gap-2">
                            <LoaderCircle className="animate-spin" size={20} />
                            Uploading...
                        </span>
                    ) : isSubmitting ? (
                        <>Sending...</>
                    ) : (
                        <>Upload to Growth Student ({uploadedFiles.length})</>
                    )}
                </Button>
            </main>
        </div>
    );
}