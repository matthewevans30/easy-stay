const express = require("express");
const Stripe = require("stripe");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");
const { plans, EARLY_ACCESS_PROPERTY_LIMIT } = require("../config/plans");

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Starts a subscription checkout that the dashboard embeds in its own page.
// The host and plan are attached to the subscription so the webhook knows
// whom to upgrade once the payment goes through.
router.post(
  "/checkout",
  asyncHandler(async (req, res) => {
    const plan = plans[req.body.plan];
    if (!plan) return res.status(400).json({ error: "Unknown plan" });

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded",
      mode: "subscription",
      line_items: [{ price: plan.priceId, quantity: 1 }],
      automatic_tax: { enabled: true },
      return_url: `${process.env.APP_URL}/return?session_id={CHECKOUT_SESSION_ID}`,
      subscription_data: {
        metadata: { userId: String(req.hostId), plan: req.body.plan },
      },
    });
    res.json({ clientSecret: session.client_secret });
  })
);

// The page Stripe returns the host to uses this to show how the payment went.
router.get(
  "/session/:id",
  asyncHandler(async (req, res) => {
    const session = await stripe.checkout.sessions.retrieve(req.params.id);
    res.json({ status: session.status, customerEmail: session.customer_details?.email });
  })
);

router.post(
  "/redeem",
  asyncHandler(async (req, res) => {
    if (!process.env.PRO_ACCESS_CODE || req.body.accessCode !== process.env.PRO_ACCESS_CODE) {
      return res.status(403).json({ error: "Invalid access code" });
    }

    await db.user.update({
      where: { id: req.hostId },
      data: { membershipType: "pro", propertyLimit: EARLY_ACCESS_PROPERTY_LIMIT },
    });
    res.json({ membershipType: "pro", propertyLimit: EARLY_ACCESS_PROPERTY_LIMIT });
  })
);

module.exports = router;
