"use client";

import { useState, useEffect } from "react";
import { Participant, ScanMode, ScanResult } from "@/lib/types";
import { getAllParticipants, processCheckIn, onParticipantsChange } from "@/lib/localDb";
import { getActiveSlot, getNextSlot, getSlotsWithStatus } from "@/lib/eventSchedule";
import {
  Search, User, Loader2, CheckCircle2, XCircle,
  Utensils, Users as UsersIcon, X, Clock, Calendar
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ManualSearchProps {
  mode: ScanMode;
}

export default function ManualSearch({ mode }: ManualSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [allParticipants, setAllParticipants] = useState<Participant[]>([]);
  const [results, setResults] = useState<Participant[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  
  const [activeSlot, setActiveSlot] = useState(getActiveSlot(mode));
  const [showSchedule, setShowSchedule] = useState(false);

  // Load participants and keep slot updated
  useEffect(() => {
    setAllParticipants(getAllParticipants());
    const unsub = onParticipantsChange((updated) => setAllParticipants(updated));
    
    // Timer for active slot
    const timer = setInterval(() => setActiveSlot(getActiveSlot(mode)), 60000);
    return () => { unsub(); clearInterval(timer); };
  }, [mode]);

  // Local fuzzy search
  useEffect(() => {
    if (!searchTerm.trim()) { setResults([]); return; }
    const lower = searchTerm.toLowerCase();
    setResults(
      allParticipants
        .filter(p =>
          p.name.toLowerCase().includes(lower) ||
          p.email.toLowerCase().includes(lower) ||
          p.userId.toLowerCase().includes(lower)
        )
        .slice(0, 8)
    );
  }, [searchTerm, allParticipants]);

  const doCheckIn = (userId: string, overrideSlotId?: string) => {
    if (processingId) return;
    setProcessingId(userId);
    setScanResult(null);
    const result = processCheckIn(userId, mode, overrideSlotId);
    setScanResult(result);
    setAllParticipants(getAllParticipants()); // refresh right away
    setSearchTerm("");
    setResults([]);
    setProcessingId(null);
  };

  const nextSlot = !activeSlot ? getNextSlot(mode) : null;
  const allSlots = getSlotsWithStatus(mode);
  const targetSlot = activeSlot || nextSlot || allSlots[allSlots.length - 1];

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Result Banner */}
      {scanResult && (
        <div className={cn(
          "p-4 rounded-xl border flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-200",
          scanResult.success ? "bg-neon-green/10 border-neon-green/30" : "bg-neon-pink/10 border-neon-pink/30"
        )}>
          {scanResult.success
            ? <CheckCircle2 className="w-5 h-5 text-neon-green shrink-0 mt-0.5" />
            : <XCircle className="w-5 h-5 text-neon-pink shrink-0 mt-0.5" />
          }
          <div className="flex-1">
            <div className={cn("text-xs font-bold uppercase tracking-widest mb-0.5", scanResult.success ? "text-neon-green" : "text-neon-pink")}>
              {scanResult.success ? "Access Granted" : "Access Denied"}
            </div>
            <div className="text-sm text-white/80">{scanResult.message}</div>
            {scanResult.participant && (
              <div className="text-[11px] font-mono text-neon-cyan mt-1">{scanResult.participant.name}</div>
            )}
          </div>
          <button onClick={() => setScanResult(null)} className="text-white/20 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mode + Active Slot Banner */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className={cn("flex-1 p-3 rounded-xl border flex items-center justify-between gap-3",
          activeSlot ? "bg-neon-cyan/5 border-neon-cyan/20" : "bg-neon-yellow/5 border-neon-yellow/20"
        )}>
           <div className="flex items-center gap-3">
               <div className={cn("p-1.5 rounded bg-black/40", activeSlot ? "text-neon-cyan" : "text-neon-yellow")}>
                  {mode === "attendance" ? <UsersIcon className="w-4 h-4" /> : <Utensils className="w-4 h-4" />}
               </div>
               <div>
                 <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                   {mode === "attendance" ? "Attendance Mode" : "Food Mode"}
                 </div>
                 <div className={cn("text-sm font-bold", activeSlot ? "text-white" : "text-white/60")}>
                    {activeSlot ? "Active: " : "Targeting: "} {targetSlot.icon} {targetSlot.label}
                 </div>
               </div>
           </div>
        </div>
        
        <button onClick={() => setShowSchedule(!showSchedule)}
           className="px-4 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest shrink-0">
           <Calendar className="w-4 h-4" />
           {showSchedule ? "Hide Schedule" : "View Schedule"}
        </button>
      </div>

      {/* Schedule Overlay/Panel */}
      {showSchedule && (
        <div className="p-4 rounded-xl border border-white/10 bg-black/40 space-y-3 animate-in fade-in slide-in-from-top-2">
          <div className="text-xs font-mono uppercase tracking-widest text-white/40 mb-2">Event Schedule ({mode})</div>
          {allSlots.map(slot => (
             <div key={slot.id} className={cn(
               "flex items-center justify-between p-3 rounded-lg border",
               slot.status === "active" ? "border-neon-cyan/50 bg-neon-cyan/10" : "border-white/5 bg-white/5",
               slot.status === "closed" && "opacity-50"
             )}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{slot.icon}</span>
                  <div>
                    <div className={cn("text-sm font-bold", slot.status === "active" && "text-neon-cyan")}>{slot.label}</div>
                    <div className="text-[10px] font-mono text-white/40">{slot.day} · {slot.time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                  </div>
                </div>
                <div className={cn("text-[10px] font-mono uppercase tracking-widest px-2 py-1 rounded",
                   slot.status === "active" ? "bg-neon-cyan text-black font-bold" :
                   slot.status === "upcoming" ? "text-neon-yellow border border-neon-yellow/30" :
                   "text-white/40 border border-white/10"
                )}>
                  {slot.status}
                </div>
             </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative mt-2">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={`Search by name, email, or ID... (${allParticipants.length} loaded)`}
          className="hacker-input w-full pl-11 pr-10 py-3"
          autoFocus={false}
        />
        {searchTerm && (
          <button onClick={() => { setSearchTerm(""); setResults([]); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors p-2">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Results */}
      {results.length > 0 && (
         <div className="space-y-3 max-h-[50vh] overflow-y-auto custom-scrollbar pr-1 mt-2">
            {results.map((p) => {
              const isProcessing = processingId === p.userId;
              const slotsMap = mode === "attendance" ? p.attendanceSlots : p.foodSlots;
              const isMarkedTarget = slotsMap?.[targetSlot.id];
              
              return (
                <div key={p.userId} className="flex flex-col gap-2 p-4 rounded-xl border border-white/10 bg-hacker-card">
                   <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                         <div className="p-2 rounded-lg bg-white/5 text-white/40 shrink-0">
                           <User className="w-4 h-4" />
                         </div>
                         <div className="min-w-0">
                           <div className="text-sm font-bold text-white truncate">{p.name}</div>
                           <div className="text-[10px] text-white/40 font-mono truncate">{p.email}</div>
                         </div>
                      </div>
                      
                      {/* Always show quick check-in targeting the most appropriate slot */}
                      <button
                        onClick={() => doCheckIn(p.userId, targetSlot.id)}
                        disabled={!!processingId || !!isMarkedTarget}
                        className={cn("shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                          isMarkedTarget ? "bg-white/5 text-white/20 cursor-not-allowed border border-white/5" :
                          "bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan hover:text-black hover:scale-105 active:scale-95"
                        )}
                      >
                         {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                          isMarkedTarget ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                         {isMarkedTarget ? "Marked" : "Check In"}
                      </button>
                   </div>
                   
                   {/* Mini schedule blocks for this participant */}
                   {showSchedule && (
                     <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-white/5">
                        {allSlots.map(slot => {
                           const marked = slotsMap?.[slot.id];
                           return (
                             <button 
                               key={slot.id}
                               onClick={() => {
                                 if (!marked && confirm(`Force mark ${p.name} for ${slot.label}?`)) {
                                   doCheckIn(p.userId, slot.id);
                                 }
                               }}
                               disabled={marked}
                               className={cn("text-[9px] font-mono px-2 py-1 rounded inline-flex items-center gap-1 border",
                                 marked 
                                  ? mode === "attendance" ? "border-neon-green/30 text-neon-green bg-neon-green/10" : "border-neon-yellow/30 text-neon-yellow bg-neon-yellow/10"
                                  : "border-white/10 text-white/30 hover:border-white/30 hover:text-white"
                               )}
                               title={marked ? `Marked for ${slot.label}` : `Click to force mark for ${slot.label}`}
                             >
                               {marked ? "✓" : "○"} {slot.shortLabel}
                             </button>
                           );
                        })}
                     </div>
                   )}
                </div>
              );
            })}
         </div>
      )}

      {/* Empty States */}
      {searchTerm && results.length === 0 && (
        <div className="text-center py-10 text-white/20 text-sm border border-dashed border-white/10 rounded-xl mt-4">
          <UsersIcon className="w-8 h-8 mx-auto mb-2 opacity-30" />
          No match for "<span className="text-white/40">{searchTerm}</span>"
        </div>
      )}

      {!searchTerm && allParticipants.length > 0 && (
        <div className="text-center py-10 text-white/20 text-xs font-mono border border-dashed border-white/5 rounded-xl mt-4">
          <Search className="w-6 h-6 mx-auto mb-3 opacity-20" />
          {allParticipants.length} participants loaded<br/>Start typing to search
        </div>
      )}

      {allParticipants.length === 0 && (
        <div className="text-center py-10 text-white/20 text-sm border border-dashed border-white/10 rounded-xl mt-4">
          No participants found. Import a CSV first.
        </div>
      )}
    </div>
  );
}
