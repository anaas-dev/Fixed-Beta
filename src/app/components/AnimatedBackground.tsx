import React from 'react';

interface AnimatedBackgroundProps {
  mode?: 'HIGH' | 'MEDIUM' | 'LOW';
}

export const AnimatedBackground = ({ mode = 'MEDIUM' }: AnimatedBackgroundProps) => {
    // Adapt based on Energy Mode
    // HIGH (Peak Focus): Darker, Less Distraction, "Fewer animations"
    // LOW (Low Energy): Softer, Warmer/Encouraging
    
    const opacity = mode === 'HIGH' ? 0.4 : mode === 'LOW' ? 0.9 : 0.8;
    const orbOpacity = mode === 'HIGH' ? 0.1 : 0.2;
    
    return (
        <div className="fixed inset-0 z-0 transition-opacity duration-1000 ease-in-out">
          <div className="absolute inset-0 bg-[#2e1065]" /> {/* Base Deep Purple */}
          <div 
            className="absolute inset-0 transition-opacity duration-1000" 
            style={{
                background: 'linear-gradient(135deg, #4c1d95 0%, #312e81 100%)',
                opacity: opacity
            }} 
          />
          {/* Subtle glow orb top left */}
          <div 
            className="absolute top-0 left-0 w-[500px] h-[500px] bg-purple-600 rounded-full mix-blend-screen filter blur-[100px] transition-all duration-1000" 
            style={{ opacity: orbOpacity }}
          />
          {/* Subtle glow orb bottom right */}
          <div 
            className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-600 rounded-full mix-blend-screen filter blur-[100px] transition-all duration-1000" 
            style={{ opacity: orbOpacity }}
          />
      </div>
    );
};
