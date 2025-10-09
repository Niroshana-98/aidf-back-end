import { apiInstance } from "../infrastructure/brevo";
import { getBookingConfirmationTemplate } from "./emailTemplates";

interface SendBookingConfirmationEmailParams {
  userEmail: string;
  userName: string;
  hotelName: string;
  hotelLocation: string;
  hotelImage: string;
  checkIn: Date;
  checkOut: Date;
  roomNumber: number;
  guests: number;
  totalAmount: number;
  bookingId: string;
}

export async function sendBookingConfirmationEmail(
  params: SendBookingConfirmationEmailParams
): Promise<void> {
  const {
    userEmail,
    userName,
    hotelName,
    hotelLocation,
    hotelImage,
    checkIn,
    checkOut,
    roomNumber,
    guests,
    totalAmount,
    bookingId,
  } = params;

  // Calculate nights
  const nights = Math.ceil(
    (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Format dates
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Prepare template data
  const templateData = {
    userName,
    hotelName,
    hotelLocation,
    hotelImage,
    checkIn: formatDate(checkIn),
    checkOut: formatDate(checkOut),
    roomNumber,
    guests,
    nights,
    totalAmount,
    bookingId,
    bookingDate: formatDate(new Date()),
  };

  // Generate HTML content
  const htmlContent = getBookingConfirmationTemplate(templateData);

  // Prepare email
  const sendSmtpEmail = {
    sender: {
      name: "Hotel Booking System",
      email: process.env.SENDER_EMAIL || "niroshanthirimadura@gmail.com",
    },
    to: [
      {
        email: userEmail,
        name: userName,
      },
    ],
    subject: `🎉 Booking Confirmed - ${hotelName}`,
    htmlContent,
  };

  try {
    // Check if API key is configured
    if (!process.env.BREVO_API_KEY) {
      throw new Error("BREVO_API_KEY is not configured");
    }

    // Send email via Brevo
    const response = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log(`✅ Email sent successfully to ${userEmail}`, response);
    //return response;
  } catch (error: any) {
    console.error("❌ Failed to send email:", error);
    console.error("Error details:", error.response?.body || error.message);
    throw new Error(`Email sending failed: ${error.message}`);
  }
}