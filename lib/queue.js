const Bull = require("bull");
const db = require("./db");
const assistant = require("../services/assistant");
const sendblue = require("../services/sendblue");
const { sendSms } = require("../services/sms");
const { hasConsented } = require("../services/consent");
const { logMessage } = require("../services/messageLog");

// Messages that go out at a set time, such as the welcome text shortly before
// check-in. Bull keeps the jobs in Redis, so they survive a restart.
const scheduled = new Bull("scheduled-messages", {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    password: process.env.REDIS_PASSWORD,
  },
});

scheduled.process(async (job) => {
  const { phoneNumber, message, threadId, channel } = job.data;

  const conversation = await db.conversation.findUnique({ where: { threadId } });
  if (!conversation) throw new Error(`No conversation for thread ${threadId}`);

  // Texts need the guest's consent. iMessage has no such rule.
  if (channel === "sms" && !(await hasConsented(phoneNumber))) return;

  // The assistant should know what the guest has already been told.
  await assistant.addToThread(threadId, "assistant", message);

  let handle, sentAt;
  if (channel === "imessage") {
    const sent = await sendblue.sendMessage(phoneNumber, message);
    handle = sent.message_handle;
    sentAt = sent.date_sent;
  } else {
    handle = await sendSms(phoneNumber, message);
  }

  await logMessage({
    conversationId: conversation.id,
    role: "ASSISTANT",
    content: message,
    handle,
    sentAt,
  });
});

// Queues a message to go out at `sendAt` and resolves to the job's id.
async function scheduleMessage({ phoneNumber, message, threadId, sendAt, channel = "sms" }) {
  const delay = Math.max(0, new Date(sendAt) - Date.now());
  const job = await scheduled.add({ phoneNumber, message, threadId, channel }, { delay });
  return String(job.id);
}

async function cancelMessage(jobId) {
  const job = await scheduled.getJob(jobId);
  if (job) await job.remove();
}

module.exports = { scheduleMessage, cancelMessage };
