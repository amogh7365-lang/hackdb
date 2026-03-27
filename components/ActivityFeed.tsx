"use client";

import { useEffect, useState } from "react";
import { ActivityEntry, getRecentActivity, onActivityChange } from "@/lib/localDb";
import { cn } from "@/lib/utils";
import { User, Clock, Utensils, CheckCircle2, XCircle } from "lucide-react";

export default function ActivityFeed() {
  const [activities, setActivities] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    setActivities(getRecentActivity(20));
    const unsub = onActivityChange((updated) => setActivities(updated.slice(0, 20)));
    return unsub;
  }, []);

  return (
    <div className="hacker-card flex flex-col gap-4 overflow-hidden border-neon-cyan/10 h-full">
      <div className="flex items-center gap-2 border-b border-white/5 pb-3">
        <div className="relative">
          <Clock className="w-4 h-4 text-neon-cyan" />
          {activities.length > 0 && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-neon-green rounded-full animate-ping" />
          )}
        </div>
        <h3 className="text-sm font-bold uppercase tracking-widest text-white/60">Live Activity</h3>
        <span className="ml-auto text-[10px] font-mono text-white/20">{activities.length} events</span>
      </div>

      <div className="space-y-2 max-h-[520px] overflow-y-auto custom-scrollbar">
        {activities.length === 0 ? (
          <div className="text-white/20 text-xs font-mono py-8 text-center italic">
            Awaiting activity...
          </div>
        ) : (
          activities.map((a) => (
            <div
              key={a.id}
              className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 animate-in fade-in slide-in-from-right-2 duration-200"
            >
              <div className={cn(
                "p-2 rounded-lg shrink-0",
                a.success
                  ? a.mode === "attendance"
                    ? "bg-neon-cyan/10 text-neon-cyan"
                    : "bg-neon-yellow/10 text-neon-yellow"
                  : "bg-neon-pink/10 text-neon-pink"
              )}>
                {a.success
                  ? a.mode === "attendance" ? <User className="w-3.5 h-3.5" /> : <Utensils className="w-3.5 h-3.5" />
                  : <XCircle className="w-3.5 h-3.5" />
                }
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold truncate text-white">{a.name}</div>
                <div className={cn(
                  "text-[10px] uppercase tracking-wider font-mono",
                  a.success ? "text-white/40" : "text-neon-pink/60"
                )}>
                  {a.success
                    ? a.mode === "attendance" ? "Checked In" : "Food Served"
                    : a.message
                  }
                </div>
              </div>

              <div className="text-[10px] font-mono text-white/20 shrink-0">
                {new Date(a.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
