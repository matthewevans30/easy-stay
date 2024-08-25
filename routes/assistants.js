const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const assistant = require("../services/assistant");

const router = express.Router();

// Lets a host try a property's assistant from the dashboard before any guest does.
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { propertyName, propertyAddress, hostName, fileId } = req.body;
    if (!propertyName) return res.status(400).json({ error: "propertyName is required" });

    const assistantId = await assistant.createAssistant({
      propertyName,
      propertyAddress,
      hostName,
      fileId,
    });
    res.status(201).json({ assistantId });
  })
);

router.post(
  "/:assistantId/ask",
  asyncHandler(async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });

    const threadId = req.body.threadId || (await assistant.createThread());
    const reply = await assistant.ask(threadId, req.params.assistantId, message);
    res.json({ threadId, reply });
  })
);

router.delete(
  "/:assistantId",
  asyncHandler(async (req, res) => {
    await assistant.deleteAssistant(req.params.assistantId);
    res.status(204).end();
  })
);

module.exports = router;
