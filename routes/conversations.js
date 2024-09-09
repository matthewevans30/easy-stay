const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");

const router = express.Router();

// The host's conversations, each with its latest message, for the inbox view.
// Pass ?propertyId= to see one property's conversations only.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;

    const stays = await db.stay.findMany({
      where: { hostId: req.hostId, propertyId },
      select: {
        id: true,
        guestName: true,
        conversation: {
          select: {
            id: true,
            messages: {
              orderBy: { dateSent: "desc" },
              take: 1,
              select: { content: true, dateSent: true },
            },
          },
        },
      },
    });

    res.json(
      stays.map((stay) => {
        const lastMessage = stay.conversation?.messages[0];
        return {
          stayId: stay.id,
          guestName: stay.guestName,
          conversationId: stay.conversation?.id ?? null,
          lastMessage: lastMessage?.content ?? null,
          lastMessageDate: lastMessage?.dateSent ?? null,
        };
      })
    );
  })
);

router.get(
  "/:id/messages",
  asyncHandler(async (req, res) => {
    const conversation = await db.conversation.findFirst({
      where: { id: Number(req.params.id), stay: { hostId: req.hostId } },
    });
    if (!conversation) return res.status(404).json({ error: "Conversation not found" });

    const messages = await db.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { dateSent: "asc" },
      select: { role: true, content: true, dateSent: true, status: true },
    });
    res.json(messages);
  })
);

module.exports = router;
