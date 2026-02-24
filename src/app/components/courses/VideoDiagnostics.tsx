import { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/button';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

interface DiagnosticsData {
    timestamp: string;
    api_keys: {
        opennote: boolean;
        chatpdf: boolean;
        openai: boolean;
    };
    services: {
        opennote_api: string;
        chatpdf_api: string;
        openai_api: string;
    };
}

export function VideoDiagnostics() {
    const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchDiagnostics = async () => {
        setLoading(true);
        setError(null);
        
        try {
            const res = await fetch(`${supabaseFunctionsUrl}/opennote/diagnostics`, {
                headers: {
                    'Authorization': `Bearer ${publicAnonKey}`
                }
            });
            
            if (!res.ok) {
                throw new Error(`Failed to fetch diagnostics: ${res.statusText}`);
            }
            
            const data = await res.json();
            setDiagnostics(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDiagnostics();
    }, []);

    const getStatusIcon = (status: string) => {
        if (status === 'reachable') return <CheckCircle className="text-green-500" size={20} />;
        if (status === 'no_api_key') return <AlertCircle className="text-yellow-500" size={20} />;
        return <XCircle className="text-red-500" size={20} />;
    };

    const getStatusText = (status: string) => {
        if (status === 'reachable') return 'Connected';
        if (status === 'no_api_key') return 'API Key Missing';
        if (status === 'timeout') return 'Connection Timeout';
        if (status === 'unreachable') return 'Unreachable';
        if (status.startsWith('error_')) return `Error ${status.replace('error_', '')}`;
        return status;
    };

    return (
        <div className="bg-[#1e1b4b]/50 border border-white/10 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">Service Diagnostics</h3>
                <Button
                    onClick={fetchDiagnostics}
                    disabled={loading}
                    size="sm"
                    variant="outline"
                    className="border-white/10 hover:bg-white/5"
                >
                    <RefreshCw className={loading ? 'animate-spin' : ''} size={16} />
                </Button>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                    <p className="text-red-400 text-sm">{error}</p>
                </div>
            )}

            {diagnostics && (
                <div className="space-y-3">
                    <div className="text-xs text-white/40">
                        Last checked: {new Date(diagnostics.timestamp).toLocaleString()}
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between py-2 px-3 bg-white/5 rounded-lg">
                            <span className="text-sm text-white/70">Opennote API</span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs">{getStatusText(diagnostics.services.opennote_api)}</span>
                                {getStatusIcon(diagnostics.services.opennote_api)}
                            </div>
                        </div>

                        <div className="flex items-center justify-between py-2 px-3 bg-white/5 rounded-lg">
                            <span className="text-sm text-white/70">ChatPDF API</span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs">{getStatusText(diagnostics.services.chatpdf_api)}</span>
                                {getStatusIcon(diagnostics.services.chatpdf_api)}
                            </div>
                        </div>

                        <div className="flex items-center justify-between py-2 px-3 bg-white/5 rounded-lg">
                            <span className="text-sm text-white/70">OpenAI API</span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs">{getStatusText(diagnostics.services.openai_api)}</span>
                                {getStatusIcon(diagnostics.services.openai_api)}
                            </div>
                        </div>
                    </div>

                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mt-4">
                        <p className="text-blue-400 text-xs leading-relaxed">
                            <strong>ℹ️ Video Generation Requirements:</strong><br />
                            • Opennote API must be reachable<br />
                            • At least one of ChatPDF or OpenAI must be configured<br />
                            • Valid source document or topic is required
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
