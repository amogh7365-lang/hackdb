/**
 * Event Schedule Configuration
 * All times are for hackathon on May 15-16, 2026
 */

export type SlotType = "attendance" | "food";

export interface Slot {
  id: string;
  label: string;
  shortLabel: string;
  type: SlotType;
  time: Date;          // Exact scheduled time
  openMinutes: number; // Minutes before scheduled time when slot opens
  closeMinutes: number; // Minutes after scheduled time when slot closes
  day: "Day 1" | "Day 2";
  icon: string;
}

// ─── SLOT DEFINITIONS ────────────────────────────────────────────────────────
// Attendance: registration / headcount events
// Food: meal distribution events

const D1 = (h: number, m: number) => new Date(2026, 4, 15, h, m, 0); // May 15
const D2 = (h: number, m: number) => new Date(2026, 4, 16, h, m, 0); // May 16

export const ATTENDANCE_SLOTS: Slot[] = [
  {
    id: "A1",
    label: "Opening Registration",
    shortLabel: "Opening",
    type: "attendance",
    time: D1(9, 0),        // May 15, 9:00 AM (hackathon begins)
    openMinutes: 60,
    closeMinutes: 120,
    day: "Day 1",
    icon: "🚀",
  },
  {
    id: "A2",
    label: "Afternoon Check-in",
    shortLabel: "Afternoon",
    type: "attendance",
    time: D1(14, 40),      // May 15, 2:40 PM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 1",
    icon: "☀️",
  },
  {
    id: "A3",
    label: "Evening Check-in",
    shortLabel: "Evening",
    type: "attendance",
    time: D1(18, 10),      // May 15, 6:10 PM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 1",
    icon: "🌆",
  },
  {
    id: "A4",
    label: "Night Check-in",
    shortLabel: "Night",
    type: "attendance",
    time: D1(21, 40),      // May 15, 9:40 PM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 1",
    icon: "🌙",
  },
  {
    id: "A5",
    label: "Morning Check-in",
    shortLabel: "Morning",
    type: "attendance",
    time: D2(9, 10),       // May 16, 9:10 AM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 2",
    icon: "🌅",
  },
];

export const FOOD_SLOTS: Slot[] = [
  {
    id: "F1",
    label: "Lunch",
    shortLabel: "Lunch",
    type: "food",
    time: D1(13, 20),      // May 15, 1:20 PM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 1",
    icon: "🍱",
  },
  {
    id: "F2",
    label: "Snacks / Refreshments",
    shortLabel: "Snacks",
    type: "food",
    time: D1(17, 20),      // May 15, 5:20 PM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 1",
    icon: "☕",
  },
  {
    id: "F3",
    label: "Dinner",
    shortLabel: "Dinner",
    type: "food",
    time: D1(20, 20),      // May 15, 8:20 PM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 1",
    icon: "🍽️",
  },
  {
    id: "F4",
    label: "Breakfast",
    shortLabel: "Breakfast",
    type: "food",
    time: D2(7, 50),       // May 16, 7:50 AM
    openMinutes: 20,
    closeMinutes: 60,
    day: "Day 2",
    icon: "🥞",
  },
];

export const ALL_SLOTS = [...ATTENDANCE_SLOTS, ...FOOD_SLOTS];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/** Returns the currently active slot for a given type, based on current time */
export function getActiveSlot(type: SlotType, now: Date = new Date()): Slot | null {
  const slots = type === "attendance" ? ATTENDANCE_SLOTS : FOOD_SLOTS;
  const nowMs = now.getTime();

  for (const slot of slots) {
    const openMs = slot.time.getTime() - slot.openMinutes * 60_000;
    const closeMs = slot.time.getTime() + slot.closeMinutes * 60_000;
    if (nowMs >= openMs && nowMs <= closeMs) {
      return slot;
    }
  }
  return null;
}

/** Returns next upcoming slot for a given type */
export function getNextSlot(type: SlotType, now: Date = new Date()): Slot | null {
  const slots = type === "attendance" ? ATTENDANCE_SLOTS : FOOD_SLOTS;
  const nowMs = now.getTime();
  return slots.find(s => s.time.getTime() > nowMs) ?? null;
}

/** Returns all slots for a given type, with open/closed status */
export function getSlotsWithStatus(type: SlotType, now: Date = new Date()) {
  const slots = type === "attendance" ? ATTENDANCE_SLOTS : FOOD_SLOTS;
  const nowMs = now.getTime();
  return slots.map(slot => {
    const openMs = slot.time.getTime() - slot.openMinutes * 60_000;
    const closeMs = slot.time.getTime() + slot.closeMinutes * 60_000;
    const status: "upcoming" | "active" | "closed" =
      nowMs < openMs ? "upcoming" : nowMs <= closeMs ? "active" : "closed";
    return { ...slot, status };
  });
}

/** Format time as "9:00 AM" */
export function formatSlotTime(date: Date): string {
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

/** Format slot date as "May 15" */
export function formatSlotDate(date: Date): string {
  return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

/** Get a slot by ID */
export function getSlotById(id: string): Slot | undefined {
  return ALL_SLOTS.find(s => s.id === id);
}
