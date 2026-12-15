function isValidId(value) {
  if (typeof value !== "string" || !value) return false;
  return /^[0-9a-f]{24}$/i.test(value) || /^[0-9a-f-]{36}$/i.test(value) || /^[a-z0-9_-]+$/i.test(value);
}

module.exports = isValidId;
