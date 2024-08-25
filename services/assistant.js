const openai = require("../lib/openai");
const { MODEL, buildInstructions } = require("../config/assistantPrompt");

// Each stay gets its own assistant: the property's guide plus that guest's name.
async function createAssistant({ fileId, ...details }) {
  const assistant = await openai.beta.assistants.create({
    name: details.propertyName,
    model: MODEL,
    instructions: buildInstructions(details),
    tools: [{ type: "file_search" }],
    tool_resources: fileId
      ? { file_search: { vector_stores: [{ file_ids: [fileId] }] } }
      : undefined,
  });
  return assistant.id;
}

async function deleteAssistant(assistantId) {
  await openai.beta.assistants.del(assistantId);
}

// A thread holds one guest's whole conversation, so the assistant remembers it.
async function createThread() {
  const thread = await openai.beta.threads.create();
  return thread.id;
}

async function addToThread(threadId, role, content) {
  await openai.beta.threads.messages.create(threadId, { role, content });
}

// Adds the guest's question to the thread, runs the assistant and returns its reply.
async function ask(threadId, assistantId, question) {
  await addToThread(threadId, "user", question);

  const run = await openai.beta.threads.runs.createAndPoll(threadId, {
    assistant_id: assistantId,
  });
  if (run.status !== "completed") {
    throw new Error(`Assistant run ended with status "${run.status}"`);
  }

  const { data } = await openai.beta.threads.messages.list(threadId, {
    order: "desc",
    limit: 1,
  });
  const text = data[0]?.content.find((part) => part.type === "text")?.text.value ?? "";

  // File search adds citation markers like 【4:0†source】, which mean nothing in a text message.
  return text.replace(/【.*?】/g, "").trim();
}

module.exports = { createAssistant, deleteAssistant, createThread, addToThread, ask };
