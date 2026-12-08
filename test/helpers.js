// The services load the database client with require(), so a test can swap in
// a stand-in by placing it in the module cache before the service is loaded.
function stubModule(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
}

// A stand-in for the SmsConsent table that keeps its rows in memory.
function fakeConsentTable() {
  const rows = new Map();
  return {
    rows,
    findUnique: async ({ where }) => rows.get(where.phoneNumber) ?? null,
    create: async ({ data }) => {
      rows.set(data.phoneNumber, { ...data });
      return data;
    },
    update: async ({ where, data }) => {
      const row = { ...rows.get(where.phoneNumber), ...data };
      rows.set(where.phoneNumber, row);
      return row;
    },
  };
}

module.exports = { stubModule, fakeConsentTable };
