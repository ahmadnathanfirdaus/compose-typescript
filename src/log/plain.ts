import { Source } from "../runtime/state.ts";
import { isSecretName } from "./secret-names.ts";

export type Plain = string | number | boolean | null | Plain[] | { [name: string]: Plain };

const HIDDEN = "[hidden]";
const MAX_TEXT = 4_000;
const MAX_DEPTH = 6;
/** For one value, so a whole tree of objects cannot get into a line. */
const MAX_PARTS = 500;

/** Secrets inside of a text, such as an address or an answer of a server. */
export const plainText = (text: string): string => {
  const cut = text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}… (${text.length} characters)` : text;
  return cut
    .replace(/"([^"\\]{1,64})"\s*:\s*("(?:[^"\\]|\\.)*"?|[^\s,}\]]+)/g, (all, name: string) => (isSecretName(name) ? `"${name}":"${HIDDEN}"` : all))
    .replace(/([\w.-]{1,64})=([^\s&"'#;,]+)/g, (all, name: string) => (isSecretName(name) ? `${name}=${HIDDEN}` : all))
    .replace(/\bBearer\s+[\w.~+/=-]+/gi, `Bearer ${HIDDEN}`)
    .replace(/\beyJ[\w-]+\.[\w-]+(\.[\w-]*)?/g, HIDDEN)
    .replace(/\/\/[^/\s@:]{0,64}:[^/\s@]{1,256}@/g, `//${HIDDEN}@`);
};

interface Walk {
  left: number;
  /** Only what is around a value, so the same object can appear twice next to each other. */
  around: object[];
}

const fieldOf = (name: string, value: unknown, walk: Walk): Plain =>
  // That there is none, or whether there is one, is no secret.
  value != null && typeof value !== "boolean" && isSecretName(name) ? HIDDEN : convert(value, walk);

const fieldsOf = (fields: Iterable<[unknown, unknown]>, walk: Walk): { [name: string]: Plain } => {
  const plain: [string, Plain][] = [];
  for (const [name, value] of fields) {
    if (walk.left <= 0) {
      plain.push(["…", "more"]);
      break;
    }
    plain.push([String(name), fieldOf(String(name), value, walk)]);
  }
  return Object.fromEntries(plain);
};

const listOf = (items: Iterable<unknown>, walk: Walk): Plain[] => {
  const plain: Plain[] = [];
  for (const item of items) {
    if (walk.left <= 0) {
      plain.push("…");
      break;
    }
    plain.push(convert(item, walk));
  }
  return plain;
};

/** One by one, because a getter may throw. */
function* ownFields(value: object): Generator<[string, unknown]> {
  for (const name of Object.keys(value)) {
    try {
      yield [name, (value as Record<string, unknown>)[name]];
    } catch {
      yield [name, "[not readable]"];
    }
  }
}

const errorOf = (error: Error, walk: Walk): Plain => {
  const { name, message, stack, cause } = error;
  // Chrome and Node repeat name and message in front of the stack.
  const places = stack?.startsWith(name) && stack.includes("\n    at ") ? stack.slice(stack.indexOf("\n    at ") + 1) : stack;
  return {
    name: String(name), message: plainText(String(message)), ...(places && { stack: plainText(places) }),
    ...(cause !== undefined && { cause: convert(cause, walk) }), ...fieldsOf(ownFields(error), walk),
  };
};

const convertObject = (value: object, walk: Walk): Plain => {
  if (value instanceof Error) return errorOf(value, walk);
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "[Invalid Date]" : value.toISOString();
  if (value instanceof Source && "value" in value) return convert(value.value, walk);
  if (Array.isArray(value)) return listOf(value, walk);
  if (ArrayBuffer.isView(value) || value === globalThis) return `[${value.constructor.name}]`;
  if ("nodeType" in value && "nodeName" in value) return `<${String(value.nodeName).toLowerCase()}>`;
  if ("entries" in value && "get" in value && typeof value.entries === "function") return fieldsOf(value.entries(), walk); // Map, Headers, FormData
  if (value instanceof Set) return listOf(value, walk);
  if ("toJSON" in value && typeof value.toJSON === "function") return convert(value.toJSON(), walk);
  const type = value.constructor?.name;
  const fields = fieldsOf(ownFields(value), walk);
  return type && type !== "Object" && !Object.keys(fields).length ? `[${type}]` : fields;
};

const convert = (value: unknown, walk: Walk): Plain => {
  walk.left--;
  switch (typeof value) {
    case "string": return plainText(value);
    case "boolean": return value;
    case "number": return Number.isFinite(value) ? value : String(value);
    case "object": break;
    case "function": return `[function ${value.name}]`;
    default: return String(value);
  }
  if (value === null) return null;
  if (walk.around.includes(value)) return "[circular]";
  if (walk.around.length >= MAX_DEPTH) return "…";
  walk.around.push(value);
  try {
    return convertObject(value, walk);
  } catch {
    return "[not readable]";
  } finally {
    walk.around.pop();
  }
};

/** A copy that survives JSON, of limited size, and without the values of fields with a secret name. */
export const toPlain = (value: unknown): Plain => convert(value, { left: MAX_PARTS, around: [] });
