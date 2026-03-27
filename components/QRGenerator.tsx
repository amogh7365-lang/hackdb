"use client";

import { useState, useEffect, useCallback } from "react";
import QRCode from "qrcode";
import { Participant } from "@/lib/types";
import { getAllParticipants, onParticipantsChange } from "@/lib/localDb";
import { Download, Loader2, Search, QrCode, X, CheckCircle2, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

interface ParticipantWithQR extends Participant {
  qrDataUrl?: string;
}

export default function QRGenerator() {
  const [participants, setParticipants] = useState<ParticipantWithQR[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedParticipant, setSelectedParticipant] = useState<ParticipantWithQR | null>(null);

  useEffect(() => {
    setParticipants(getAllParticipants());
    const unsub = onParticipantsChange((updated) => setParticipants(updated));
    return unsub;
  }, []);

  const generateQRDataUrl = useCallback(async (userId: string): Promise<string> => {
    return QRCode.toDataURL(JSON.stringify({ userId }), {
      color: { dark: "#000000", light: "#ffffff" }, // Standard black-on-white for reliable scanning
      width: 512,
      margin: 3,
      errorCorrectionLevel: "H",
    });
  }, []);

  const showQRFor = async (p: ParticipantWithQR) => {
    if (!p.qrDataUrl) {
      const url = await generateQRDataUrl(p.userId);
      const withQR = { ...p, qrDataUrl: url };
      setParticipants(prev => prev.map(item => item.userId === p.userId ? withQR : item));
      setSelectedParticipant(withQR);
    } else {
      setSelectedParticipant(p);
    }
  };

  const downloadQR = async (p: ParticipantWithQR, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const url = p.qrDataUrl || await generateQRDataUrl(p.userId);
    const link = document.createElement("a");
    link.href = url;
    link.download = `QR_${p.name.replace(/\s+/g, "_")}.png`;
    link.click();
  };

  const filtered = participants.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (participants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <QrCode className="w-12 h-12 text-white/10" />
        <h3 className="text-lg font-bold text-white/40">No Participants Yet</h3>
        <p className="text-sm text-white/20">Import a CSV file first to generate QR codes.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* QR Preview Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
          onClick={() => setSelectedParticipant(null)}>
          <div className="hacker-card max-w-sm w-full flex flex-col items-center gap-5 relative"
            onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedParticipant(null)}
              className="absolute top-4 right-4 text-white/30 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center">
              <div className="text-[10px] font-mono text-neon-cyan uppercase tracking-[0.3em] mb-1">QR Code</div>
              <h3 className="text-xl font-black text-white">{selectedParticipant.name}</h3>
              <div className="text-xs text-white/40 font-mono">{selectedParticipant.email}</div>
            </div>
            {selectedParticipant.qrDataUrl && (
              <div className="p-3 bg-white rounded-2xl shadow-lg">
                <img src={selectedParticipant.qrDataUrl} alt="QR" className="w-52 h-52" />
              </div>
            )}
            <div className="flex gap-2 w-full">
              <div className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-[10px] font-mono uppercase tracking-widest",
                selectedParticipant.attendance ? "bg-neon-green/10 border-neon-green/30 text-neon-green" : "bg-white/5 border-white/10 text-white/30")}>
                <CheckCircle2 className="w-3 h-3" />
                {selectedParticipant.attendance ? "Checked In" : "Not In"}
              </div>
              <div className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-[10px] font-mono uppercase tracking-widest",
                selectedParticipant.foodTaken ? "bg-neon-yellow/10 border-neon-yellow/30 text-neon-yellow" : "bg-white/5 border-white/10 text-white/30")}>
                <Utensils className="w-3 h-3" />
                {selectedParticipant.foodTaken ? "Food Served" : "Not Fed"}
              </div>
            </div>
            <button onClick={() => downloadQR(selectedParticipant)} className="hacker-button hacker-button-primary w-full">
              <Download className="w-4 h-4" />
              Download QR
            </button>
          </div>
        </div>
      )}

      {/* Search + count */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input type="text" placeholder="Search..." value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="hacker-input w-full pl-10 py-2 text-sm" />
          {searchTerm && (
            <button onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="text-[10px] font-mono text-white/30 shrink-0">
          <span className="text-neon-cyan">{filtered.length}</span> / {participants.length}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[480px] overflow-y-auto custom-scrollbar pr-1">
        {filtered.map((p) => (
          <div key={p.userId}
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-white/5 bg-hacker-card hover:border-neon-cyan/20 hover:bg-neon-cyan/5 transition-all group cursor-pointer"
            onClick={() => showQRFor(p)}>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-sm font-bold text-white truncate group-hover:text-neon-cyan transition-colors">{p.name}</span>
              <span className="text-[10px] text-white/30 font-mono truncate">{p.email || p.userId}</span>
              <div className="flex gap-1.5 mt-1">
                <span className={cn("text-[9px] font-mono px-1.5 py-0.5 rounded border",
                  p.attendance ? "border-neon-green/30 text-neon-green" : "border-white/10 text-white/20")}>
                  {p.attendance ? "✓ In" : "Absent"}
                </span>
                <span className={cn("text-[9px] font-mono px-1.5 py-0.5 rounded border",
                  p.foodTaken ? "border-neon-yellow/30 text-neon-yellow" : "border-white/10 text-white/20")}>
                  {p.foodTaken ? "✓ Fed" : "No Food"}
                </span>
              </div>
            </div>
            <button
              onClick={(e) => downloadQR(p, e)}
              className="p-2.5 rounded-xl bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan hover:text-black transition-all shrink-0 opacity-0 group-hover:opacity-100"
              title="Download QR">
              <Download className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
