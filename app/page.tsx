"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Scanner from "@/components/Scanner";
import ManualSearch from "@/components/ManualSearch";
import StatsCard from "@/components/StatsCard";
import ActivityFeed from "@/components/ActivityFeed";
import CSVUpload from "@/components/CSVUpload";
import QRGenerator from "@/components/QRGenerator";
import { getStats, getAllParticipants, exportCSV, onParticipantsChange, clearDatabase } from "@/lib/localDb";
import { ScanMode } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Users, UserCheck, Utensils, Power, ShieldCheck, ChevronRight,
  LogOut, LayoutDashboard, Download, Camera, Keyboard,
  UploadCloud, QrCode, Zap, Trash2
} from "lucide-react";

export default function Home() {
  const { user, login, logout, loading } = useAuth();
  const [mode, setMode] = useState<ScanMode>("attendance");
  const [tab, setTab] = useState<"scanner" | "manual" | "upload" | "qrs">("scanner");
  const [accessCode, setAccessCode] = useState("");
  const [authError, setAuthError] = useState(false);
  const [stats, setStats] = useState({ total: 0, checkedIn: 0, foodServed: 0 });

  // Refresh stats from localStorage on mount and on any participant change
  const refreshStats = () => {
    const s = getStats();
    setStats({ total: s.total, checkedIn: s.totalCheckedIn, foodServed: s.totalFoodServed });
  };

  useEffect(() => {
    refreshStats();
    const unsub = onParticipantsChange(() => refreshStats());
    return unsub;
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(false);
    const success = await login(accessCode);
    if (!success) setAuthError(true);
  };

  const handleExportCSV = () => {
    const csv = exportCSV();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `hackcheck_export_${new Date().toISOString().slice(0,10)}.csv`);
    link.click();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ background: "#0a0a0f" }}>
        <div className="w-12 h-12 border-4 border-neon-cyan/20 border-t-neon-cyan rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center min-h-screen relative overflow-hidden" style={{ background: "#0a0a0f" }}>
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-neon-cyan/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-neon-pink/5 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: "3s" }} />

        <div className="relative z-10 flex flex-col items-center">
          <div className="relative mb-6">
            <div className="absolute inset-0 blur-3xl bg-neon-cyan/15 rounded-full" />
            <div className="w-24 h-24 border-2 border-neon-cyan/60 rounded-2xl flex items-center justify-center rotate-12 relative" style={{ background: "#0f0f1a" }}>
              <Zap className="w-12 h-12 text-neon-cyan -rotate-12" />
            </div>
          </div>

          <h1 className="text-6xl font-black mb-2 tracking-tighter text-white uppercase italic">
            HACK<span className="text-neon-cyan">CHECK</span>
          </h1>
          <div className="flex items-center gap-2 mb-10 text-xs font-mono text-white/30 uppercase tracking-[0.3em]">
            <span className="w-2 h-2 bg-neon-green rounded-full animate-ping" />
            Offline-Ready · No Cloud Required
          </div>

          <div className="hacker-card w-full max-w-sm">
            <p className="text-white/50 text-sm mb-8 leading-relaxed text-center">
              Enter your staff authorization code to access the hackathon control matrix.
            </p>
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <input
                type="password"
                placeholder="AUTHORIZATION CODE"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                className={cn(
                  "hacker-input w-full text-center font-mono tracking-[0.5em] text-lg uppercase",
                  authError && "border-neon-pink/60 text-neon-pink"
                )}
              />
              {authError && <p className="text-[10px] text-neon-pink uppercase font-bold text-center tracking-widest">Authentication Failed</p>}
              <button type="submit" className="hacker-button hacker-button-primary group w-full py-4">
                INITIATE AUTHENTICATION
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </div>

          <div className="mt-10 flex items-center gap-8 text-[10px] font-mono text-white/20 uppercase tracking-widest">
            <div className="flex items-center gap-2"><ShieldCheck className="w-3 h-3" /> Secure</div>
            <div className="flex items-center gap-2"><Power className="w-3 h-3" /> Offline Mode</div>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "scanner", icon: Camera, label: "Scan" },
    { id: "manual", icon: Keyboard, label: "Manual" },
    { id: "upload", icon: UploadCloud, label: "Import" },
    { id: "qrs", icon: QrCode, label: "QR Sync" },
  ] as const;

  return (
    <main className="flex-1 overflow-y-auto p-4 md:p-8 text-white min-h-screen" style={{ background: "#0a0a0f" }}>
      <div className="max-w-7xl mx-auto flex flex-col gap-8">

        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 border border-neon-cyan/30 rounded-xl flex items-center justify-center" style={{ background: "rgba(0,243,255,0.05)" }}>
              <Zap className="w-6 h-6 text-neon-cyan" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <LayoutDashboard className="w-3 h-3 text-neon-cyan" />
                <span className="text-[10px] font-mono text-neon-cyan uppercase tracking-[0.2em]">Operations Deck</span>
              </div>
              <h1 className="text-3xl font-black tracking-tighter text-white uppercase italic">COMMAND CENTER</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-[10px] font-mono text-neon-green/60 border border-neon-green/20 px-3 py-1.5 rounded-lg bg-neon-green/5 uppercase tracking-widest">
              ● Offline Mode Active
            </div>
            <button onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2.5 border border-white/10 rounded-xl text-white/60 hover:text-neon-cyan hover:border-neon-cyan/50 transition-all text-xs font-bold uppercase tracking-widest"
              style={{ background: "rgba(255,255,255,0.03)" }}>
              <Download className="w-4 h-4" />
              Export Data
            </button>
            <button onClick={() => {
                if (window.confirm("CRITICAL WARNING:\n\nAre you sure you want to completely WIPE the participant database and all activity logs? This action is permanent and cannot be undone.")) {
                  clearDatabase();
                  refreshStats();
                }
              }}
              className="flex items-center gap-2 px-4 py-2.5 border border-white/10 rounded-xl text-white/60 hover:text-neon-pink hover:border-neon-pink/50 hover:bg-neon-pink/5 transition-all text-xs font-bold uppercase tracking-widest"
              style={{ background: "rgba(255,255,255,0.03)" }}>
              <Trash2 className="w-4 h-4" />
              Clear Data
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-white/10">
              <div className="flex flex-col items-end">
                <span className="text-xs font-bold text-white/80">{user.name}</span>
                <span className="text-[10px] text-neon-green uppercase font-mono tracking-widest">{user.role}</span>
              </div>
              <button onClick={logout}
                className="p-3 rounded-xl border border-white/10 text-white/40 hover:text-neon-pink hover:border-neon-pink/50 hover:bg-neon-pink/5 transition-all"
                style={{ background: "rgba(255,255,255,0.03)" }}>
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Mode + Tab Row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Mode Toggle */}
          <div className="xl:col-span-2 hacker-card flex flex-col sm:flex-row items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className={cn("p-3 rounded-xl transition-colors",
                mode === "attendance" ? "bg-neon-cyan/20 text-neon-cyan" : "bg-neon-yellow/20 text-neon-yellow")}>
                {mode === "attendance" ? <Users className="w-6 h-6" /> : <Utensils className="w-6 h-6" />}
              </div>
              <div>
                <div className="text-xs text-white/30 uppercase tracking-widest font-mono">Active Mode</div>
                <div className="text-xl font-black uppercase italic text-white">
                  {mode === "attendance" ? "Attendance Scan" : "Food Distribution"}
                </div>
              </div>
            </div>
            <div className="flex p-1 rounded-xl border border-white/10 w-full sm:w-auto" style={{ background: "rgba(255,255,255,0.03)" }}>
              <button onClick={() => setMode("attendance")}
                className={cn("flex-1 sm:flex-none px-6 py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                  mode === "attendance" ? "bg-neon-cyan text-black" : "text-white/40 hover:text-white")}>
                ATTENDANCE
              </button>
              <button onClick={() => setMode("food")}
                className={cn("flex-1 sm:flex-none px-6 py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                  mode === "food" ? "bg-neon-yellow text-black" : "text-white/40 hover:text-white")}>
                FOOD
              </button>
            </div>
          </div>

          {/* Tab Bar */}
          <div className="hacker-card flex items-center justify-around gap-1 p-1">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn("flex-1 flex flex-col items-center justify-center gap-1.5 py-3 rounded-lg transition-all",
                  tab === t.id ? "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20" : "text-white/20 hover:text-white/40")}>
                <t.icon className="w-5 h-5" />
                <span className="text-[9px] font-bold uppercase tracking-widest">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard label="Total Registered" value={stats.total} icon={Users} color="cyan" subValue="Imported from CSV" />
          
          <div className="hacker-card p-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-16 h-16 bg-neon-green/5 rounded-bl-full -z-10 transition-transform group-hover:scale-150" />
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 rounded-lg bg-neon-green/10 text-neon-green">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="text-3xl font-black text-white">{stats.checkedIn}</div>
            </div>
            <div className="text-sm font-bold text-white/80 mb-1">Checked In (Unique)</div>
            <div className="text-[10px] text-white/30 font-mono uppercase tracking-widest">
              Total unique attendees
            </div>
          </div>
          
          <div className="hacker-card p-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-16 h-16 bg-neon-yellow/5 rounded-bl-full -z-10 transition-transform group-hover:scale-150" />
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 rounded-lg bg-neon-yellow/10 text-neon-yellow">
                <Utensils className="w-5 h-5" />
              </div>
              <div className="text-3xl font-black text-white">{stats.foodServed}</div>
            </div>
            <div className="text-sm font-bold text-white/80 mb-1">Total Meals Served</div>
            <div className="text-[10px] text-white/30 font-mono uppercase tracking-widest">
              Across all slots
            </div>
          </div>

          <StatsCard label="Remaining (Unique)" value={stats.total - stats.checkedIn} icon={Power} color="pink"
            subValue="Yet to arrive" />
        </div>

        {/* Main Content + Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="hacker-card min-h-[480px] flex flex-col">
              <div className="flex items-center gap-2 mb-6 pb-4 border-b border-white/5 text-white/30">
                <Zap className="w-4 h-4 text-neon-cyan" />
                <span className="text-xs uppercase font-mono tracking-widest">
                  Module: <span className="text-neon-cyan">{tab}</span>
                </span>
              </div>
              <div className="flex-1 flex flex-col">
                {tab === "scanner" && <Scanner mode={mode} />}
                {tab === "manual" && <ManualSearch mode={mode} />}
                {tab === "upload" && <CSVUpload onComplete={refreshStats} />}
                {tab === "qrs" && <QRGenerator />}
              </div>
            </div>
          </div>
          <div className="lg:col-span-1">
            <ActivityFeed />
          </div>
        </div>

      </div>
    </main>
  );
}
