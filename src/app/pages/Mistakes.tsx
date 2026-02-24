import { useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { useMistakes } from '../context/MistakeContext';
import { ArrowLeft, CircleX, Trash2, Clock, ListFilter, CircleAlert } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';

interface MistakesProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

export default function Mistakes({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: MistakesProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { getRecentMistakes, clearMistakes, deleteMistake } = useMistakes();
  
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [filterSource, setFilterSource] = useState<'All' | 'Practice' | 'Flashcard' | 'Exam'>('All');

  const mistakes = getRecentMistakes(24);
  
  const filteredMistakes = filterSource === 'All' 
    ? mistakes 
    : mistakes.filter(m => {
        if (filterSource === 'Exam') return m.source === 'Exam' || m.source === 'Exam Practice';
        return m.source === filterSource;
    });

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      <Sidebar currentPage="Tools" onNavigate={onNavigate} onSupportClick={() => setIsSupportPopupOpen(true)} />

      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1200px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => onNavigate('Tools')}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                 >
                    <ArrowLeft size={24} />
                 </button>
                 <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Recent Mistakes</h1>
                    <p className="text-white/60">Review your incorrect answers from the last 24 hours</p>
                 </div>
             </div>
             <div className="[&>div]:mb-0">
               <Header 
                   showGreeting={false} 
                   onAddClick={onAddClick}
                   onClockClick={onClockClick}
                   onWellbeingClick={() => onNavigate('Wellbeing')}
                   onProfileClick={onProfileClick}
                   onFocusSessionClick={onFocusSessionClick}
               />
             </div>
          </div>

          <div className="flex justify-between items-center mb-6">
              <div className="flex gap-2">
                  {(['All', 'Practice', 'Flashcard', 'Exam'] as const).map(source => (
                      <button
                          key={source}
                          onClick={() => setFilterSource(source)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                              filterSource === source 
                              ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' 
                              : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                          }`}
                      >
                          {source}
                      </button>
                  ))}
              </div>
              <button 
                onClick={clearMistakes}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-white/40 hover:text-red-400 hover:bg-white/10 transition-colors text-sm font-bold"
              >
                  <Trash2 size={16} />
                  Clear History
              </button>
          </div>

          <div className="space-y-4">
              {filteredMistakes.length === 0 ? (
                  <div className="bg-[#2e2b5b]/40 backdrop-blur-md border border-white/5 rounded-2xl p-12 text-center">
                      <div className="w-16 h-16 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center mx-auto mb-4">
                          <CircleAlert size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">No Recent Mistakes</h3>
                      <p className="text-white/60">Great job! You haven't recorded any incorrect answers in the last 24 hours.</p>
                  </div>
              ) : (
                  filteredMistakes.map(mistake => (
                      <div key={mistake.id} className="bg-[#2e2b5b]/40 backdrop-blur-md border border-white/5 rounded-2xl p-6 hover:bg-[#2e2b5b]/60 transition-colors group">
                          <div className="flex justify-between items-start mb-4">
                              <div className="flex items-center gap-3">
                                  <div className="p-2 rounded-lg bg-red-500/20 text-red-400">
                                      <CircleX size={20} />
                                  </div>
                                  <div>
                                      <span className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-0.5">
                                          {mistake.source} • {mistake.subject || 'General'}
                                      </span>
                                      <span className="text-xs text-white/40 flex items-center gap-1">
                                          <Clock size={10} />
                                          {formatDistanceToNow(new Date(mistake.timestamp))} ago
                                      </span>
                                  </div>
                              </div>
                              <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    deleteMistake(mistake.id);
                                }}
                                className="text-white/20 hover:text-red-400 transition-colors p-2 hover:bg-white/5 rounded-lg opacity-0 group-hover:opacity-100"
                                title="Remove mistake"
                              >
                                  <Trash2 size={18} />
                              </button>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="md:col-span-2">
                                  <h4 className="font-bold text-white mb-4 text-lg">{mistake.question}</h4>
                              </div>
                              <div className="space-y-1">
                                  <span className="text-xs font-bold text-red-400 uppercase tracking-wider">Your Answer</span>
                                  <p className="text-white/80 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                                      {mistake.userAnswer || "Unknown / Skipped"}
                                  </p>
                              </div>
                              <div className="space-y-1">
                                  <span className="text-xs font-bold text-green-400 uppercase tracking-wider">Correct Answer</span>
                                  <p className="text-white/80 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                                      {mistake.answer}
                                  </p>
                              </div>
                              
                              {mistake.feedback && (
                                  <div className="md:col-span-2 mt-2 pt-4 border-t border-white/5">
                                      <div className="flex items-start gap-3">
                                          <div className="p-1.5 rounded-full bg-yellow-500/20 text-yellow-400 mt-0.5">
                                              <CircleAlert size={14} />
                                          </div>
                                          <div>
                                              <span className="text-xs font-bold text-yellow-400 uppercase tracking-wider block mb-1">Growth Student Feedback</span>
                                              <p className="text-white/80 text-sm leading-relaxed">
                                                  {mistake.feedback}
                                              </p>
                                          </div>
                                      </div>
                                  </div>
                              )}
                          </div>
                      </div>
                  ))
              )}
          </div>

          <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
          </div>

          <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
          <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        </div>
      </main>
    </div>
  );
}