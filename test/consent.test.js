const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { stubModule, fakeConsentTable } = require("./helpers");

const smsConsent = fakeConsentTable();
stubModule("../lib/db", { smsConsent });
const { recordReply, hasConsented } = require("../services/consent");

const GUEST = "+15555550100";
const statusOf = (number) => smsConsent.rows.get(number)?.status;

beforeEach(() => smsConsent.rows.clear());

test("a first text from an unknown number is asked for consent", async () => {
  assert.equal(await recordReply(GUEST, "What's the wifi password?"), "ask");
  assert.equal(statusOf(GUEST), "waiting");
  assert.equal(await hasConsented(GUEST), false);
});

test("replying YES gives consent, whatever the capitals or spacing", async () => {
  await recordReply(GUEST, "hello");
  assert.equal(await recordReply(GUEST, "  Yes "), "consented");
  assert.equal(await hasConsented(GUEST), true);
});

test("anything but YES or STOP while waiting asks again", async () => {
  await recordReply(GUEST, "hello");
  assert.equal(await recordReply(GUEST, "sure, why not"), "retry");
  assert.equal(statusOf(GUEST), "waiting");
});

test("STOP while waiting declines", async () => {
  await recordReply(GUEST, "hello");
  assert.equal(await recordReply(GUEST, "STOP"), "revoked");
  assert.equal(await hasConsented(GUEST), false);
});

test("a consented guest's messages go to the assistant", async () => {
  await recordReply(GUEST, "hello");
  await recordReply(GUEST, "yes");
  assert.equal(await recordReply(GUEST, "Where do I park?"), "answer");
});

test("STOP from a consented guest revokes consent and gets no reply", async () => {
  await recordReply(GUEST, "hello");
  await recordReply(GUEST, "yes");
  assert.equal(await recordReply(GUEST, "stop"), "ignore");
  assert.equal(statusOf(GUEST), "revoked");
});

test("a guest who opted out is ignored until they opt back in", async () => {
  await recordReply(GUEST, "hello");
  await recordReply(GUEST, "stop");
  assert.equal(await recordReply(GUEST, "Where do I park?"), "ignore");
  assert.equal(await recordReply(GUEST, "START"), "consented");
  assert.equal(await hasConsented(GUEST), true);
});
