import React, { useState } from 'react';
import { MessageSquare, Copy, Send } from 'lucide-react';
import { toast } from 'sonner';

interface TextSelectionMenuProps {
  position: { x: number; y: number } | null;
  selectedText: string;
  onClose: () => void;
  onComment?: (text: string) => void;
  onHighlight?: (color: string) => void;
  onAiQuery?: (query: string) => void;
}

export function TextSelectionMenu({ position, selectedText, onClose, onComment, onHighlight, onAiQuery }: TextSelectionMenuProps) {
  const [message, setMessage] = useState("");

  if (!position) return null;

  const handleAction = (action: string) => {
    if (action === 'Comment') {
        if (onComment) onComment(message);
        onClose();
        return;
    }
    
    if (onAiQuery && (action === 'Explain' || action === 'Summarize')) {
        const query = action === 'Explain' 
            ? `Explain this text: "${selectedText}"`
            : `Summarize this text: "${selectedText}"`;
        onAiQuery(query);
        onClose();
        return;
    }

    toast.info(`${action}: ${selectedText.substring(0, 20)}...`);
    onClose();
  };
  
  const handleSendMessage = () => {
      if (message.trim() && onAiQuery) {
          onAiQuery(`Context: "${selectedText}"\n\nQuestion: ${message}`);
          onClose();
      } else if (message.trim() && onComment) {
          onComment(message);
          onClose();
      }
  };

  const handleColor = (color: string) => {
    if (onHighlight) {
        onHighlight(color);
    } else {
        toast.success(`Highlighted ${color}`);
    }
    onClose();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedText);
    toast.success("Text copied to clipboard");
    onClose();
  };

  return (
    <div 
        className="fixed z-50 flex flex-col bg-[#1e1b4b]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 animate-in fade-in zoom-in-95 duration-200 text-selection-menu"
        style={{ 
            left: position.x, 
            top: position.y,
            transform: 'translate(-50%, -100%) translateY(-16px)' // Center horizontally, position above selection with some margin
        }}
    >
        {/* Top Row: Text Actions & Utils */}
        <div className="flex items-center justify-between p-2 gap-2">
            <div className="flex items-center gap-1">
                <button 
                    onClick={() => handleAction('Explain')}
                    className="px-3 py-1.5 text-xs font-medium text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                    Explain
                </button>
                <div className="w-px h-4 bg-white/10"></div>
                <button 
                    onClick={() => handleAction('Summarize')}
                    className="px-3 py-1.5 text-xs font-medium text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                    Summarize
                </button>
            </div>

            <div className="flex items-center gap-1 pl-2 border-l border-white/10">
                <button 
                    onClick={() => handleAction('Comment')}
                    className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    title="Comment"
                >
                    <MessageSquare size={16} />
                </button>
                <button 
                    onClick={handleCopy}
                    className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    title="Copy"
                >
                    <Copy size={16} />
                </button>
            </div>
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-white/10"></div>

        {/* Message Area */}
        <div className="px-2 py-2">
             <div className="relative w-full">
                 <textarea 
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="w-full bg-[#0f0e24]/60 rounded-xl border border-white/10 text-white text-xs p-3 pr-12 focus:outline-none focus:border-purple-500/50 resize-none placeholder:text-white/30 min-h-[48px] flex items-center leading-relaxed"
                    rows={1}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                 />
                 <button
                    onClick={handleSendMessage}
                    className="absolute top-1/2 -translate-y-1/2 right-1.5 p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center text-white hover:opacity-90 transition-opacity shadow-lg"
                 >
                     <Send size={14} className="ml-0.5" />
                 </button>
             </div>
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-white/10"></div>

        {/* Bottom Row: Highlight Colors - Matching the requested design */}
        <div className="flex items-center justify-center p-3 gap-3 bg-[#0f0e24]/30 rounded-b-2xl">
            {[
                { color: 'bg-red-500', name: 'red' },
                { color: 'bg-orange-500', name: 'orange' },
                { color: 'bg-yellow-400', name: 'yellow' },
                { color: 'bg-green-500', name: 'green' },
                { color: 'bg-blue-500', name: 'blue' },
                { color: 'bg-purple-500', name: 'purple' },
                { color: 'bg-pink-500', name: 'pink' },
            ].map((item) => (
                <button
                    key={item.name}
                    onClick={() => handleColor(item.name)}
                    className={`w-6 h-6 rounded-full ${item.color} hover:scale-125 transition-transform cursor-pointer ring-2 ring-transparent hover:ring-white/20 shadow-lg`}
                    title={`Highlight ${item.name}`}
                />
            ))}
        </div>
        
        {/* Triangle Arrow pointing down */}
        <div className="absolute left-1/2 bottom-0 w-3 h-3 bg-[#1e1b4b] border-b border-r border-white/10 -mb-1.5 -translate-x-1/2 rotate-45 transform z-0 shadow-lg"></div>
    </div>
  );
}