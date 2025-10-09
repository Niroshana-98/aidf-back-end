interface BookingConfirmationData {
  userName: string;
  hotelName: string;
  hotelLocation: string;
  hotelImage: string;
  checkIn: string;
  checkOut: string;
  roomNumber: number;
  guests: number;
  nights: number;
  totalAmount: number;
  bookingId: string;
  bookingDate: string;
}

export function getBookingConfirmationTemplate(data: BookingConfirmationData): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Confirmation</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 30px;
      text-align: center;
    }
    .success-icon {
      width: 80px;
      height: 80px;
      background: #ffffff;
      border-radius: 50%;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: scaleIn 0.5s ease-out;
    }
    @keyframes scaleIn {
      0% { transform: scale(0); }
      50% { transform: scale(1.1); }
      100% { transform: scale(1); }
    }
    .checkmark {
      width: 40px;
      height: 40px;
      border: 4px solid #10b981;
      border-radius: 50%;
      position: relative;
    }
    .checkmark::after {
      content: '';
      position: absolute;
      left: 8px;
      top: 3px;
      width: 12px;
      height: 20px;
      border: solid #10b981;
      border-width: 0 4px 4px 0;
      transform: rotate(45deg);
    }
    .header h1 {
      color: #ffffff;
      font-size: 28px;
      margin-bottom: 10px;
    }
    .header p {
      color: rgba(255,255,255,0.9);
      font-size: 16px;
    }
    .content {
      padding: 40px 30px;
    }
    .greeting {
      font-size: 18px;
      color: #1f2937;
      margin-bottom: 20px;
    }
    .hotel-card {
      background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
      border-radius: 12px;
      overflow: hidden;
      margin: 30px 0;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .hotel-image {
      width: 100%;
      height: 200px;
      object-fit: cover;
    }
    .hotel-info {
      padding: 20px;
    }
    .hotel-name {
      font-size: 24px;
      font-weight: bold;
      color: #1f2937;
      margin-bottom: 8px;
    }
    .hotel-location {
      color: #6b7280;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
      margin: 30px 0;
    }
    .detail-item {
      background: #f9fafb;
      padding: 20px;
      border-radius: 10px;
      border-left: 4px solid #667eea;
    }
    .detail-label {
      color: #6b7280;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 5px;
    }
    .detail-value {
      color: #1f2937;
      font-size: 16px;
      font-weight: 600;
    }
    .detail-icon {
      display: inline-block;
      margin-right: 8px;
      font-size: 18px;
    }
    .total-section {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 25px;
      border-radius: 12px;
      margin: 30px 0;
      text-align: center;
    }
    .total-label {
      font-size: 14px;
      opacity: 0.9;
      margin-bottom: 5px;
    }
    .total-amount {
      font-size: 36px;
      font-weight: bold;
    }
    .booking-id {
      background: #fef3c7;
      border: 2px dashed #f59e0b;
      padding: 15px;
      border-radius: 8px;
      text-align: center;
      margin: 20px 0;
    }
    .booking-id-label {
      font-size: 12px;
      color: #92400e;
      margin-bottom: 5px;
    }
    .booking-id-value {
      font-family: 'Courier New', monospace;
      font-size: 16px;
      font-weight: bold;
      color: #78350f;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 16px 40px;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
      margin: 20px 0;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
      transition: transform 0.2s;
    }
    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
    }
    .info-box {
      background: #ecfdf5;
      border-left: 4px solid #10b981;
      padding: 20px;
      border-radius: 8px;
      margin: 30px 0;
    }
    .info-box h3 {
      color: #065f46;
      font-size: 16px;
      margin-bottom: 10px;
    }
    .info-box p {
      color: #047857;
      font-size: 14px;
      line-height: 1.6;
    }
    .footer {
      background: #f9fafb;
      padding: 30px;
      text-align: center;
      color: #6b7280;
      font-size: 14px;
    }
    .footer-links {
      margin: 15px 0;
    }
    .footer-links a {
      color: #667eea;
      text-decoration: none;
      margin: 0 10px;
    }
    .social-icons {
      margin: 20px 0;
    }
    .social-icon {
      display: inline-block;
      width: 40px;
      height: 40px;
      background: #667eea;
      color: white;
      border-radius: 50%;
      line-height: 40px;
      margin: 0 5px;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <!-- Header -->
    <div class="header">
      <div class="success-icon">
        <div class="checkmark"></div>
      </div>
      <h1>🎉 Booking Confirmed!</h1>
      <p>Your reservation has been successfully confirmed</p>
    </div>

    <!-- Content -->
    <div class="content">
      <p class="greeting">Hi ${data.userName},</p>
      <p style="color: #4b5563; line-height: 1.6; margin-bottom: 20px;">
        Great news! Your hotel booking has been confirmed and payment has been received. We can't wait to welcome you!
      </p>

      <!-- Hotel Card -->
      <div class="hotel-card">
        <img src="${data.hotelImage}" alt="${data.hotelName}" class="hotel-image">
        <div class="hotel-info">
          <h2 class="hotel-name">${data.hotelName}</h2>
          <p class="hotel-location">
            <span class="detail-icon">📍</span> ${data.hotelLocation}
          </p>
        </div>
      </div>

      <!-- Booking Details -->
      <div class="details-grid">
        <div class="detail-item">
          <div class="detail-label">Check-In</div>
          <div class="detail-value">
            <span class="detail-icon">📅</span> ${data.checkIn}
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Check-Out</div>
          <div class="detail-value">
            <span class="detail-icon">📅</span> ${data.checkOut}
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Room Number</div>
          <div class="detail-value">
            <span class="detail-icon">🚪</span> ${data.roomNumber}
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Guests</div>
          <div class="detail-value">
            <span class="detail-icon">👥</span> ${data.guests} ${data.guests === 1 ? 'Guest' : 'Guests'}
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Duration</div>
          <div class="detail-value">
            <span class="detail-icon">🌙</span> ${data.nights} ${data.nights === 1 ? 'Night' : 'Nights'}
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Booking Date</div>
          <div class="detail-value">
            <span class="detail-icon">📆</span> ${data.bookingDate}
          </div>
        </div>
      </div>

      <!-- Total Amount -->
      <div class="total-section">
        <div class="total-label">Total Amount Paid</div>
        <div class="total-amount">$${data.totalAmount.toFixed(2)}</div>
        <p style="margin-top: 10px; opacity: 0.9; font-size: 14px;">✓ Payment Successful</p>
      </div>

      <!-- Booking ID -->
      <div class="booking-id">
        <div class="booking-id-label">BOOKING ID</div>
        <div class="booking-id-value">${data.bookingId}</div>
      </div>

      <!-- Important Info -->
      <div class="info-box">
        <h3>📋 Important Information</h3>
        <p>
          • Check-in time: 3:00 PM<br>
          • Check-out time: 11:00 AM<br>
          • Please bring a valid ID and this confirmation email<br>
          • Early check-in subject to availability
        </p>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center;">
        <a href="${process.env.FRONTEND_URL}/profile" class="cta-button">
          View My Bookings
        </a>
      </div>

      <p style="color: #6b7280; font-size: 14px; margin-top: 30px; text-align: center;">
        Need to make changes? Contact us at support@hotelbooking.com
      </p>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p style="font-weight: 600; color: #1f2937; margin-bottom: 10px;">Hotel Booking System</p>
      <p>Making your travel dreams come true ✈️</p>
      
      <div class="footer-links">
        <a href="${process.env.FRONTEND_URL}">Home</a> |
        <a href="${process.env.FRONTEND_URL}/profile">My Bookings</a> |
        <a href="#">Support</a> |
        <a href="#">Terms</a>
      </div>

      <div class="social-icons">
        <a href="#" class="social-icon">f</a>
        <a href="#" class="social-icon">𝕏</a>
        <a href="#" class="social-icon">in</a>
      </div>

      <p style="font-size: 12px; margin-top: 20px;">
        © 2025 Hotel Booking System. All rights reserved.<br>
        You're receiving this email because you made a booking with us.
      </p>
    </div>
  </div>
</body>
</html>
  `;
}