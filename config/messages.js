// Every text a guest can receive that the assistant did not write.
const OPT_OUT_FOOTER = "\n\nReply STOP to opt out at any time.";

const welcome = (propertyName) =>
  `Welcome to your stay at ${propertyName}. I am your AI message assistant and will be available to you 24/7 for the duration of your rental.\n\n` +
  "If you have any questions regarding the property or surrounding area please do not hesitate to reach out.\n\n" +
  "Reply STOP to opt out.";

// Sent after a guest gives their number on the web opt-in form.
const consentRequestFromWeb =
  "Thanks for sharing your number. Reply YES to confirm you'd like to receive updates and reminders for your upcoming stay.\n\nReply STOP anytime to opt out.";

// Sent when a number we have never seen texts us first.
const consentRequestFromText =
  "Welcome to EasyStayAI! Reply YES to confirm you'd like to receive updates and reminders for your upcoming stay.\n\nReply STOP anytime to opt out.";

const consentConfirmed =
  "Thank you for confirming! You'll now receive updates and reminders for your upcoming stay.\n\nReply STOP anytime to opt out.";

const optedOut = "You have opted out of messages. Reply YES to opt back in.";

const replyNotUnderstood =
  "We didn't understand your response.\n\nReply YES to opt in or STOP to opt out.";

const stayNotFound =
  "It seems your stay has not been registered with EasyStayAI just yet. Please check back closer to your check-in time.\n\n" +
  "If you think this may be in error, please contact your rental host." +
  OPT_OUT_FOOTER;

module.exports = {
  OPT_OUT_FOOTER,
  welcome,
  consentRequestFromWeb,
  consentRequestFromText,
  consentConfirmed,
  optedOut,
  replyNotUnderstood,
  stayNotFound,
};
