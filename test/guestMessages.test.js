const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { stubModule, fakeConsentTable } = require("./helpers");

const GUEST = "+15555550100";
const HOUR = 60 * 60 * 1000;

// Stand-ins for the database and OpenAI, recording what the code under test does.
const smsConsent = fakeConsentTable();
let stay;
let logged;
let thread;

stubModule("../lib/db", {
  smsConsent,
  stay: { findFirst: async () => stay },
  message: { create: async ({ data }) => logged.push(data) },
});
stubModule("../services/assistant", {
  addToThread: async (threadId, role, content) => thread.push({ role, content }),
  ask: async (threadId, assistantId, question) => `Answer to: ${question}`,
});

const { handleIncomingSms } = require("../services/guestMessages");
const messages = require("../config/messages");

const text = (body) => handleIncomingSms({ from: GUEST, body, sid: "SM123" });

function stayStarting(inMs) {
  return {
    assistantId: "asst_1",
    startDate: new Date(Date.now() + inMs),
    property: { name: "Lake House" },
    conversation: { id: 7, threadId: "thread_1" },
  };
}

beforeEach(() => {
  smsConsent.rows.clear();
  stay = null;
  logged = [];
  thread = [];
});

test("the assistant is not asked anything until the guest has consented", async () => {
  stay = stayStarting(-HOUR);
  const { reply } = await text("What's the wifi password?");
  assert.equal(reply, messages.consentRequestFromText);
  assert.deepEqual(logged, []);
});

test("opting in during a stay sends the welcome message and tells the assistant", async () => {
  stay = stayStarting(-HOUR);
  await text("hi");
  const { reply, conversationId } = await text("YES");
  assert.equal(reply, messages.welcome("Lake House"));
  assert.equal(conversationId, 7);
  assert.deepEqual(thread, [{ role: "assistant", content: reply }]);
});

test("opting in well before a stay only confirms", async () => {
  stay = stayStarting(48 * HOUR);
  await text("hi");
  const { reply } = await text("yes");
  assert.equal(reply, messages.consentConfirmed);
  assert.deepEqual(thread, []);
});

test("a consented guest's question is logged, answered and given the opt-out line", async () => {
  stay = stayStarting(-HOUR);
  await text("hi");
  await text("yes");
  const { reply, conversationId } = await text("Where do I park?");
  assert.equal(reply, "Answer to: Where do I park?" + messages.OPT_OUT_FOOTER);
  assert.equal(conversationId, 7);
  assert.equal(logged.length, 1);
  assert.equal(logged[0].role, "GUEST");
  assert.equal(logged[0].content, "Where do I park?");
});

test("a consented number with no stay is told so", async () => {
  await text("hi");
  await text("yes");
  const { reply } = await text("Where do I park?");
  assert.equal(reply, messages.stayNotFound);
});

test("nothing is sent to a guest who opted out", async () => {
  await text("hi");
  await text("stop");
  const { reply } = await text("hello?");
  assert.equal(reply, null);
});
