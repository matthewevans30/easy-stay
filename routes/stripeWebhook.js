const express = require("express");
const Stripe = require("stripe");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");
const { plans } = require("../config/plans");

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers["stripe-signature"],
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      return res.status(400).send(`Webhook signature check failed: ${err.message}`);
    }

    // The first invoice of a subscription has been paid: upgrade the host.
    if (event.type === "invoice.payment_succeeded") {
      const { userId, plan } = event.data.object.subscription_details?.metadata ?? {};
      if (userId && plans[plan]) {
        await db.user.update({
          where: { id: Number(userId) },
          data: { membershipType: "pro", propertyLimit: plans[plan].propertyLimit },
        });
      }
    }

    res.json({ received: true });
  })
);

module.exports = router;
