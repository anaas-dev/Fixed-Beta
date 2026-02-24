import * as Dialog from '@radix-ui/react-dialog';
import { X, Smile, Frown, Meh, Zap, Brain, Activity, Battery } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { toast } from 'sonner';

interface CheckInDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function CheckInDialog({ isOpen, onOpenChange, onSaved }: CheckInDialogProps) {
  const [mood, setMood] = useState<string>('Calm');
  const [focus, setFocus] = useState([50]);
  const [stress, setStress] = useState([50]);
  const [confidence, setConfidence] = useState([50]);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
        const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/wellbeing/checkin`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                mood,
                focus: focus[0],
                stress: stress[0],
                confidence: confidence[0],
                note
            })
        });

        if (!res.ok) throw new Error("Failed to save check-in");
        
        toast.success("Wellbeing check-in saved");
        onSaved();
        onOpenChange(false);
    } catch (e) {
        console.error(e);
        toast.error("Failed to save check-in");
    } finally {
        setIsSubmitting(false);
    }
  };

  const moods = [
      { name: 'Calm', icon: Smile, color: 'text-teal-400', bg: 'bg-teal-400/20' },
      { name: 'Focused', icon: Zap, color: 'text-blue-400', bg: 'bg-blue-400/20' },
      { name: 'Stressed', icon: Activity, color: 'text-red-400', bg: 'bg-red-400/20' },
      { name: 'Tired', icon: Battery, color: 'text-yellow-400', bg: 'bg-yellow-400/20' },
  ];

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%] w-full max-w-md bg-[#1e1b4b] border border-white/10 rounded-2xl shadow-2xl z-50 p-6 focus:outline-none">
          
          <div className="flex items-center justify-between mb-6">
            <Dialog.Title className="text-xl font-bold text-white">Daily Check-in</Dialog.Title>
            <button onClick={() => onOpenChange(false)} className="text-white/40 hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>

          <div className="space-y-6">
              {/* Mood Selection */}
              <div>
                  <label className="text-sm text-white/60 mb-3 block">How are you feeling?</label>
                  <div className="grid grid-cols-4 gap-2">
                      {moods.map((m) => (
                          <button
                            key={m.name}
                            onClick={() => setMood(m.name)}
                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                                mood === m.name 
                                    ? `${m.bg} border-${m.color.split('-')[1]}-400 ring-1 ring-${m.color.split('-')[1]}-400` 
                                    : 'bg-white/5 border-white/5 hover:bg-white/10'
                            }`}
                          >
                              <m.icon className={mood === m.name ? m.color : 'text-white/40'} size={24} />
                              <span className={`text-xs font-medium ${mood === m.name ? 'text-white' : 'text-white/40'}`}>{m.name}</span>
                          </button>
                      ))}
                  </div>
              </div>

              {/* Sliders */}
              <div className="space-y-4">
                  <div>
                      <div className="flex justify-between text-sm mb-2">
                          <span className="text-white/60">Focus Level</span>
                          <span className="text-blue-400 font-bold">{focus[0]}%</span>
                      </div>
                      <Slider value={focus} onValueChange={setFocus} max={100} step={1} className="[&>.relative>.absolute]:bg-blue-400" />
                  </div>

                  <div>
                      <div className="flex justify-between text-sm mb-2">
                          <span className="text-white/60">Stress Level</span>
                          <span className="text-pink-400 font-bold">{stress[0]}%</span>
                      </div>
                      <Slider value={stress} onValueChange={setStress} max={100} step={1} className="[&>.relative>.absolute]:bg-pink-400" />
                  </div>

                  <div>
                      <div className="flex justify-between text-sm mb-2">
                          <span className="text-white/60">Confidence</span>
                          <span className="text-purple-400 font-bold">{confidence[0]}%</span>
                      </div>
                      <Slider value={confidence} onValueChange={setConfidence} max={100} step={1} className="[&>.relative>.absolute]:bg-purple-400" />
                  </div>
              </div>

              {/* Note */}
              <div>
                  <label className="text-sm text-white/60 mb-2 block">Notes (Optional)</label>
                  <textarea 
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="What's on your mind?"
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-purple-500/50 min-h-[80px]"
                  />
              </div>

              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-bold py-6 rounded-xl"
              >
                  {isSubmitting ? 'Saving...' : 'Save Check-in'}
              </Button>
          </div>

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}