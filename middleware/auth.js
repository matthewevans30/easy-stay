const jwt = require("jsonwebtoken");

// The dashboard's server signs a short-lived token for each request with a
// secret it shares with this API. The browser never chooses whose data it gets.
function readToken(req) {
  const header = req.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    return jwt.verify(header.slice(7), process.env.API_JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
}

// For dashboard routes: the token's subject is the signed-in host's id.
function requireHost(req, res, next) {
  const hostId = Number(readToken(req)?.sub);
  if (!Number.isInteger(hostId)) {
    return res.status(401).json({ error: "Not signed in" });
  }
  req.hostId = hostId;
  next();
}

// For calls the dashboard's server makes on its own behalf, such as creating
// a host's account when they first sign in.
function requireService(req, res, next) {
  if (readToken(req)?.scope !== "service") {
    return res.status(401).json({ error: "Not authorised" });
  }
  next();
}

module.exports = { requireHost, requireService };
