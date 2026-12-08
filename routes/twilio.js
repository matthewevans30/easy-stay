const express = require("express");
const twilio = require("twilio");
const asyncHandler = require("../lib/asyncHandler");
const { handleIncomingSms } = require("../services/guestMessages");
const { sendSms } = require("../services/sms");
const { logMessage } = require("../services/messageLog");

const router = express.Router();

// Twilio signs each request with the account's auth token. Without this check
// anyone could post here pretending to be a guest.
function verifyTwilioSignature(req, res, next) {
  const valid = twilio.validateRequest(
    process.env.TWILIO_AUTH_TOKEN,
    req.get("x-twilio-signature") || "",
    `${process.env.API_URL}/webhooks/twilio/incoming`,
    req.body
  );
  if (!valid) return res.status(403).send("Invalid signature");
  next();
}

// A guest sent a text.
router.post(
  "/incoming",
  express.urlencoded({ extended: false }),
  verifyTwilioSignature,
  asyncHandler(async (req, res) => {
    const { From: from, Body: body, MessageSid: sid } = req.body;

    const { reply, conversationId } = await handleIncomingSms({ from, body, sid });

    if (reply) {
      const handle = await sendSms(from, reply);
      if (conversationId) {
        await logMessage({ conversationId, role: "ASSISTANT", content: reply, handle });
      }
    }

    // The reply goes out through the API above, so Twilio is told to send nothing itself.
    res.type("text/xml").send("<Response/>");
  })
);

module.exports = router;
