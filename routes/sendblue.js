const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");
const assistant = require("../services/assistant");
const sendblue = require("../services/sendblue");
const { logMessage, findStayByPhone } = require("../services/messageLog");

const router = express.Router();

// Sendblue does not sign its webhooks, so the URLs registered with it carry a
// key that only it and this server know.
router.use((req, res, next) => {
  if (req.query.key !== process.env.SENDBLUE_WEBHOOK_KEY) {
    return res.status(403).json({ error: "Invalid key" });
  }
  next();
});

// A guest sent an iMessage.
router.post(
  "/incoming",
  asyncHandler(async (req, res) => {
    const { number, content, date_sent, message_handle } = req.body;

    const stay = await findStayByPhone(number);
    if (!stay?.conversation || !stay.assistantId) {
      return res.status(404).json({ error: "No stay found for this number" });
    }
    const { id: conversationId, threadId } = stay.conversation;

    // Not awaited: the bubble is a nicety and must not hold up the answer.
    sendblue.sendTypingIndicator(number).catch(() => {});

    await logMessage({
      conversationId,
      role: "GUEST",
      content,
      handle: message_handle,
      sentAt: date_sent,
    });

    const reply = await assistant.ask(threadId, stay.assistantId, content);
    const sent = await sendblue.sendMessage(number, reply);

    await logMessage({
      conversationId,
      role: "ASSISTANT",
      content: reply,
      handle: sent.message_handle,
      sentAt: sent.date_sent,
    });

    res.json({ received: true });
  })
);

// Sendblue reports a message as sent, delivered or failed.
router.post(
  "/status",
  asyncHandler(async (req, res) => {
    const { message_handle, status } = req.body;

    const { count } = await db.message.updateMany({
      where: { messageHandle: message_handle },
      data: { status },
    });
    if (count === 0) return res.status(404).json({ error: "Message not found" });

    res.json({ received: true });
  })
);

module.exports = router;
