const escapeRegExp = (text) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

/**
 * "/media/*" is one folder deep, "/api/**" everything below, and "https://cdn.test/**" another site.
 * Becomes a regular expression as text, because it travels into the worker.
 */
export const toRegExpSource = (pattern, base = "/") => {
  if (!/^(\/|https?:\/\/)/.test(pattern)) throw new Error(`pwa: "${pattern}" has to start with "/" or "https://".`);
  const full = pattern.startsWith("/") ? base + pattern.slice(1) : pattern;
  const body = full.split("**").map((part) => part.split("*").map(escapeRegExp).join("[^/]*")).join(".*");
  // "/api/**" is meant to cover "/api" itself too.
  return `^${body.replace(/\/\.\*$/, "(?:/.*)?")}$`;
};
