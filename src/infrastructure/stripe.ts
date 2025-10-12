import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not defined");
}

if (!process.env.STRIPE_WEBHOOK_SECRET) {
  console.warn("⚠️ WARNING: STRIPE_WEBHOOK_SECRET is not defined");
}

// ✅ Match your Stripe webhook API version
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-09-30.clover",
  typescript: true,
});

console.log("✅ Stripe initialized (v19.1.0)");
console.log("  - API Version: 2025-09-30.clover");
console.log("  - Webhook Secret Configured:", !!process.env.STRIPE_WEBHOOK_SECRET);