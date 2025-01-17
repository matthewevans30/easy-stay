const assistant = require("./assistant");
const consent = require("./consent");
const { logMessage, findStayByPhone } = require("./messageLog");
const messages = require("../config/messages");

const THIRTY_MINUTES = 30 * 60 * 1000;

// Decides what to text back to a guest. Resolves to `{ reply, conversationId }`:
// `reply` is null when nothing should be sent, and `conversationId` is set
// when the exchange belongs in a stay's conversation.
async function handleIncomingSms({ from, body, sid }) {
  const action = await consent.recordReply(from, body);

  switch (action) {
    case "ask":
      return { reply: messages.consentRequestFromText };
    case "revoked":
      return { reply: messages.optedOut };
    case "retry":
      return { reply: messages.replyNotUnderstood };
    case "ignore":
      return { reply: null };
    case "consented":
      return welcomeOrConfirm(from);
  }

  const stay = await findStayByPhone(from);
  if (!stay?.conversation || !stay.assistantId) {
    return { reply: messages.stayNotFound };
  }
  const { id: conversationId, threadId } = stay.conversation;

  await logMessage({ conversationId, role: "GUEST", content: body, handle: sid });

  const answer = await assistant.ask(threadId, stay.assistantId, body);
  return { reply: answer + messages.OPT_OUT_FOOTER, conversationId };
}

// A guest has just opted in. If their stay has started, or is about to, the
// scheduled welcome was skipped for lack of consent, so it goes out now.
async function welcomeOrConfirm(phoneNumber) {
  const stay = await findStayByPhone(phoneNumber);
  const startsSoon = stay?.conversation && stay.startDate - Date.now() < THIRTY_MINUTES;
  if (!startsSoon) return { reply: messages.consentConfirmed };

  const welcome = messages.welcome(stay.property.name);
  await assistant.addToThread(stay.conversation.threadId, "assistant", welcome);
  return { reply: welcome, conversationId: stay.conversation.id };
}

module.exports = { handleIncomingSms };
