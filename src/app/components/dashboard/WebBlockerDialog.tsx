import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Plus, X, Shield, ShieldAlert, Globe, Lock } from 'lucide-react';
import { toast } from 'sonner';

interface WebBlockerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  blockedSites: string[];
  onUpdateBlockedSites: (sites: string[]) => void;
  isStrictMode: boolean;
  onToggleStrictMode: (enabled: boolean) => void;
}

export function WebBlockerDialog({ 
  isOpen, 
  onClose, 
  blockedSites, 
  onUpdateBlockedSites,
  isStrictMode,
  onToggleStrictMode 
}: WebBlockerDialogProps) {
  const [newSite, setNewSite] = useState('');

  const handleAddSite = () => {
    if (!newSite.trim()) return;
    
    // Simple validation/formatting
    let site = newSite.trim().toLowerCase();
    if (site.startsWith('http://')) site = site.slice(7);
    if (site.startsWith('https://')) site = site.slice(8);
    if (site.startsWith('www.')) site = site.slice(4);
    
    if (blockedSites.includes(site)) {
        toast.error("Site already in block list");
        return;
    }

    onUpdateBlockedSites([...blockedSites, site]);
    setNewSite('');
    toast.success(`Added ${site} to block list`);
  };

  const handleRemoveSite = (siteToRemove: string) => {
    onUpdateBlockedSites(blockedSites.filter(site => site !== siteToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
        handleAddSite();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md bg-[#1e1b4b] border-white/10 text-white p-0 overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-white/10 bg-[#2e1065]/30">
          <div className="flex items-center gap-3">
             <div className="p-2 rounded-lg bg-red-500/20 text-red-400">
                <Shield size={20} />
             </div>
             <div>
                <DialogTitle className="text-xl font-bold">Web Blocker</DialogTitle>
                <p className="text-xs text-white/40">Manage distractions & strict mode</p>
             </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
            {/* Strict Mode Toggle */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-white/5 border border-white/5">
                <div className={`mt-1 p-2 rounded-full ${isStrictMode ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white/40'}`}>
                    <Lock size={20} />
                </div>
                <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold">Strict Focus Mode</h3>
                        <div 
                            onClick={() => onToggleStrictMode(!isStrictMode)}
                            className={`w-10 h-6 rounded-full p-1 cursor-pointer transition-colors ${isStrictMode ? 'bg-green-500' : 'bg-white/10'}`}
                        >
                            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${isStrictMode ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">
                        When enabled, the timer will <strong>pause automatically</strong> if you leave this tab or switch applications.
                    </p>
                </div>
            </div>

            {/* Block List Input */}
            <div className="space-y-3">
                <label className="text-xs font-bold text-white/40 uppercase tracking-wider flex items-center gap-2">
                    <Globe size={12} /> Blocked Websites
                </label>
                <div className="flex gap-2">
                    <Input 
                        value={newSite}
                        onChange={(e) => setNewSite(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="e.g. facebook.com"
                        className="bg-black/20 border-white/10 text-white placeholder:text-white/20"
                    />
                    <Button onClick={handleAddSite} className="bg-white/10 hover:bg-white/20 text-white">
                        <Plus size={18} />
                    </Button>
                </div>
                <p className="text-[10px] text-white/30 italic">
                    * This helps build discipline by reminding you of your blocked sites when strict mode triggers.
                </p>
            </div>

            {/* Block List */}
            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                {blockedSites.length === 0 ? (
                    <div className="text-center py-8 text-white/20 text-sm border-2 border-dashed border-white/5 rounded-xl">
                        No sites blocked yet.
                    </div>
                ) : (
                    blockedSites.map((site) => (
                        <div key={site} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 group hover:border-red-500/30 transition-colors">
                            <span className="flex items-center gap-3 font-mono text-sm">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                {site}
                            </span>
                            <button 
                                onClick={() => handleRemoveSite(site)}
                                className="text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>

        <div className="p-4 bg-black/20 border-t border-white/5 flex justify-end">
            <Button variant="ghost" onClick={onClose} className="hover:bg-white/5 text-white/60 hover:text-white">
                Done
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
