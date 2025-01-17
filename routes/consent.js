const express = require("express");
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
    const { phoneNumber } = req.body;
    if (!phoneNumber || typeof phoneNumber !== "string") {
      return res.status(400).json({ error: "A phone number is required" });
    }

    const existing = await db.smsConsent.findUnique({ where: { phoneNumber } });

    if (existing?.status === "consented") {
      return res.json({ status: "consented" });
    }
    if (existing?.status === "revoked") {
      return res.status(409).json({
        error: "This number has opted out. Text START to the EasyStayAI number to opt back in.",
      });
    }

    if (!existing) {
      await db.smsConsent.create({
        data: { phoneNumber, status: "waiting", optInMethod: "web" },
      });
    }
    await sendSms(phoneNumber, messages.consentRequestFromWeb);

    res.status(existing ? 200 : 201).json({ status: "waiting" });
  })
);

module.exports = router;
