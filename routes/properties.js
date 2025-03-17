const express = require("express");
const jwt = require("jsonwebtoken");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");

const router = express.Router();

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

// Only the fields a host may set. `assistantId` is the assistant the host
// chats with on the dashboard to try the property out.
function editableFields(body) {
  const { name, streetAddress, city, state, zipcode, assistantId, fileId, fileName } = body;
  const fields = { name, streetAddress, city, state, zipcode, assistantId, fileId, fileName };
  if (name) fields.slug = slugify(name);
  return fields;
}

async function canAddProperty(hostId) {
  const [host, count] = await Promise.all([
    db.user.findUnique({ where: { id: hostId } }),
    db.property.count({ where: { userId: hostId } }),
  ]);
  return Boolean(host) && count < host.propertyLimit;
}

// Finds a property only if it belongs to this host.
function findOwned(hostId, propertyId) {
  return db.property.findFirst({ where: { id: Number(propertyId), userId: hostId } });
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const properties = await db.property.findMany({ where: { userId: req.hostId } });
    res.json(properties);
  })
);

// Whether the host's plan has room for another property.
router.get(
  "/limit",
  asyncHandler(async (req, res) => {
    res.json({ canAdd: await canAddProperty(req.hostId) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    if (!req.body.name) return res.status(400).json({ error: "name is required" });
    if (!(await canAddProperty(req.hostId))) {
      return res.status(403).json({ error: "Your plan's property limit has been reached" });
    }

    const property = await db.property.create({
      data: { ...editableFields(req.body), userId: req.hostId },
    });
    res.status(201).json(property);
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const property = await findOwned(req.hostId, req.params.id);
    if (!property) return res.status(404).json({ error: "Property not found" });

    const updated = await db.property.update({
      where: { id: property.id },
      data: editableFields(req.body),
    });
    res.json(updated);
  })
);

// Deleting a property also deletes its stays and their conversations.
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const property = await findOwned(req.hostId, req.params.id);
    if (!property) return res.status(404).json({ error: "Property not found" });

    await db.property.delete({ where: { id: property.id } });
    res.status(204).end();
  })
);

// The link a host shares with guests so they can agree to receive texts.
// The token names the property, so the opt-in form needs no sign-in.
router.get(
  "/:id/opt-in-link",
  asyncHandler(async (req, res) => {
    const property = await findOwned(req.hostId, req.params.id);
    if (!property) return res.status(404).json({ error: "Property not found" });
    if (property.optInLink) return res.json({ optInLink: property.optInLink });

    const token = jwt.sign({ propertyId: property.id }, process.env.OPT_IN_SECRET);
    const optInLink = `${process.env.APP_URL}/opt-in?token=${token}`;

    await db.property.update({ where: { id: property.id }, data: { optInLink } });
    res.json({ optInLink });
  })
);

module.exports = router;
