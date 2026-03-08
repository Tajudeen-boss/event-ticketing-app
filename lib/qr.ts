import QRCode from "qrcode";
import { v2 as cloudinary } from "cloudinary";

interface QRCodeData {
  attendeeId: string;
  eventId: string;
  email: string;
  ticketCode: string;
  timestamp: number;
}

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

// Generate QR code and upload to Cloudinary
export async function generateQRCodeUrl(
  data: QRCodeData
): Promise<string> {
  try {
    const jsonData = JSON.stringify(data);

    // Generate QR as buffer
    const qrBuffer = await QRCode.toBuffer(jsonData, {
      errorCorrectionLevel: "H",
      type: "png",
      width: 400,
      margin: 2,
    });

    // Upload to Cloudinary
    const uploadResult = await cloudinary.uploader.upload(
      `data:image/png;base64,${qrBuffer.toString("base64")}`,
      {
        folder: "event-qrcodes",
        resource_type: "image",
      }
    );

    return uploadResult.secure_url;
  } catch (error) {
    console.error("Error generating QR code:", error);
    throw new Error("Failed to generate QR code");
  }
}

// Verify QR code data
export function verifyQRCodeData(data: string): QRCodeData | null {
  try {
    const parsed = JSON.parse(data);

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