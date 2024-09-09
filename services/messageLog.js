const db = require("../lib/db");

// Saves one message of a conversation so the host can read it in the dashboard.
// `handle` is the provider's id for the message, used to match delivery updates.
function logMessage({ conversationId, role, content, handle, sentAt = new Date() }) {
  return db.message.create({
    data: {
      conversationId,
      role,
      content,
      messageHandle: handle,
      dateSent: new Date(sentAt),
    },
  });
}

// A guest is recognised by their phone number. If they have stayed more than
// once, the most recent stay is the one they are asking about.
function findStayByPhone(phoneNumber) {
  return db.stay.findFirst({
    where: { phoneNumber },
    orderBy: { startDate: "desc" },
    include: { conversation: true, property: true },
  });
}

module.exports = { logMessage, findStayByPhone };
