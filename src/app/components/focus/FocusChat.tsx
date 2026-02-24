import React, { useState, useEffect, useRef } from 'react';
import { Send, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { ScrollArea } from '../ui/scroll-area';
import { useTheme } from '../../context/ThemeContext';

interface Message {
    id: string;
    text: string;
    senderId: string; // 'me' or 'them'
    timestamp: number;
}

interface FocusChatProps {
    isOpen: boolean;
    onClose: () => void;
    onSendMessage: (text: string) => void;
    messages: Message[];
    isFocusMode: boolean; // Rate limiting strictness
}

export function FocusChat({ isOpen, onClose, onSendMessage, messages, isFocusMode }: FocusChatProps) {
    const { isDarkTheme } = useTheme();
    const [inputText, setInputText] = useState('');
    const [lastMessageTime, setLastMessageTime] = useState(0);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const handleSend = () => {
        if (!inputText.trim()) return;
        
        // Rate Limit Check
        const now = Date.now();
        const limit = isFocusMode ? 10000 : 2000; // 10s cooldown in focus, 2s in break
        if (now - lastMessageTime < limit) {
             // Too fast
             // Could show toast
             return;
        }

        onSendMessage(inputText.trim());
        setInputText('');
        setLastMessageTime(now);
    };

    if (!isOpen) return null;

    return (
        <div className={`fixed inset-y-0 right-0 w-80 z-50 shadow-2xl flex flex-col transform transition-transform duration-300 ${isDarkTheme ? 'bg-[#1e1b4b] border-l border-white/10' : 'bg-white border-l border-slate-200'}`}>
            <div className={`p-4 border-b flex items-center justify-between ${isDarkTheme ? 'border-white/10' : 'border-slate-100'}`}>
                <h3 className="font-bold">Chat</h3>
                <Button variant="ghost" size="icon" onClick={onClose}>
                    <X size={20} />
                </Button>
            </div>
            
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.senderId === 'me' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                                msg.senderId === 'me' 
                                    ? 'bg-purple-600 text-white rounded-br-sm' 
                                    : (isDarkTheme ? 'bg-white/10 text-white rounded-bl-sm' : 'bg-slate-100 text-slate-800 rounded-bl-sm')
                            }`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    <div ref={scrollRef} />
                </div>
            </ScrollArea>
            
            <div className="p-4 border-t border-white/10">
                <div className="flex gap-2">
                    <Input 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder={isFocusMode ? "Keep it brief..." : "Type a message..."}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        className={isDarkTheme ? "bg-white/5 border-white/10" : ""}
                    />
                    <Button size="icon" onClick={handleSend} disabled={!inputText.trim()}>
                        <Send size={18} />
                    </Button>
                </div>
                {isFocusMode && <p className="text-[10px] text-center mt-2 opacity-50">Focus Mode active. Messages are limited.</p>}
            </div>
        </div>
    );
}
