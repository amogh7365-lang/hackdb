import QRCode from "qrcode";
import fs from "fs";
import path from "path";

/**
 * Generates QR codes for a list of participants.
 * Each QR code encodes only the userId.
 */
async function generateQRCodes(participants: { userId: string; name: string }[]) {
  const outputDir = path.join(process.cwd(), "public", "qrcodes");

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  for (const participant of participants) {
    const fileName = `${participant.userId}.png`;
    const filePath = path.join(outputDir, fileName);

    const data = JSON.stringify({ userId: participant.userId });

    try {
      await QRCode.toFile(filePath, data, {
        color: {
          dark: "#00f3ff", // Neon Cyan
          light: "#050505", // Hacker BG
        },
        width: 512,
        margin: 2,
      });
      console.log(`✅ Generated QR for ${participant.name}: ${fileName}`);
    } catch (err) {
      console.error(`❌ Error generating QR for ${participant.userId}:`, err);
    }
  }
}

// Example usage
const mockParticipants = [
  { userId: "user_001", name: "Alice Hacker" },
  { userId: "user_002", name: "Bob Coder" },
  { userId: "user_003", name: "Charlie Dev" },
];

generateQRCodes(mockParticipants).then(() => {
  console.log("All QR codes generated in /public/qrcodes");
});
