// test-brevo.ts
// Run this file separately to test if Brevo is working
import * as brevo from "@getbrevo/brevo";
import dotenv from "dotenv";

dotenv.config();

async function testBrevoConnection() {
  console.log("🔍 Testing Brevo Configuration...\n");

  // Check API Key
  const apiKey = process.env.BREVO_API_KEY;
  console.log("1. API Key exists:", apiKey ? "✅ YES" : "❌ NO");
  console.log("   API Key (first 10 chars):", apiKey ? apiKey.substring(0, 10) + "..." : "NOT SET");

  if (!apiKey) {
    console.error("\n❌ BREVO_API_KEY is not set in .env file");
    console.log("\nTo fix:");
    console.log("1. Go to https://app.brevo.com/settings/keys/api");
    console.log("2. Create a new API key");
    console.log("3. Add to .env: BREVO_API_KEY=xkeysib-...");
    return;
  }

  // Initialize API
  const apiInstance = new brevo.TransactionalEmailsApi();
  apiInstance.setApiKey(
    brevo.TransactionalEmailsApiApiKeys.apiKey,
    apiKey
  );

  console.log("\n2. Attempting to send test email...");

  const testEmail = {
    sender: {
      name: "Test Sender",
      email: process.env.SENDER_EMAIL || "test@example.com",
    },
    to: [
      {
        email: "desilva.niroshana98@gmail.com", // CHANGE THIS TO YOUR EMAIL
        name: "Test Recipient",
      },
    ],
    subject: "🧪 Brevo Test Email",
    htmlContent: `
      <html>
        <body style="font-family: Arial, sans-serif; padding: 20px;">
          <h1 style="color: #667eea;">✅ Brevo is Working!</h1>
          <p>If you received this email, your Brevo configuration is correct.</p>
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
        </body>
      </html>
    `,
  };

  try {
    const response = await apiInstance.sendTransacEmail(testEmail);
    console.log("✅ Email sent successfully!");
    //console.log("   Message ID:", response.messageId);
    console.log("\n📧 Check your inbox (including spam folder)");
  } catch (error: any) {
    console.error("\n❌ Failed to send email");
    console.error("Error code:", error.statusCode || error.code);
    console.error("Error message:", error.message);
    
    if (error.response?.body) {
      console.error("Response body:", JSON.stringify(error.response.body, null, 2));
    }

    // Common error fixes
    console.log("\n🔧 Common fixes:");
    if (error.statusCode === 401 || error.message?.includes("unauthorized")) {
      console.log("- Your API key is invalid. Generate a new one from Brevo dashboard");
    }
    if (error.message?.includes("sender")) {
      console.log("- Verify your sender email in Brevo dashboard");
      console.log("- Go to: https://app.brevo.com/settings/senders");
    }
  }
}

// Run test
testBrevoConnection();