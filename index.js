require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(
  cors({
    origin: (process.env.ALLOWED_ORIGINS || "http://localhost:3000").split(","),
    credentials: true,
  })
);

app.use(express.json());

app.use("/api/assistants", require("./routes/assistants"));

app.get("/", (req, res) => res.send("EasyStay API is running"));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`EasyStay API listening on port ${port}`));
