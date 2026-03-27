import { Timestamp } from "firebase/firestore";

export interface Participant {
  userId: string;
  name: string;
  email: string;
  teamId: string;
  // Legacy (true if any slot is marked)
  attendance: boolean;
  foodTaken: boolean;
  checkInTime: Timestamp | null;
  foodTime: Timestamp | null;
  // Slot-based tracking: slotId -> marked at this slot?
  attendanceSlots: Record<string, boolean>;
  foodSlots: Record<string, boolean>;
}

export interface Team {
  teamId: string;
  teamName: string;
  members: string[];
}

export type ScanMode = "attendance" | "food";

export interface ScanResult {
  success: boolean;
  message: string;
  participant?: Participant & { teamName?: string };
  slotLabel?: string;
}
