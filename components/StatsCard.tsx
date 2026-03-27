"use client";

import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color: "cyan" | "green" | "pink" | "yellow";
  subValue?: string;
}

export default function StatsCard({ label, value, icon: Icon, color, subValue }: StatsCardProps) {
  const colorMap = {
    cyan: "text-neon-cyan border-neon-cyan/30 shadow-[0_0_15px_rgba(0,243,255,0.1)]",
    green: "text-neon-green border-neon-green/30 shadow-[0_0_15px_rgba(57,255,20,0.1)]",
    pink: "text-neon-pink border-neon-pink/30 shadow-[0_0_15px_rgba(255,0,255,0.1)]",
    yellow: "text-neon-yellow border-neon-yellow/30 shadow-[0_0_15px_rgba(254,254,51,0.1)]",
  };

  return (
    <div className={cn(
      "hacker-card flex flex-col gap-2 border transition-all duration-300 hover:scale-[1.02]",
      colorMap[color]
    )}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-white/40 text-xs font-mono uppercase tracking-widest">{label}</span>
        <Icon className={cn("w-5 h-5", colorMap[color].split(" ")[0])} />
      </div>
      
      <div className="text-4xl font-bold font-mono tracking-tighter">
        {value}
      </div>
      
      {subValue && (
        <div className="text-xs text-white/30 font-mono italic">
          {subValue}
        </div>
      )}
    </div>
  );
}
