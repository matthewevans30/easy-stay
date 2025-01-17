const db = require("../lib/db");

// US carriers require a guest's explicit consent before a business texts them.
// Each phone number is in one of three states:
//
//   waiting    asked to reply YES, no answer yet
//   consented  replied YES; messages may be sent
//   revoked    replied STOP; nothing is sent until they opt back in

async function hasConsented(phoneNumber) {
  const record = await db.smsConsent.findUnique({ where: { phoneNumber } });
  return record?.status === "consented";
}

function setStatus(phoneNumber, status) {
  return db.smsConsent.update({
    where: { phoneNumber },
    data: status === "consented" ? { status, optInDate: new Date() } : { status },
  });
}

// Run on every incoming text, before anything else. Updates the number's
// state and says what to do with the message:
//
//   ask        first contact: ask them to reply YES
//   consented  they just opted in
//   revoked    they just declined
//   retry      still waiting, and the reply was neither YES nor STOP
//   ignore     send nothing back
//   answer     consent is in place: pass the message to the assistant
async function recordReply(phoneNumber, text) {
  const record = await db.smsConsent.findUnique({ where: { phoneNumber } });

  if (!record) {
    await db.smsConsent.create({
      data: { phoneNumber, status: "waiting", optInMethod: "text" },
    });
    return "ask";
  }

  const reply = text.trim().toLowerCase();

  switch (record.status) {
    case "waiting":
      if (reply === "yes") {
        await setStatus(phoneNumber, "consented");
        return "consented";
      }
      if (reply === "stop") {
        await setStatus(phoneNumber, "revoked");
        return "revoked";
      }
      return "retry";

    case "consented":
      if (reply === "stop") {
        // Twilio sends its own opt-out confirmation, so we stay quiet.
        await setStatus(phoneNumber, "revoked");
        return "ignore";
      }
      return "answer";

    case "revoked":
      if (reply === "yes" || reply === "start") {
        await setStatus(phoneNumber, "consented");
        return "consented";
      }
      return "ignore";

    default:
      throw new Error(`Unknown consent status "${record.status}" for ${phoneNumber}`);
  }
}

module.exports = { hasConsented, recordReply };
