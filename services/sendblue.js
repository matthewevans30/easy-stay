// Sendblue sends and receives iMessages over an HTTP API.
const API = "https://api.sendblue.co/api";

async function post(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "sb-api-key-id": process.env.SENDBLUE_API_KEY_ID,
      "sb-api-secret-key": process.env.SENDBLUE_API_SECRET_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Sendblue ${path} failed with ${response.status}`);
  }
  return response.json();
}

// Resolves to Sendblue's record of the message, including `message_handle` and `date_sent`.
function sendMessage(number, content) {
  return post("/send-message", {
    number,
    content,
    status_callback: `${process.env.API_URL}/webhooks/sendblue/status?key=${process.env.SENDBLUE_WEBHOOK_KEY}`,
  });
}

// Shows the "typing" bubble on the guest's phone while the assistant works.
function sendTypingIndicator(number) {
  return post("/send-typing-indicator", { number });
}

module.exports = { sendMessage, sendTypingIndicator };
