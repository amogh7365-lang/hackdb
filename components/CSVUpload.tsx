"use client";

import { useState, useRef } from "react";
import Papa from "papaparse";
import { Participant } from "@/lib/types";
import { setParticipants, getAllParticipants } from "@/lib/localDb";
import { Upload, CheckCircle2, Loader2, AlertCircle, FileText, X, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface CSVUploadProps {
  onComplete: () => void;
}

interface PreviewRow {
  userId: string;
  name: string;
  email: string;
  teamId: string;
}

export default function CSVUpload({ onComplete }: CSVUploadProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [uploaded, setUploaded] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploaded(0);
    setFileName(file.name);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data as any[];
        if (rows.length === 0) { setError("CSV is empty or has no valid rows."); return; }

        const parsed: PreviewRow[] = rows.map((p, i) => {
          const nameVal =
            p.name || p.Name ||
            p["profile name"] || p["Profile Name"] || p["Profile name"] ||
            p["full name"] || p["Full Name"] || p["participant name"] ||
            p["fullname"] || p["FullName"] || "Unknown Hacker";

          const emailVal = (p.email || p.Email || p["e-mail"] || p["E-mail"] || "").trim();
          const teamVal = (p.teamId || p.team || p.Team || p["team id"] || p["Team ID"] || "individual").trim();

          const userId =
            (p.userId || p.user_id || "").trim() ||
            emailVal.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").toLowerCase() ||
            `hacker_${Date.now()}_${i}`;

          return { userId, name: String(nameVal).trim(), email: emailVal, teamId: teamVal };
        });

        setPreview(parsed);
      },
      error: () => setError("Failed to parse CSV. Ensure it's a valid CSV file."),
    });
  };

  const uploadToLocal = () => {
    if (!preview || preview.length === 0) return;
    setLoading(true);
    setError(null);

    try {
      const participants: Participant[] = preview.map(p => ({
        userId: p.userId,
        name: p.name,
        email: p.email,
        teamId: p.teamId,
        attendance: false,
        foodTaken: false,
        checkInTime: null,
        foodTime: null,
        attendanceSlots: {},
        foodSlots: {},
      }));

      setParticipants(participants);
      setUploaded(preview.length);
      setPreview(null);
      setFileName(null);
      if (inputRef.current) inputRef.current.value = "";
      onComplete();
    } catch (err: any) {
      setError(err.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const clearPreview = () => {
    setPreview(null);
    setFileName(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  // Success state
  if (uploaded > 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <CheckCircle2 className="w-16 h-16 text-neon-green drop-shadow-[0_0_20px_rgba(57,255,20,0.5)]" />
        <h3 className="text-2xl font-black text-neon-green uppercase tracking-widest">Import Complete</h3>
        <p className="text-white/50 font-mono text-sm">{uploaded} participants loaded into system</p>
        <p className="text-white/30 text-xs">Go to QR Sync tab to download QR codes</p>
        <button onClick={() => setUploaded(0)} className="hacker-button hacker-button-primary mt-2">
          Import Another File
        </button>
      </div>
    );
  }

  // Preview table
  if (preview) {
    return (
      <div className="flex flex-col gap-4 w-full">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-neon-cyan" />
            <div>
              <div className="text-sm font-bold">{fileName}</div>
              <div className="text-[10px] text-neon-green font-mono uppercase tracking-widest">{preview.length} participants ready to import</div>
            </div>
          </div>
          <button onClick={clearPreview} className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto custom-scrollbar rounded-xl border border-white/5">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-hacker-card border-b border-white/5">
              <tr>
                {["Name", "Email", "Team", "User ID"].map(h => (
                  <th key={h} className="px-4 py-2 text-left text-white/30 font-mono uppercase tracking-widest font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.slice(0, 60).map((p, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-4 py-2 font-medium text-white">{p.name}</td>
                  <td className="px-4 py-2 text-white/50 font-mono">{p.email || "—"}</td>
                  <td className="px-4 py-2 text-neon-cyan font-mono">{p.teamId}</td>
                  <td className="px-4 py-2 text-white/30 font-mono truncate max-w-[120px]">{p.userId}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {preview.length > 60 && (
            <div className="text-center py-2 text-[10px] text-white/30 font-mono">...and {preview.length - 60} more</div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-neon-pink text-xs bg-neon-pink/10 px-4 py-3 rounded-xl border border-neon-pink/20">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={clearPreview} disabled={loading} className="hacker-button flex-1 border border-white/10 text-white/40 hover:text-white hover:bg-white/5">
            Cancel
          </button>
          <button onClick={uploadToLocal} disabled={loading} className="hacker-button hacker-button-primary flex-1">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
            {loading ? "Importing..." : `Import ${preview.length} Participants`}
          </button>
        </div>
      </div>
    );
  }

  // Drop zone
  return (
    <div className="relative flex flex-col items-center justify-center py-16 border-2 border-dashed border-white/10 hover:border-neon-cyan/40 transition-all rounded-2xl group cursor-pointer text-center">
      <input ref={inputRef} type="file" accept=".csv"
        onChange={handleFileChange}
        className="absolute inset-0 opacity-0 cursor-pointer z-10"
        disabled={loading} />
      <Upload className="w-12 h-12 text-white/20 group-hover:text-neon-cyan transition-all duration-300 mb-4 group-hover:-translate-y-1" />
      <h3 className="text-lg font-bold mb-2 text-white">Drop your CSV file here</h3>
      <p className="text-sm text-white/30 mb-4">or click to browse</p>
      <div className="bg-white/5 rounded-xl px-6 py-3 border border-white/5 text-[11px] font-mono text-white/40 text-left">
        <div className="text-neon-cyan mb-1 uppercase tracking-widest text-[10px]">Required Columns (flexible):</div>
        <div>name / profile name / full name</div>
        <div>email / e-mail</div>
        <div className="text-white/20 mt-1">Optional: teamId, userId</div>
      </div>
      {error && (
        <div className="flex items-center gap-2 text-neon-pink text-xs bg-neon-pink/10 px-4 py-3 rounded-xl border border-neon-pink/20 mt-4 max-w-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
