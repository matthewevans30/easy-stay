const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const { handleIncomingSms } = require("../services/guestMessages");
const { sendSms } = require("../services/sms");
const { logMessage } = require("../services/messageLog");

const router = express.Router();

// A guest sent a text.
router.post(
  "/incoming",
  express.urlencoded({ extended: false }),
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
