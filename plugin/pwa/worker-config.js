import { toRegExpSource } from "./addresses.js";

const STRATEGIES = ["network-first", "cache-first", "stale-while-revalidate", "never"];
const DAY_SECONDS = 24 * 60 * 60;

/** Checks the `rules` option: { "/media/**": "cache-first", "/api/feed": { strategy: "network-first", maxEntries: 5 } } */
export const readRules = (rules = {}, base = "/") =>
  Object.entries(rules).map(([pattern, value]) => {
    const rule = typeof value === "string" ? { strategy: value } : value;
    if (!STRATEGIES.includes(rule.strategy)) throw new Error(`pwa: the rule for ${pattern} needs a strategy: ${STRATEGIES.join(", ")}.`);
    const { strategy, maxEntries = 50, maxAgeSeconds = 7 * DAY_SECONDS, timeoutSeconds = 5, personal = false } = rule;
    for (const [name, number] of Object.entries({ maxEntries, maxAgeSeconds, timeoutSeconds })) {
      if (!(number > 0)) throw new Error(`pwa: ${name} of the rule for ${pattern} has to be a number above 0.`);
    }
    return { addresses: toRegExpSource(pattern, base), strategy, name: pattern, maxEntries, maxAgeSeconds, timeoutSeconds, personal };
  });

export const readQueue = (queue, base = "/") => {
  if (!queue) return null;
  const { paths, methods = ["POST", "PUT", "PATCH", "DELETE"], maxAgeSeconds = DAY_SECONDS } = queue;
  if (!paths?.length) throw new Error('pwa: queue needs paths, such as ["/api/messages/**"].');
  if (methods.includes("GET")) throw new Error("pwa: queue is for changes. Use a rule for GET.");
  return { addresses: paths.map((path) => toRegExpSource(path, base)), methods, maxAgeSeconds };
};
