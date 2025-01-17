const twilio = require("twilio");

let client;

// Sends a text and resolves to Twilio's id for it.
async function sendSms(to, body) {
  client ??= twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  const message = await client.messages.create({
    to,
    from: process.env.TWILIO_PHONE_NUMBER,
    body,
  });
  return message.sid;
}

module.exports = { sendSms };
