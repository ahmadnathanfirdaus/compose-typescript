const WORD = /[\w$]/;
const STATEMENT = /(import|export)(\s+type)?\s*(\*(?:\s*as\s+[\w$]+)?|\{[^{}]*\})\s*from\s*(["'])(compose-typescript(?:\/[\w./-]+)?)\4;?/y;
/** import("..."), vi.mock("..."), and the like, which give all names at once. `import("...").Name` in a type names one. */
const WHOLE = /(["'])(compose-typescript(?:\/[\w./-]+)?)\1(?=\s*[,)])(?:\s*\)\s*\.\s*([A-Z][\w$]*))?/y;
const BEFORE_WHOLE = /\b(import|require|[mM]ock|importActual|importOriginal)\s*\(\s*$/;

/** Where the text or comment that starts at `i` ends, or `i` when there is none. */
const skip = (code, i) => {
  if (code.startsWith("//", i)) return code.indexOf("\n", i) < 0 ? code.length : code.indexOf("\n", i);
  if (code.startsWith("/*", i)) return code.indexOf("*/", i + 2) < 0 ? code.length : code.indexOf("*/", i + 2) + 2;
  const quote = code[i];
  if (quote !== '"' && quote !== "'" && quote !== "`") return i;
  for (let at = i + 1; at < code.length; at++) {
    if (code[at] === "\\") at++;
    // A quote that is not closed on its line was part of a regular expression.
    else if (code[at] === quote || (code[at] === "\n" && quote !== "`")) return at + 1;
  }
  return i + 1;
};

/** "A", "type A", and "A as B", each with the comments before it. */
const readNames = (body) => {
  const names = [];
  let start = 0;
  for (let i = 0; i <= body.length; i++) {
    if (body[i] === "/") i = Math.max(i, skip(body, i) - 1);
    if (i < body.length && body[i] !== ",") continue;
    const text = body.slice(start, i).trim();
    const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").trim();
    if (code) names.push({ text, name: /^(?:type\s+)?([\w$]+)/.exec(code)[1] });
    start = i + 1;
  }
  return names;
};

/** The imports from the framework in a file: `{ start, end, kind, isType, names, source, quote, text }`. `names` is null for "* as". */
export const readImports = (code) => {
  const imports = [];
  const whole = [];
  for (let i = 0; i < code.length; i++) {
    if ((code[i] === "i" || code[i] === "e") && !WORD.test(code[i - 1] ?? " ") && code[i - 1] !== ".") {
      STATEMENT.lastIndex = i;
      const found = STATEMENT.exec(code);
      if (found) {
        const [text, kind, type, what, quote, source] = found;
        imports.push({ start: i, end: i + text.length, kind, isType: Boolean(type), names: what[0] === "{" ? readNames(what.slice(1, -1)) : null, source, quote, text });
        i += text.length - 1;
        continue;
      }
    }
    WHOLE.lastIndex = i;
    const found = WHOLE.exec(code);
    if (found && BEFORE_WHOLE.test(code.slice(Math.max(0, i - 30), i))) whole.push({ start: i, source: found[2], quote: found[1], name: found[3] });
    const end = skip(code, i);
    if (end > i) i = end - 1;
  }
  return { imports, whole };
};
