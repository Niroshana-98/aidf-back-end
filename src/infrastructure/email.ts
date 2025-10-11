import * as brevo from "@getbrevo/brevo";

const apiInstance = new brevo.TransactionalEmailsApi();
apiInstance.setApiKey(
  brevo.TransactionalEmailsApiApiKeys.apiKey,
  process.env.BREVO_API_KEY || ""
);

interface BookingEmailData {
  customerEmail: string;
  customerName: string;
  hotelName: string;
  hotelLocation: string;
  checkIn: Date;
  checkOut: Date;
  roomNumber: string;
  guests: number;
  totalAmount: number;
  bookingId: string;
}

export const sendBookingConfirmationEmail = async (
  data: BookingEmailData
): Promise<void> => {
  const {
    customerEmail,
    customerName,
    hotelName,
    hotelLocation,
    checkIn,
    checkOut,
    roomNumber,
    guests,
    totalAmount,
    bookingId,
  } = data;

  // Calculate nights
  const nights = Math.ceil(
    (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Format dates
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Confirmation</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f9; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: bold;">🎉 Booking Confirmed!</h1>
              <p style="color: #ffffff; margin: 10px 0 0 0; font-size: 16px; opacity: 0.95;">Your reservation has been successfully processed</p>
            </td>
          </tr>

          <!-- Booking Details -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px 0; font-size: 16px; color: #333333;">Dear ${customerName},</p>
              <p style="margin: 0 0 25px 0; font-size: 15px; color: #555555; line-height: 1.6;">
                Thank you for choosing us! We're excited to confirm your reservation. Below are your booking details:
              </p>

              <!-- Hotel Information -->
              <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin-bottom: 25px; border-radius: 8px;">
                <h2 style="margin: 0 0 8px 0; font-size: 22px; color: #333333;">${hotelName}</h2>
                <p style="margin: 0; font-size: 14px; color: #666666;">📍 ${hotelLocation}</p>
              </div>

              <!-- Booking Information Grid -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 25px;">
                <tr>
                  <td width="50%" style="padding: 15px; background-color: #e3f2fd; border-radius: 8px; vertical-align: top;">
                    <p style="margin: 0 0 5px 0; font-size: 12px; color: #1976d2; font-weight: 600; text-transform: uppercase;">Check-in</p>
                    <p style="margin: 0; font-size: 16px; color: #333333; font-weight: bold;">${formatDate(checkIn)}</p>
                    <p style="margin: 5px 0 0 0; font-size: 13px; color: #666666;">After 2:00 PM</p>
                  </td>
                  <td width="10"></td>
                  <td width="50%" style="padding: 15px; background-color: #f3e5f5; border-radius: 8px; vertical-align: top;">
                    <p style="margin: 0 0 5px 0; font-size: 12px; color: #7b1fa2; font-weight: 600; text-transform: uppercase;">Check-out</p>
                    <p style="margin: 0; font-size: 16px; color: #333333; font-weight: bold;">${formatDate(checkOut)}</p>
                    <p style="margin: 5px 0 0 0; font-size: 13px; color: #666666;">Before 11:00 AM</p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 25px;">
                <tr>
                  <td width="50%" style="padding: 15px; background-color: #e8f5e9; border-radius: 8px; vertical-align: top;">
                    <p style="margin: 0 0 5px 0; font-size: 12px; color: #388e3c; font-weight: 600; text-transform: uppercase;">Guests & Duration</p>
                    <p style="margin: 0; font-size: 16px; color: #333333; font-weight: bold;">${guests} Guest${guests > 1 ? "s" : ""}</p>
                    <p style="margin: 5px 0 0 0; font-size: 13px; color: #666666;">${nights} Night${nights > 1 ? "s" : ""}</p>
                  </td>
                  <td width="10"></td>
                  <td width="50%" style="padding: 15px; background-color: #fff3e0; border-radius: 8px; vertical-align: top;">
                    <p style="margin: 0 0 5px 0; font-size: 12px; color: #f57c00; font-weight: 600; text-transform: uppercase;">Room</p>
                    <p style="margin: 0; font-size: 16px; color: #333333; font-weight: bold;">Room ${roomNumber}</p>
                    <p style="margin: 5px 0 0 0; font-size: 13px; color: #666666;">Standard Room</p>
                  </td>
                </tr>
              </table>

              <!-- Total Amount -->
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 25px;">
                <p style="margin: 0 0 5px 0; font-size: 14px; color: #ffffff; opacity: 0.9;">Total Amount Paid</p>
                <p style="margin: 0; font-size: 36px; color: #ffffff; font-weight: bold;">$${totalAmount.toFixed(2)}</p>
              </div>

              <!-- Booking Reference -->
              <div style="background-color: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center; margin-bottom: 25px;">
                <p style="margin: 0 0 5px 0; font-size: 12px; color: #666666; text-transform: uppercase;">Booking Reference</p>
                <p style="margin: 0; font-size: 18px; color: #333333; font-weight: bold; letter-spacing: 1px;">${bookingId}</p>
              </div>

              <!-- Important Information -->
              <div style="border: 2px solid #ffd54f; background-color: #fffde7; padding: 15px; border-radius: 8px; margin-bottom: 25px;">
                <p style="margin: 0 0 10px 0; font-size: 14px; color: #f57f17; font-weight: bold;">⚠️ Important Information</p>
                <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #666666; line-height: 1.6;">
                  <li>Please bring a valid ID and this confirmation email at check-in</li>
                  <li>Early check-in and late check-out are subject to availability</li>
                  <li>Contact the hotel directly for any special requests</li>
                </ul>
              </div>

              <!-- Need Help -->
              <p style="margin: 0; font-size: 14px; color: #555555; line-height: 1.6;">
                If you have any questions or need to modify your booking, please don't hesitate to contact our support team.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e0e0e0;">
              <p style="margin: 0 0 10px 0; font-size: 16px; color: #333333; font-weight: bold;">Thank you for choosing us!</p>
              <p style="margin: 0 0 15px 0; font-size: 13px; color: #666666;">We look forward to welcoming you.</p>
              <p style="margin: 0; font-size: 12px; color: #999999;">
                © ${new Date().getFullYear()} Hotel Booking. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  const sendSmtpEmail = new brevo.SendSmtpEmail();
  sendSmtpEmail.to = [{ email: customerEmail, name: customerName }];
  sendSmtpEmail.sender = {
    email: process.env.BREVO_SENDER_EMAIL || "noreply@hotelbooking.com",
    name: process.env.BREVO_SENDER_NAME || "Hotel Booking",
  };
  sendSmtpEmail.subject = `🎉 Booking Confirmed - ${hotelName}`;
  sendSmtpEmail.htmlContent = htmlContent;

  try {
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log(`✅ Confirmation email sent to ${customerEmail}`);
  } catch (error) {
    console.error("❌ Error sending email:", error);
    throw error;
  }
};