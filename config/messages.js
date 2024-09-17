// Every text a guest can receive that the assistant did not write.
const welcome = (propertyName) =>
  `Welcome to your stay at ${propertyName}. I am your AI message assistant and will be available to you 24/7 for the duration of your rental.\n\n` +
  "If you have any questions regarding the property or surrounding area please do not hesitate to reach out.";

module.exports = { welcome };
