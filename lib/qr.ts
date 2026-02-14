import QRCode from "qrcode";

interface QRCodeData {
  attendeeId: string;
  eventId: string;
  email: string;
  ticketCode: string;
  timestamp: number;
}

// Generate QR code as data URL
export async function generateQRCodeDataUrl(
  data: QRCodeData
): Promise<string> {
  try {
    const jsonData = JSON.stringify(data);
    const qrCode = await QRCode.toDataURL(jsonData, {
      errorCorrectionLevel: "H",
      type: "image/png",
      quality: 0.95,
      margin: 1,
      width: 300,
    });
    return qrCode;
  } catch (error) {
    console.error("[v0] Error generating QR code:", error);
    throw new Error("Failed to generate QR code");
  }
}

// Verify QR code data
export function verifyQRCodeData(data: string): QRCodeData | null {
  try {
    const parsed = JSON.parse(data);
    // Validate structure
    if (
      !parsed.attendeeId ||
      !parsed.eventId ||
      !parsed.email ||
      !parsed.ticketCode
    ) {
      return null;
    }
    return parsed as QRCodeData;
  } catch {
    return null;
  }
}
