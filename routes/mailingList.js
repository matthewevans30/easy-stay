const express = require("express");
const crypto = require("crypto");
const sendgrid = require("@sendgrid/mail");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");
const emails = require("../config/emails");

const router = express.Router();

// Adds an address to the list, or re-subscribes it, and resolves to the token
// that goes in its unsubscribe link.
async function subscribe(email) {
  const subscriber = await db.mailingList.upsert({
    where: { email },
    update: { isSubscribed: true },
    create: { email, token: crypto.randomBytes(16).toString("hex") },
  });
  return subscriber.token;
}

async function send(email, template, token) {
  const unsubscribeLink = `${process.env.API_URL}/api/mailing-list/unsubscribe?token=${token}`;

  sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
  await sendgrid.send({
    to: email,
    from: process.env.MAIL_FROM,
    subject: template.subject,
    html: template.html.replace("{{unsubscribeLink}}", unsubscribeLink),
  });
}

// One route per sign-up form on the marketing site.
const forms = { subscribe: emails.welcome, "early-access": emails.earlyAccess };

for (const [path, template] of Object.entries(forms)) {
  router.post(
    `/${path}`,
    asyncHandler(async (req, res) => {
      const { email } = req.body;
      if (!email || typeof email !== "string") {
        return res.status(400).json({ error: "An email address is required" });
      }

      const token = await subscribe(email);
      await send(email, template, token);
      res.json({ subscribed: true });
    })
  );
}

// The link at the bottom of every email. A GET so that it works from a click.
router.get(
  "/unsubscribe",
  asyncHandler(async (req, res) => {
    const { count } = await db.mailingList.updateMany({
      where: { token: String(req.query.token || "") },
      data: { isSubscribed: false },
    });
    if (count === 0) return res.status(404).send("This unsubscribe link is not valid.");

    res.send("You have been unsubscribed.");
  })
);

module.exports = router;
