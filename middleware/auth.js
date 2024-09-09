// The dashboard sends the signed-in host's id with each request.
function requireHost(req, res, next) {
  const hostId = Number(req.body?.userId ?? req.query.userId);
  if (!Number.isInteger(hostId)) {
    return res.status(400).json({ error: "userId is required" });
  }
  req.hostId = hostId;
  next();
}

module.exports = { requireHost };
