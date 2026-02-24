import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter } from "@/app/components/ui/dialog";
import { useState, useEffect } from "react";
import { X, Save, Edit2, Target, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../utils/supabaseClient";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

interface MyWhyDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MyWhyDialog({ isOpen, onOpenChange }: MyWhyDialogProps) {
  const [whyText, setWhyText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadMyWhy();
    }
  }, [isOpen]);

  const loadMyWhy = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.myWhy) {
        setWhyText(user.user_metadata.myWhy);
      }
    } catch (e) {
      console.error("Failed to load My Why", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!whyText.trim()) return;
    
    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({
        data: {
          myWhy: whyText
        }
      });
      
      if (error) throw error;
      
      setIsEditing(false);
      toast.success("Your 'Why' saved!", {
        description: "Keep this motivation in mind."
      });
      // Dispatch event for other components to update if needed
      window.dispatchEvent(new Event('myWhyUpdated'));
    } catch (e) {
      toast.error("Failed to save");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 sm:max-w-lg text-white">
        <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Target className="text-orange-400" size={20} />
              My Why
            </DialogTitle>
            <DialogDescription className="text-white/60 text-sm">
              Remind yourself why you started this journey.
            </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {loading ? (
             <div className="text-center py-8 text-white/50">Loading...</div>
          ) : isEditing || !whyText ? (
            <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-3">
               <div className="flex items-center gap-2 text-cyan-300 text-sm font-medium">
                  <Lightbulb size={16} />
                  <span>What drives you?</span>
               </div>
               <Textarea
                  value={whyText}
                  onChange={(e) => setWhyText(e.target.value)}
                  placeholder="I want to become a doctor to help people..."
                  className="w-full min-h-[160px] bg-transparent resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500/50 rounded-lg p-3 text-white/90 placeholder:text-white/20 text-lg leading-relaxed border-white/10"
               />
            </div>
          ) : (
             <div className="bg-gradient-to-br from-orange-500/10 to-purple-600/10 p-6 rounded-xl border border-white/10 flex flex-col items-center justify-center text-center min-h-[200px] relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 via-pink-500 to-purple-500 opacity-50" />
                <Target className="text-white/10 absolute -bottom-4 -right-4 w-32 h-32" />
                
                <h3 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-200 to-white mb-4 relative z-10 leading-tight">
                    "{whyText}"
                </h3>
                
                <p className="text-white/40 text-xs uppercase tracking-widest font-medium">Your Purpose</p>
             </div>
          )}

          <DialogFooter className="flex-row justify-between sm:justify-between">
             {!isEditing && whyText ? (
                <Button 
                    onClick={() => setIsEditing(true)}
                    variant="ghost"
                    className="text-white/60 hover:text-white hover:bg-white/10"
                >
                    <Edit2 size={16} className="mr-2" />
                    Edit
                </Button>
             ) : (
                <Button 
                    variant="ghost" 
                    onClick={() => {
                        if (whyText) setIsEditing(false); // Cancel edit
                        else onOpenChange(false); // Close if no text
                    }}
                    className="text-white/60 hover:text-white hover:bg-white/10"
                >
                    Cancel
                </Button>
             )}

            {(isEditing || !whyText) && (
                 <Button
                    onClick={handleSave}
                    disabled={!whyText.trim() || loading}
                    className="bg-gradient-to-r from-orange-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 text-white border-0"
                 >
                    <Save size={16} className="mr-2" />
                    Save Motivation
                 </Button>
            )}
             {!isEditing && whyText && (
                 <Button onClick={() => onOpenChange(false)} className="bg-white/10 hover:bg-white/20 text-white">
                     Close
                 </Button>
             )}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
