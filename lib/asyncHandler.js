// Express 4 does not catch errors thrown in async handlers. This passes them
// on to the error handler in index.js.
module.exports = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
