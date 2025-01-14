const express = require("express");
const fileUpload = require("express-fileupload");
const { toFile } = require("openai");
const asyncHandler = require("../lib/asyncHandler");
const openai = require("../lib/openai");

const router = express.Router();

router.use(fileUpload({ limits: { fileSize: 50 * 1024 * 1024 }, abortOnLimit: true }));

// A host uploads the property's guide (check-in steps, house rules, local
// tips). It is stored with OpenAI so the property's assistants can search it.
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const upload = req.files?.file;
    if (!upload) return res.status(400).json({ error: "No file uploaded" });

    const file = await openai.files.create({
      file: await toFile(upload.data, upload.name),
      purpose: "assistants",
    });
    res.status(201).json({ fileId: file.id, fileName: upload.name });
  })
);

module.exports = router;
