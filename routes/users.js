const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const db = require("../lib/db");

const router = express.Router();

// Hosts sign in with Google on the dashboard. On sign-in the dashboard's server
// calls this to find the host's account, creating it the first time.
router.post(
  "/sync",
  asyncHandler(async (req, res) => {
    const { name, email } = req.body;
    if (!email) return res.status(400).json({ error: "email is required" });

    const user = await db.user.upsert({
      where: { email },
      update: {},
      // The password column is unused: sign-in is handled by Google.
      create: { email, username: name || email, password: "" },
    });

    res.json({
      id: user.id,
      membershipType: user.membershipType,
      propertyLimit: user.propertyLimit,
    });
  })
);

module.exports = router;
