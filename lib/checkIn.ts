import { db } from "./firebase";
import { doc, getDoc, updateDoc, increment, serverTimestamp, runTransaction } from "firebase/firestore";
import { ScanMode, ScanResult, Participant, Team } from "./types";

/**
 * Handles check-in logic atomically via Firestore transactions.
 * Prevents double-scans and race conditions.
 */
export async function handleScan(userId: string, mode: ScanMode): Promise<ScanResult> {
  try {
    const participantRef = doc(db, "participants", userId);
    const statsRef = doc(db, "meta", "stats");

    // First, run the atomic transaction
    const result = await runTransaction(db, async (transaction) => {
      const participantDoc = await transaction.get(participantRef);

      if (!participantDoc.exists()) {
        return { success: false, message: "Participant NOT FOUND in database", participant: undefined };
      }

      const participant = participantDoc.data() as Participant;

      if (mode === "attendance") {
        if (participant.attendance) {
          return { success: false, message: "Already Checked In!", participant };
        }
        transaction.update(participantRef, {
          attendance: true,
          checkInTime: serverTimestamp(),
        });
        transaction.update(statsRef, {
          totalCheckedIn: increment(1)
        });
        return { success: true, message: "Welcome to the Hackathon! 🚀", participant };
      }

      if (mode === "food") {
        if (participant.foodTaken) {
          return { success: false, message: "Food Already Served!", participant };
        }
        transaction.update(participantRef, {
          foodTaken: true,
          foodTime: serverTimestamp(),
        });
        transaction.update(statsRef, {
          totalFoodServed: increment(1)
        });
        return { success: true, message: "Enjoy your meal! 🍕", participant };
      }

      return { success: false, message: "Invalid scanning mode", participant: undefined };
    });

    // After the transaction, fetch team data (safe to do outside transaction)
    if (result.participant) {
      const participantWithTeam = await enrichWithTeam(result.participant);
      return { ...result, participant: participantWithTeam };
    }

    return result as ScanResult;
  } catch (err) {
    console.error("Scan Error:", err);
    return { success: false, message: "System Error. Please try again." };
  }
}

/**
 * Enriches a participant record with their team name (read outside of transaction)
 */
async function enrichWithTeam(participant: Participant): Promise<Participant & { teamName?: string }> {
  if (!participant.teamId || participant.teamId === "individual") return participant;

  try {
    const teamDoc = await getDoc(doc(db, "teams", participant.teamId));
    if (teamDoc.exists()) {
      return { ...participant, teamName: (teamDoc.data() as Team).teamName };
    }
  } catch {
    // Team fetch is non-critical, just log and continue
  }

  return participant;
}
