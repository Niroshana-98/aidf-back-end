// test-webhook-signature.ts
import "dotenv/config";
import { stripe } from "./infrastructure/stripe";

const testWebhookSignature = async () => {
  try {
    console.log("Testing Stripe v19.1.0 webhook signature...\n");

    // Create a mock payload
    const payload = JSON.stringify({
      id: "evt_test_webhook",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_123",
          payment_status: "paid",
        },
      },
    });

    // Generate test signature
    const secret = process.env.STRIPE_WEBHOOK_SECRET!;
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = stripe.webhooks.generateTestHeaderString({
      payload,
      secret,
    });

    console.log("✅ Test payload created");
    console.log("✅ Test signature generated");

    // Try to construct event (this is what your webhook does)
    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      secret
    );

    console.log("✅ Event constructed successfully");
    console.log("   Event type:", event.type);
    console.log("   Event ID:", event.id);
    console.log("\n✅ All webhook signature tests passed!");
  } catch (error: any) {
    console.error("❌ Webhook signature test failed:");
    console.error("   Error:", error.message);
    console.error("\n⚠️ This is the same error your webhook will encounter!");
  }
};

testWebhookSignature();