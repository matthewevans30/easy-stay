const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");
const assistant = require("../services/assistant");
const { scheduleMessage, cancelMessage } = require("../lib/queue");
const messages = require("../config/messages");

const router = express.Router();

const fullAddress = (property) =>
  [property.streetAddress, property.city, property.state, property.zipcode]
    .filter(Boolean)
    .join(", ");

// Finds a stay only if it belongs to this host.
function findOwned(hostId, stayId) {
  return db.stay.findFirst({
    where: { id: Number(stayId), hostId },
    include: { conversation: true, property: true },
  });
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
    const stays = await db.stay.findMany({
      where: { hostId: req.hostId, propertyId },
      orderBy: { startDate: "asc" },
    });
    res.json(stays);
  })
);

// Registering a stay sets up everything the guest's conversation needs: an
// assistant briefed on the property and the guest, a thread to hold the
// conversation, and the welcome message scheduled for `initialContactDate`.
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { propertyId, guestName, phoneNumber, startDate, endDate, initialContactDate, additionalInfo } = req.body;
    if (!propertyId || !guestName || !phoneNumber || !startDate || !endDate) {
      return res.status(400).json({
        error: "propertyId, guestName, phoneNumber, startDate and endDate are required",
      });
    }

    const property = await db.property.findFirst({
      where: { id: Number(propertyId), userId: req.hostId },
      include: { user: true },
    });
    if (!property) return res.status(404).json({ error: "Property not found" });

    const assistantId = await assistant.createAssistant({
      propertyName: property.name,
      propertyAddress: fullAddress(property),
      hostName: property.user.username,
      guestName,
      guestNotes: additionalInfo,
      fileId: property.fileId,
    });
    const threadId = await assistant.createThread();

    const stay = await db.stay.create({
      data: {
        propertyId: property.id,
        hostId: req.hostId,
        guestName,
        phoneNumber,
        additionalInfo,
        assistantId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        initialContactDate: new Date(initialContactDate || startDate),
        conversation: { create: { threadId } },
      },
    });

    const bullJobId = await scheduleMessage({
      phoneNumber,
      message: messages.welcome(property.name),
      threadId,
      sendAt: stay.initialContactDate,
    });

    res.status(201).json(await db.stay.update({ where: { id: stay.id }, data: { bullJobId } }));
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const stay = await findOwned(req.hostId, req.params.id);
    if (!stay) return res.status(404).json({ error: "Stay not found" });

    const { guestName, phoneNumber, startDate, endDate, initialContactDate, additionalInfo } = req.body;
    const data = {
      guestName,
      phoneNumber,
      additionalInfo,
      startDate: startDate && new Date(startDate),
      endDate: endDate && new Date(endDate),
      initialContactDate: initialContactDate && new Date(initialContactDate),
    };

    // If the welcome message is still waiting to go out, move it to the new
    // time or number. If it has already been sent, leave it alone.
    const welcomeMoved =
      (data.initialContactDate && data.initialContactDate.getTime() !== stay.initialContactDate?.getTime()) ||
      (phoneNumber && phoneNumber !== stay.phoneNumber);
    const sendAt = data.initialContactDate || stay.initialContactDate;

    if (welcomeMoved && stay.conversation && sendAt > new Date()) {
      if (stay.bullJobId) await cancelMessage(stay.bullJobId);
      data.bullJobId = await scheduleMessage({
        phoneNumber: phoneNumber || stay.phoneNumber,
        message: messages.welcome(stay.property.name),
        threadId: stay.conversation.threadId,
        sendAt,
      });
    }

    res.json(await db.stay.update({ where: { id: stay.id }, data }));
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const stay = await findOwned(req.hostId, req.params.id);
    if (!stay) return res.status(404).json({ error: "Stay not found" });

    if (stay.bullJobId) await cancelMessage(stay.bullJobId);
    if (stay.assistantId) await assistant.deleteAssistant(stay.assistantId).catch(() => {});

    await db.stay.delete({ where: { id: stay.id } });
    res.status(204).end();
  })
);

module.exports = router;
