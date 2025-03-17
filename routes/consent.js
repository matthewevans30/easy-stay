const express = require("express");
const jwt = require("jsonwebtoken");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");
const { sendSms } = require("../services/sms");
const messages = require("../config/messages");

const router = express.Router();

// The web opt-in form. Giving a number here is only the first half: the guest
// is texted and must reply YES before anything else is sent to them.
router.post(
  "/opt-in",
  asyncHandler(async (req, res) => {
    const { phoneNumber, token } = req.body;
    if (!phoneNumber || typeof phoneNumber !== "string") {
      return res.status(400).json({ error: "A phone number is required" });
    }

    // The form is reached through a property's opt-in link, which carries a signed token.
    let propertyId;
    try {
      ({ propertyId } = jwt.verify(token, process.env.OPT_IN_SECRET));
    } catch {
      return res.status(400).json({ error: "This opt-in link is not valid" });
    }

    const existing = await db.smsConsent.findUnique({ where: { phoneNumber } });

    if (existing?.status === "consented" && existing.propertyId === propertyId) {
      return res.json({ status: "consented" });
    }
    if (existing?.status === "revoked") {
      return res.status(409).json({
        error: "This number has opted out. Text START to the EasyStayAI number to opt back in.",
      });
    }

    // A returning guest opting in for a different property is asked again.
    const data = { propertyId, status: "waiting", optInMethod: "web" };
    await db.smsConsent.upsert({
      where: { phoneNumber },
      update: data,
      create: { phoneNumber, ...data },
    });
    await sendSms(phoneNumber, messages.consentRequestFromWeb);

    res.status(existing ? 200 : 201).json({ status: "waiting" });
  })
);

module.exports = router;
