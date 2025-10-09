"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBookingConfirmationEmail = sendBookingConfirmationEmail;
const brevo_1 = require("../infrastructure/brevo");
const emailTemplates_1 = require("./emailTemplates");
async function sendBookingConfirmationEmail(params) {
    const { userEmail, userName, hotelName, hotelLocation, hotelImage, checkIn, checkOut, roomNumber, guests, totalAmount, bookingId, } = params;
    // Calculate nights
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    // Format dates
    const formatDate = (date) => {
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
    const htmlContent = (0, emailTemplates_1.getBookingConfirmationTemplate)(templateData);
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
        const response = await brevo_1.apiInstance.sendTransacEmail(sendSmtpEmail);
        console.log(`✅ Email sent successfully to ${userEmail}`, response);
        //return response;
    }
    catch (error) {
        console.error("❌ Failed to send email:", error);
        console.error("Error details:", error.response?.body || error.message);
        throw new Error(`Email sending failed: ${error.message}`);
    }
}
//# sourceMappingURL=emailService.js.map