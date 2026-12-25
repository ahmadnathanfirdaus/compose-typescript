import { isStateList } from "../runtime/state-list.ts";

const nameOf = (value: unknown): string => {
  if (typeof value === "function") return "a function";
  if (typeof value !== "object" || value === null) return typeof value === "number" ? String(value) : typeof value;
  if (isStateList(value)) return "a mutableStateListOf inside another value";
  return value.constructor?.name || "a special object";
};

/** Finds the first part that JSON would lose or change, as "path: what it is", or null when everything is safe. */
export const findUnsaveable = (value: unknown, path = ""): string | null => {
  if (value === null || typeof value === "string" || typeof value === "boolean" || Number.isFinite(value)) return null;
  const problem = () => (path ? `"${path}" is ${nameOf(value)}` : nameOf(value));
  if (typeof value !== "object" || isStateList(value)) return problem();
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const found = findUnsaveable(value[i], `${path}[${i}]`);
      if (found) return found;
    }
    return null;
  }
  const proto = Object.getPrototypeOf(value);
  if ((proto !== Object.prototype && proto !== null) || "toJSON" in value) return problem();
  for (const [name, item] of Object.entries(value)) {
    if (item === undefined) continue; // an absent optional property reads the same after restoring
    const found = findUnsaveable(item, path ? `${path}.${name}` : name);
    if (found) return found;
  }
  return null;
};
