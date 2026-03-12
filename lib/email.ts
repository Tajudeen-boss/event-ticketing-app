import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export interface SendTicketEmailParams {
  attendeeEmail: string;
  attendeeName: string;
  eventName: string;
  eventDate: Date;
  ticketCode: string;
  qrCode: string;
}

export async function sendTicketEmail({
  attendeeEmail,
  attendeeName,
  eventName,
  eventDate,
  ticketCode,
  qrCode,
}: SendTicketEmailParams) {
  try {
    const formattedDate = new Date(eventDate).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const generateCalendarUrl = (eventName: string, formattedDate: string) => {
  // Parse the date - adjust format as needed
  const eventDate = new Date(formattedDate);
  const startDate = eventDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const endDate = new Date(eventDate.getTime() + 2 * 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  
  return {
    google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventName)}&dates=${startDate}/${endDate}&details=${encodeURIComponent('Your ticket code: ' + ticketCode)}`,
    ics: `data:text/calendar;charset=utf8,BEGIN:VCALENDAR%0AVERSION:2.0%0ABEGIN:VEVENT%0ADTSTART:${startDate}%0ADTEND:${endDate}%0ASUMMARY:${encodeURIComponent(eventName)}%0ADESCRIPTION:Ticket Code: ${ticketCode}%0AEND:VEVENT%0AEND:VCALENDAR`
  };
};

const calendarUrls = generateCalendarUrl(eventName, formattedDate);
const whatsappGroupLink = "https://chat.whatsapp.com/F3MGIRl2hjd1DrqecKUK6L?mode=gi_t";

const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">Your Ticket is Ready!</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Thank you for registering</p>
        </div>
        
        <div style="padding: 30px; background: #f9fafb; border: 1px solid #e5e7eb;">
          <p style="font-size: 16px; margin-bottom: 20px;">Hi ${attendeeName},</p>
          
          <p style="font-size: 14px; color: #666; margin-bottom: 30px;">
            Your payment has been verified and your ticket is now ready. Please find your QR code below.
          </p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 30px;">
            <img 
              src="${qrCode}" 
              alt="Event Ticket QR Code"
              style="width:250px;height:250px;border-radius:8px;display:block;margin:auto;"
            />
          </div>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 30px; border: 2px solid #667eea;">
            <p style="margin: 0 0 10px 0; font-size: 12px; color: #666; text-transform: uppercase;">Ticket Code</p>
            <p style="margin: 0; font-size: 24px; font-weight: bold; font-family: monospace; color: #667eea;">${ticketCode}</p>
          </div>
          
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
            <h3 style="margin: 0 0 15px 0; font-size: 14px; color: #333;">Event Details</h3>
            <p style="margin: 8px 0; font-size: 14px; color: #666;">
              <strong>Event:</strong> ${eventName}
            </p>
            <p style="margin: 8px 0; font-size: 14px; color: #666;">
              <strong>Date & Time:</strong> ${formattedDate}
            </p>
          </div>

          <!-- Add to Calendar Section -->
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 30px; border: 1px solid #e5e7eb; text-align: center;">
            <p style="margin: 0 0 15px 0; font-size: 14px; font-weight: bold; color: #333;">📅 Save the Date</p>
            <p style="margin: 0 0 15px 0; font-size: 13px; color: #666;">Add this event to your calendar so you don't miss it!</p>
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
              <!-- Google Calendar -->
              <a 
                href="${calendarUrls.google}" 
                target="_blank"
                style="display: inline-flex; align-items: center; gap: 8px; background: #4285f4; color: white; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 13px; font-weight: 600;"
              >
                <img src="https://www.gstatic.com/images/branding/product/1x/calendar_48dp.png" alt="Google Calendar" style="width: 16px; height: 16px; filter: brightness(0) invert(1);" />
                Google Calendar
              </a>
              <!-- Apple / Outlook Calendar (.ics) -->
              <a 
                href="${calendarUrls.ics}" 
                download="${eventName.replace(/\s+/g, '_')}.ics"
                style="display: inline-flex; align-items: center; gap: 8px; background: #1c1c1e; color: white; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 13px; font-weight: 600;"
              >
                📆 Apple / Outlook
              </a>
            </div>
          </div>

          <!-- WhatsApp Group Section -->
          <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 30px; border: 1px solid #bbf7d0; text-align: center;">
            <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: bold; color: #166534;">💬 Join Our WhatsApp Group</p>
            <p style="margin: 0 0 15px 0; font-size: 13px; color: #4b7c5e;">
              Stay updated with event announcements, schedule changes, and important info by joining our WhatsApp group.
            </p>
            <a 
              href="${whatsappGroupLink}" 
              target="_blank"
              style="display: inline-flex; align-items: center; gap: 8px; background: #25d366; color: white; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 14px; font-weight: 700; letter-spacing: 0.3px;"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="white">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              Join WhatsApp Group
            </a>
          </div>
          
          <div style="background: #eff6ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; margin-bottom: 30px;">
            <p style="margin: 0; font-size: 14px; color: #1e40af;">
              <strong>Important:</strong> Please bring this QR code on the day of the event for check-in. You can show it on your phone or print it out.
            </p>
          </div>
          
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions, please don't hesitate to contact us.
          </p>
          
          <p style="font-size: 14px; color: #666; margin: 15px 0 0 0;">
            Best regards,<br>
            <strong>ScanTix Team</strong>
          </p>
        </div>
        
        <div style="padding: 20px; background: #f3f4f6; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666;">
          <p style="margin: 0;">© 2024 Event Ticketing System. All rights reserved.</p>
        </div>
      </div>
    `;

    const response = await resend.emails.send({
      from: "tajudeenabdullah026@invotrk.com",
      to: attendeeEmail,
      subject: `Your Ticket for ${eventName} is Ready!`,
      html,
    });

    return response;
  } catch (error) {
    console.error("Failed to send email:", error);
    throw error;
  }
}

export async function sendRejectionEmail(
  attendeeEmail: string,
  attendeeName: string,
  eventName: string,
  reason?: string,
) {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #fee2e2; color: #991b1b; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">Payment Verification Status</h1>
        </div>
        
        <div style="padding: 30px; background: #f9fafb; border: 1px solid #e5e7eb;">
          <p style="font-size: 16px; margin-bottom: 20px;">Hi ${attendeeName},</p>
          
          <p style="font-size: 14px; color: #666; margin-bottom: 20px;">
            We are unable to verify your payment for <strong>${eventName}</strong>.
          </p>
          
          ${
            reason
              ? `<div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #f59e0b;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
              <strong>Reason:</strong> ${reason}
            </p>
          </div>`
              : ""
          }
          
          <p style="font-size: 14px; color: #666; margin-bottom: 20px;">
            Please contact us at support@example.com to resolve this issue and complete your registration.
          </p>
          
          <p style="font-size: 14px; color: #666;">
            Best regards,<br>
            <strong>ScanTix Team</strong>
          </p>
        </div>
        
        <div style="padding: 20px; background: #f3f4f6; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; color: #666;">
          <p style="margin: 0;">© 2024 Event Ticketing System. All rights reserved.</p>
        </div>
      </div>
    `;

    const response = await resend.emails.send({
      from: "tajudeenabdullah026@invotrk.com",
      to: attendeeEmail,
      subject: `Payment Verification - ${eventName}`,
      html,
    });

    return response;
  } catch (error) {
    console.error("Failed to send rejection email:", error);
    throw error;
  }
}
