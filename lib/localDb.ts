/**
 * Local Database - localStorage-based implementation
 * Replaces Firebase Firestore entirely. Works 100% offline.
 * Supports per-slot attendance and food tracking.
 */

import { Participant, ScanResult, ScanMode } from "./types";
import { getActiveSlot, getSlotById, ATTENDANCE_SLOTS, FOOD_SLOTS } from "./eventSchedule";

const KEYS = {
  PARTICIPANTS: "hackcheck_participants",
  ACTIVITY: "hackcheck_activity",
};

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ActivityEntry {
  id: string;
  name: string;
  mode: ScanMode;
  success: boolean;
  message: string;
  slotId?: string;
  slotLabel?: string;
  timestamp: number;
}

export interface Stats {
  total: number;
  totalCheckedIn: number;
  totalFoodServed: number;
  slotStats: Record<string, number>; // slotId -> count of participants marked
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function readParticipants(): Record<string, Participant> {
  try {
    const raw = localStorage.getItem(KEYS.PARTICIPANTS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeParticipants(data: Record<string, Participant>) {
  localStorage.setItem(KEYS.PARTICIPANTS, JSON.stringify(data));
  window.dispatchEvent(new Event("hackcheck:participants-changed"));
}

function readActivity(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVITY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// ─── Participants ─────────────────────────────────────────────────────────────

export function getAllParticipants(): Participant[] {
  return Object.values(readParticipants()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export function getParticipantById(userId: string): Participant | null {
  return readParticipants()[userId] ?? null;
}

export function setParticipants(participants: Participant[]) {
  const existing = readParticipants();
  const map: Record<string, Participant> = {};
  participants.forEach((p) => {
    const ex = existing[p.userId];
    map[p.userId] = {
      ...p,
      // Preserve any existing check-in data
      attendance: ex?.attendance ?? false,
      foodTaken: ex?.foodTaken ?? false,
      checkInTime: ex?.checkInTime ?? null,
      foodTime: ex?.foodTime ?? null,
      attendanceSlots: ex?.attendanceSlots ?? {},
      foodSlots: ex?.foodSlots ?? {},
    };
  });
  writeParticipants(map);
}

export function searchParticipants(term: string): Participant[] {
  const lower = term.toLowerCase();
  return getAllParticipants().filter(
    (p) =>
      p.name.toLowerCase().includes(lower) ||
      p.email.toLowerCase().includes(lower) ||
      p.userId.toLowerCase().includes(lower)
  );
}

// ─── Activity Feed ────────────────────────────────────────────────────────────

export function logActivity(entry: Omit<ActivityEntry, "id" | "timestamp">) {
  const activities = readActivity();
  const newEntry: ActivityEntry = {
    ...entry,
    id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    timestamp: Date.now(),
  };
  const updated = [newEntry, ...activities].slice(0, 100);
  localStorage.setItem(KEYS.ACTIVITY, JSON.stringify(updated));
  window.dispatchEvent(new Event("hackcheck:activity-changed"));
}

export function getRecentActivity(limit = 20): ActivityEntry[] {
  return readActivity().slice(0, limit);
}

// ─── Stats ───────────────────────────────────────────────────────────────────

export function getStats(): Stats {
  const all = Object.values(readParticipants());
  const slotStats: Record<string, number> = {};

  for (const slot of [...ATTENDANCE_SLOTS, ...FOOD_SLOTS]) {
    const count = all.filter(p => {
      const map = slot.type === "attendance" ? p.attendanceSlots : p.foodSlots;
      return map?.[slot.id] === true;
    }).length;
    slotStats[slot.id] = count;
  }

  return {
    total: all.length,
    totalCheckedIn: all.filter((p) => p.attendance).length,
    totalFoodServed: all.filter((p) => p.foodTaken).length,
    slotStats,
  };
}

// ─── Slot-aware Check-in ──────────────────────────────────────────────────────

/**
 * Process a check-in for the currently active slot.
 * Falls back to the last slot if no active slot is found.
 * Can override slotId manually (for manual marking UI).
 */
export function processCheckIn(
  userId: string,
  mode: ScanMode,
  overrideSlotId?: string
): ScanResult {
  const data = readParticipants();
  const participant = data[userId];

  if (!participant) {
    return { success: false, message: "Participant NOT FOUND in database" };
  }

  // Determine active slot
  const activeSlot = overrideSlotId
    ? getSlotById(overrideSlotId)
    : getActiveSlot(mode);

  if (!activeSlot && !overrideSlotId) {
    // No active slot — allow override from manual search, block from scanner
    return {
      success: false,
      message: "No active slot right now. Check the schedule.",
    };
  }

  const slotId = activeSlot?.id ?? overrideSlotId!;
  const slotLabel = activeSlot?.label ?? getSlotById(overrideSlotId!)?.label ?? slotId;

  if (mode === "attendance") {
    const slots = participant.attendanceSlots ?? {};
    if (slots[slotId]) {
      return {
        success: false,
        message: `Already checked in for "${slotLabel}"`,
        participant,
        slotLabel,
      };
    }
    const updated: Participant = {
      ...participant,
      attendance: true,
      attendanceSlots: { ...slots, [slotId]: true },
      checkInTime: { toDate: () => new Date() } as any,
    };
    data[userId] = updated;
    writeParticipants(data);
    logActivity({
      name: participant.name,
      mode,
      success: true,
      message: `Checked in — ${slotLabel}`,
      slotId,
      slotLabel,
    });
    return {
      success: true,
      message: `Checked in: ${slotLabel} ✅`,
      participant: updated,
      slotLabel,
    };
  }

  if (mode === "food") {
    const slots = participant.foodSlots ?? {};
    if (slots[slotId]) {
      return {
        success: false,
        message: `Food already served for "${slotLabel}"`,
        participant,
        slotLabel,
      };
    }
    const updated: Participant = {
      ...participant,
      foodTaken: true,
      foodSlots: { ...slots, [slotId]: true },
      foodTime: { toDate: () => new Date() } as any,
    };
    data[userId] = updated;
    writeParticipants(data);
    logActivity({
      name: participant.name,
      mode,
      success: true,
      message: `Food served — ${slotLabel}`,
      slotId,
      slotLabel,
    });
    return {
      success: true,
      message: `Food served: ${slotLabel} 🍕`,
      participant: updated,
      slotLabel,
    };
  }

  return { success: false, message: "Invalid mode" };
}

// ─── Listeners ───────────────────────────────────────────────────────────────

export function onParticipantsChange(cb: (participants: Participant[]) => void): () => void {
  const handler = () => cb(getAllParticipants());
  window.addEventListener("hackcheck:participants-changed", handler);
  return () => window.removeEventListener("hackcheck:participants-changed", handler);
}

export function onActivityChange(cb: (feed: ActivityEntry[]) => void): () => void {
  const handler = () => cb(getRecentActivity());
  window.addEventListener("hackcheck:activity-changed", handler);
  return () => window.removeEventListener("hackcheck:activity-changed", handler);
}

// ─── Export / Clear ──────────────────────────────────────────────────────────

export function exportCSV(): string {
  const participants = getAllParticipants();
  const attendanceSlotIds = ATTENDANCE_SLOTS.map(s => s.id);
  const foodSlotIds = FOOD_SLOTS.map(s => s.id);
  const headers = [
    "userId", "name", "email", "teamId",
    ...attendanceSlotIds.map(id => `Att_${id}`),
    ...foodSlotIds.map(id => `Food_${id}`),
  ];
  const rows = participants.map((p) => [
    p.userId,
    `"${p.name}"`,
    p.email,
    p.teamId,
    ...attendanceSlotIds.map(id => p.attendanceSlots?.[id] ? "YES" : "NO"),
    ...foodSlotIds.map(id => p.foodSlots?.[id] ? "YES" : "NO"),
  ]);
  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function clearDatabase() {
  localStorage.removeItem(KEYS.PARTICIPANTS);
  localStorage.removeItem(KEYS.ACTIVITY);
  window.dispatchEvent(new Event("hackcheck:participants-changed"));
}
