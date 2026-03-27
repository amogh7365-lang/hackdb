import { db } from "../lib/firebase";
import { collection, doc, setDoc, Timestamp } from "firebase/firestore";

const mockParticipants = [
  {
    userId: "user_001",
    name: "Alice Hacker",
    email: "alice@example.com",
    teamId: "team_alpha",
    attendance: false,
    foodTaken: false,
    checkInTime: null,
    foodTime: null,
  },
  {
    userId: "user_002",
    name: "Bob Coder",
    email: "bob@example.com",
    teamId: "team_alpha",
    attendance: false,
    foodTaken: false,
    checkInTime: null,
    foodTime: null,
  },
  {
    userId: "user_003",
    name: "Charlie Dev",
    email: "charlie@example.com",
    teamId: "team_beta",
    attendance: false,
    foodTaken: false,
    checkInTime: null,
    foodTime: null,
  },
];

const mockTeams = [
  {
    teamId: "team_alpha",
    teamName: "Alpha Cyber",
    members: ["user_001", "user_002"],
  },
  {
    teamId: "team_beta",
    teamName: "Beta Blasters",
    members: ["user_003"],
  },
];

async function seedData() {
  console.log("🌱 Seeding Firestore...");

  // Seed Participants
  for (const p of mockParticipants) {
    await setDoc(doc(collection(db, "participants"), p.userId), p);
    console.log(`✅ Seeded participant: ${p.name}`);
  }

  // Seed Teams
  for (const t of mockTeams) {
    await setDoc(doc(collection(db, "teams"), t.teamId), t);
    console.log(`✅ Seeded team: ${t.teamName}`);
  }

  console.log("✨ Seeding complete!");
}

seedData().catch(console.error);
