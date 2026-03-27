"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Html5QrcodeScanner, Html5QrcodeScannerState } from "html5-qrcode";
import { ScanMode, ScanResult } from "@/lib/types";
import { processCheckIn } from "@/lib/localDb";
import { getActiveSlot, getNextSlot } from "@/lib/eventSchedule";
import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle, Loader2, Camera, RefreshCcw, Clock, AlertTriangle } from "lucide-react";

interface ScannerProps {
  mode: ScanMode;
}

export default function Scanner({ mode }: ScannerProps) {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeSlot, setActiveSlot] = useState(getActiveSlot(mode));
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const processingRef = useRef(false);

  // Keep active slot updated every minute
  useEffect(() => {
    setActiveSlot(getActiveSlot(mode));
    const timer = setInterval(() => {
      setActiveSlot(getActiveSlot(mode));
    }, 60000);
    return () => clearInterval(timer);
  }, [mode]);

  const nextSlot = !activeSlot ? getNextSlot(mode) : null;
  const targetSlot = activeSlot || nextSlot || (mode === "attendance" 
    ? { id: "A5", label: "Morning Check-in", icon: "🌅" } 
    : { id: "F4", label: "Breakfast", icon: "🥞" });

  const initScanner = useCallback(() => {
    // Scanner runs 24/7 and targets the most appropriate slot

    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === Html5QrcodeScannerState.SCANNING || state === Html5QrcodeScannerState.PAUSED) {
          scannerRef.current.clear().catch(() => {});
        }
      } catch { }
      scannerRef.current = null;
    }

    const timeout = setTimeout(() => {
      const scanner = new Html5QrcodeScanner(
        "reader",
        { 
          fps: 10, 
          qrbox: { width: 250, height: 250 }, 
          aspectRatio: 1.0, 
        },
        false
      );

      scanner.render(
        (decodedText: string) => {
          if (processingRef.current) return;
          processingRef.current = true;

          try {
            const data = JSON.parse(decodedText);
            if (!data.userId) throw new Error("Invalid QR");

            setLoading(true);
            if (navigator.vibrate) navigator.vibrate(200);

            // Forward the specific target slot we want to mark
            const scanResult = processCheckIn(data.userId, mode, targetSlot.id);
            setResult(scanResult);
          } catch {
            setResult({ success: false, message: "Invalid QR Code format" });
          } finally {
            setLoading(false);
          }
        },
        () => {}
      );

      scannerRef.current = scanner;
    }, 100);

    return () => clearTimeout(timeout);
  }, [mode, targetSlot.id]);

  useEffect(() => {
    setResult(null);
    processingRef.current = false;
    const cleanup = initScanner();
    return () => {
      cleanup?.();
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [initScanner]);

  const resetScanner = () => {
    setResult(null);
    processingRef.current = false;
    // html5-qrcode automatically resumes scanning after render callback finishes
    // so we just need to clear our local state block
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto">
      
      {/* Slot Status Banner */}
      <div className={cn(
        "w-full flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl border animate-in fade-in slide-in-from-top-2",
        activeSlot ? "bg-neon-cyan/10 border-neon-cyan/30" : "bg-neon-yellow/10 border-neon-yellow/30"
      )}>
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", activeSlot ? "bg-neon-cyan/20 text-neon-cyan" : "bg-neon-yellow/20 text-neon-yellow")}>
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className={cn("text-xs font-bold uppercase tracking-widest mb-0.5", activeSlot ? "text-neon-cyan" : "text-neon-yellow")}>
              {activeSlot ? "Active Slot" : "Targeting Future/Past Slot"}
            </div>
            <div className="text-sm font-bold text-white">
              {targetSlot.icon} {targetSlot.label}
            </div>
          </div>
        </div>
      </div>

      <div className="relative w-full aspect-square bg-black/40 rounded-2xl overflow-hidden border-2 border-white/10 neon-border-cyan group">
        
        <div
          id="reader"
          className={cn(
            "w-full h-full transition-opacity duration-300 [&_video]:object-cover [&_video]:w-full [&_video]:h-full",
            (loading || result) ? "opacity-0 pointer-events-none" : "opacity-100"
          )}
        />

        {loading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm z-10">
            <Loader2 className="w-12 h-12 text-neon-cyan animate-spin" />
          </div>
        )}

        {result && (
          <div className={cn(
            "absolute inset-0 flex flex-col items-center justify-center p-6 text-center backdrop-blur-md z-20 transition-all duration-300",
            result.success ? "bg-neon-green/10" : "bg-neon-pink/10"
          )}>
            {result.success ? (
              <CheckCircle2 className="w-20 h-20 text-neon-green mb-4 drop-shadow-[0_0_20px_rgba(57,255,20,0.5)]" />
            ) : (
              <XCircle className="w-20 h-20 text-neon-pink mb-4 drop-shadow-[0_0_20px_rgba(255,0,255,0.5)]" />
            )}
            <h3 className={cn(
              "text-2xl font-bold mb-2 uppercase tracking-widest",
              result.success ? "text-neon-green" : "text-neon-pink"
            )}>
              {result.success ? "ACCESS GRANTED" : "ACCESS DENIED"}
            </h3>
            <p className="text-white/80 text-base mb-2">{result.message}</p>
            {result.slotLabel && (
              <div className="text-xs font-mono uppercase tracking-widest text-white/40 mb-6 bg-black/40 px-3 py-1 rounded-full border border-white/10">
                Slot: {result.slotLabel}
              </div>
            )}
            {result.participant && (
              <div className="bg-white/5 rounded-lg p-4 mb-6 w-full text-left border border-white/10">
                <div className="text-[10px] text-white/40 uppercase tracking-widest mb-1 font-mono">Operative</div>
                <div className="text-xl font-bold text-neon-cyan">{result.participant.name}</div>
                <div className="text-sm text-white/60 font-mono">{(result.participant as any).teamName || result.participant.teamId || "Individual"}</div>
              </div>
            )}
            <button onClick={resetScanner} className="hacker-button hacker-button-primary w-full shadow-xl">
              <RefreshCcw className="w-5 h-5" />
              SCAN NEXT
            </button>
          </div>
        )}

        {/* Scanner UI Overlay (Mobile friendly view) */}
        {!loading && !result && (
           <div className="absolute inset-0 pointer-events-none border-[40px] border-black/50 z-10 transition-all duration-500 rounded-2xl group-hover:border-[20px]">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-neon-cyan -translate-x-1 -translate-y-1"></div>
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-neon-cyan translate-x-1 -translate-y-1"></div>
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-neon-cyan -translate-x-1 translate-y-1"></div>
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-neon-cyan translate-x-1 translate-y-1"></div>
           </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-white/40 text-sm">
        <Camera className="w-4 h-4" />
        <span className="font-mono text-xs uppercase tracking-widest">
          Mode: <span className={mode === "attendance" ? "text-neon-cyan" : "text-neon-yellow"}>{mode}</span>
        </span>
      </div>
    </div>
  );
}
