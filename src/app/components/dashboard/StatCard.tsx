import clsx from 'clsx';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  id?: string;
  icon: LucideIcon;
  label: string;
  value: string;
  isHighlighted?: boolean;
  color?: string; // Tailwind color class for icon
  subIcon?: string; // Emoji like the flame
  onClick?: () => void;
  highlightColor?: 'blue' | 'orange' | 'green' | 'purple';
}

const highlightStyles = {
  blue: "border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.3)]",
  orange: "border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)]",
  green: "border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.3)]",
  purple: "border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.3)]",
};

export function StatCard({ id, icon: Icon, label, value, isHighlighted = false, color = "text-white", subIcon, onClick, highlightColor = 'blue' }: StatCardProps) {
  return (
    <div 
      id={id}
      onClick={onClick}
      className={clsx(
        "p-6 rounded-2xl relative overflow-hidden transition-all duration-300 cursor-pointer",
        isHighlighted 
          ? `bg-[#2e1065] ${highlightStyles[highlightColor]}` 
          : "bg-[#2e1065]/40 border border-white/5 hover:bg-[#2e1065]/60"
      )}
    >
      <div className="flex justify-between items-start">
        <div className={clsx("p-2 rounded-lg bg-white/5 mb-4", color)}>
           <Icon size={24} />
        </div>
        <span className="text-3xl font-bold text-white">{value}</span>
      </div>
      <p className="text-white/60 font-medium text-sm flex items-center gap-1">
        {label} {subIcon && <span>{subIcon}</span>}
      </p>
    </div>
  );
}
