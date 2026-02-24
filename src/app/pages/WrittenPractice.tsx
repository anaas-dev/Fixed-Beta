import { useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { ArrowLeft, PenTool } from 'lucide-react';
import { Button } from "../components/ui/button";
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';

interface WrittenPracticeProps {
  onNavigate: (page: string) => void;
}

export default function WrittenPractice({ onNavigate }: WrittenPracticeProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500 ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'}`}>
      <div className="fixed inset-0 z-0">
        <div 
          className="w-full h-full"
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
            backgroundSize: '400% 400%',
            animation: 'gradientShift 15s ease infinite'
          }}
        />
        <div className={`absolute inset-0 transition-colors duration-700 ease-in-out ${isDarkTheme ? 'bg-black/80' : 'bg-[#2e1065]/40'}`}></div>
      </div>

      <Sidebar currentPage="Tools" onNavigate={onNavigate} onSupportClick={() => setIsSupportPopupOpen(true)} />

      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1000px] mx-auto">
          <div className="flex items-center gap-4 mb-8">
             <button 
                onClick={() => onNavigate('Tools')}
                className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
             >
                <ArrowLeft size={24} />
             </button>
             <div>
                <h1 className="text-3xl font-bold text-white mb-1">Written Answer Practice</h1>
                <p className="text-white/60">Practice your long-form answers</p>
             </div>
          </div>

          <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-12 text-center shadow-xl">
             <div className="w-24 h-24 rounded-full bg-blue-500/20 flex items-center justify-center mx-auto mb-6 text-blue-400">
                 <PenTool size={48} />
             </div>
             <h2 className="text-2xl font-bold text-white mb-4">Written Practice Session</h2>
             <p className="text-white/60 mb-8 max-w-lg mx-auto">
                 This module will present you with open-ended questions. You will need to type your answers, which will then be evaluated for accuracy and completeness.
             </p>
             <Button 
                onClick={() => {}} // Placeholder for start logic
                className="bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] hover:opacity-90 text-white font-bold h-12 px-8 rounded-xl shadow-lg shadow-purple-500/20 text-lg"
             >
                Start Written Practice
             </Button>
          </div>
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
      </main>
    </div>
  );
}