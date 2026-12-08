require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { requireHost, requireService } = require("./middleware/auth");

const app = express();

app.use(
  cors({
    origin: (process.env.ALLOWED_ORIGINS || "http://localhost:3000").split(","),
    credentials: true,
  })
);

// Stripe signs the raw request body, so its webhook is mounted before the JSON parser.
app.use("/webhooks/stripe", express.raw({ type: "application/json" }), require("./routes/stripeWebhook"));
app.use(express.json());

// Webhooks from the messaging providers.
app.use("/webhooks/sendblue", require("./routes/sendblue"));
app.use("/webhooks/twilio", require("./routes/twilio"));

// Public: the guest opt-in form and the marketing site's sign-up form.
app.use("/api/mailing-list", require("./routes/mailingList"));
app.use("/api/consent", require("./routes/consent"));

// Called by the dashboard's server when a host signs in.
app.use("/api/users", requireService, require("./routes/users"));

// Dashboard routes, scoped to the signed-in host.
app.use("/api/assistants", requireHost, require("./routes/assistants"));
app.use("/api/properties", requireHost, require("./routes/properties"));
app.use("/api/stays", requireHost, require("./routes/stays"));
app.use("/api/conversations", requireHost, require("./routes/conversations"));
app.use("/api/files", requireHost, require("./routes/files"));
app.use("/api/billing", requireHost, require("./routes/billing"));

app.get("/", (req, res) => res.send("EasyStay API is running"));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`EasyStay API listening on port ${port}`));
