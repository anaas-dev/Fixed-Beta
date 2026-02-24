import * as Dialog from '@radix-ui/react-dialog';
import { X, Settings, Database, Wand2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/button';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { auth } from '../../utils/auth';
import { toast } from 'sonner';

interface AiAssistantConfigDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AiAssistantConfigDialog({ isOpen, onClose }: AiAssistantConfigDialogProps) {
    const [companyId, setCompanyId] = useState('');
    const [campaignId, setCampaignId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAutoConfiguring, setIsAutoConfiguring] = useState(false);

    const handleAutoConfig = async () => {
        setIsAutoConfiguring(true);
        try {
            const token = (await auth.getToken()) || publicAnonKey;
            const res = await fetch(`${supabaseFunctionsUrl}/deepsy/auto-config`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Auto-configuration failed");
            }

            setCompanyId(data.companyId);
            setCampaignId(data.campaignId);
            toast.success(`Found: ${data.companyName} / ${data.campaignName}`);
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || "Failed to auto-configure");
        } finally {
            setIsAutoConfiguring(false);
        }
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const token = (await auth.getToken()) || publicAnonKey;
            const res = await fetch(`${supabaseFunctionsUrl}/deepsy/config`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    companyId,
                    campaignId
                })
            });

            if (!res.ok) throw new Error("Configuration failed");

            toast.success("Configuration saved successfully");
            onClose();
        } catch (err) {
            console.error(err);
            toast.error("Failed to save configuration");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
                <Dialog.Content className="fixed left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%] w-full max-w-md bg-[#1e1b4b] border border-white/10 rounded-2xl p-6 z-50 shadow-2xl">
                    <Dialog.Title className="sr-only">Assessment Configuration</Dialog.Title>
                    <Dialog.Description className="sr-only">
                        Configure Assessment API integration settings including Company ID and Campaign ID.
                    </Dialog.Description>
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <Settings className="text-purple-400" size={24} />
                            <h2 className="text-xl font-bold text-white">Assessment Configuration</h2>
                        </div>
                        <button onClick={onClose} className="text-white/40 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="space-y-6">
                        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                            <h3 className="text-white font-medium mb-2 flex items-center gap-2">
                                <Wand2 size={16} className="text-purple-400" />
                                Auto-Discovery
                            </h3>
                            <p className="text-white/60 text-xs mb-3">
                                Automatically retrieve your Company and Campaign IDs using your configured API Key.
                            </p>
                            <Button 
                                onClick={handleAutoConfig}
                                disabled={isAutoConfiguring}
                                variant="outline"
                                className="w-full border-purple-500/30 hover:bg-purple-500/20 text-purple-300"
                            >
                                {isAutoConfiguring ? (
                                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Detecting...</>
                                ) : (
                                    "Auto-Detect IDs"
                                )}
                            </Button>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <div className="h-px bg-white/10 flex-1"></div>
                                <span className="text-xs text-white/40 uppercase">Or Enter Manually</span>
                                <div className="h-px bg-white/10 flex-1"></div>
                            </div>

                            <div>
                                <label className="text-sm text-white/60 mb-2 block">Company ID (UUID)</label>
                                <input 
                                    value={companyId}
                                    onChange={(e) => setCompanyId(e.target.value)}
                                    placeholder="e.g. 550e8400-e29b-..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-purple-500/50"
                                />
                            </div>

                            <div>
                                <label className="text-sm text-white/60 mb-2 block">Campaign ID (UUID)</label>
                                <input 
                                    value={campaignId}
                                    onChange={(e) => setCampaignId(e.target.value)}
                                    placeholder="e.g. 550e8400-e29b-..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-purple-500/50"
                                />
                            </div>

                            <Button 
                                onClick={handleSubmit} 
                                disabled={isSubmitting || !companyId || !campaignId}
                                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-3 rounded-xl"
                            >
                                {isSubmitting ? 'Saving...' : 'Save Configuration'}
                            </Button>
                        </div>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}