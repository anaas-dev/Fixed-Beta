import { useEffect } from 'react';
import { cn } from '../components/ui/utils';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { useTheme } from '../context/ThemeContext';

interface SplashProps {
  onComplete: () => void;
}

export default function Splash({ onComplete }: SplashProps) {
  const { isDarkTheme } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className={cn(
      "fixed inset-0 z-50 flex items-center justify-center font-sans",
      isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'
    )}>
      <div className="absolute inset-0 z-0">
        <div 
          className="w-full h-full animate-in fade-in zoom-in-105 duration-3000"
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
            backgroundSize: '400% 400%',
            animation: 'gradientShift 15s ease infinite'
          }}
        />
        <div className={cn(
          "absolute inset-0",
          isDarkTheme ? 'bg-black/80' : 'bg-[#2e1065]/40'
        )}></div>
      </div>
      
      <div className="relative z-10 flex flex-col items-center justify-center animate-in fade-in zoom-in duration-1000 slide-in-from-bottom-10">
          <img src={logoImage} alt="Logo" className="w-32 h-32 object-contain mb-4 drop-shadow-[0_0_15px_rgba(139,92,246,0.5)] animate-pulse" />
      </div>
    </div>
  );
}
