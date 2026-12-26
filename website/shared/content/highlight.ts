/**
 * A small tokenizer for the code on these pages. It runs at build time, so visitors download colored text and no
 * highlighter. It does not understand the languages; it only knows what a word, a text, and a comment look like.
 */
export type TokenKind = "" | "keyword" | "string" | "comment" | "number" | "composable";
export type Token = readonly [kind: TokenKind, text: string];
export type Language = "ts" | "js" | "json" | "bash" | "html" | "text";

const KEYWORDS = new Set([
  "as", "async", "await", "break", "case", "catch", "class", "const", "constructor", "continue", "default", "else", "export", "extends", "false",
  "finally", "for", "from", "function", "get", "if", "implements", "import", "in", "instanceof", "interface", "let", "new", "null", "of",
  "override", "private", "protected", "readonly", "return", "satisfies", "static", "super", "switch", "this", "throw", "true", "try", "type",
  "typeof", "undefined", "void", "while", "yield",
]);

/** The rule of the compiler: a capital letter, or these names when it returns a value. See plugin/transform-composables.js. */
const COMPOSABLE = /^(?:[A-Z]\w*|remember(?:[A-Z]\w*)?|[a-z]\w*AsState|retain|produceState|updateTransition)$/;
const BUILTIN = new Set(["Array", "BigInt", "Boolean", "Date", "Error", "Function", "Number", "Object", "RangeError", "RegExp", "String", "Symbol", "SyntaxError", "TypeError"]);

interface Rule {
  kind: TokenKind | ((text: string, after: string, before: string) => TokenKind);
  pattern: RegExp;
}

/** A name before "(", also with types in between: `mutableStateOf<State<string>>(`. */
const isCall = (after: string): boolean => {
  let at = 0;
  let depth = 0;
  while (at < after.length) {
    const char = after[at++];
    if (char === "<") depth++;
    else if (char === ">") {
      // The end of the types around this name, so the "(" belongs to another one.
      if (--depth < 0) return false;
    } else if (!depth) return char === "(";
    else if (char === "(" || char === ";") return false;
  }
  return false;
};

const TS: Rule[] = [
  { kind: "comment", pattern: /\/\/[^\n]*|\/\*[\s\S]*?\*\//y },
  { kind: "string", pattern: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y },
  { kind: "number", pattern: /\b\d[\d_]*(?:\.\d+)?\b/y },
  {
    kind: (word, after, before) => {
      // `props.type` and `{ type: "submit" }` are names, whatever they are elsewhere.
      if (/\.$/.test(before) || /^\??:(?!:)/.test(after)) return "";
      if (KEYWORDS.has(word)) return "keyword";
      return COMPOSABLE.test(word) && !BUILTIN.has(word) && isCall(after) && !/\bnew\s+$/.test(before) ? "composable" : "";
    },
    pattern: /[A-Za-z_$][\w$]*/y,
  },
];
const JSON_RULES: Rule[] = [
  { kind: (_text, after) => (/^\s*:/.test(after) ? "" : "string"), pattern: /"(?:\\.|[^"\\\n])*"/y },
  { kind: "number", pattern: /-?\b\d+(?:\.\d+)?\b/y },
  { kind: "keyword", pattern: /\b(?:true|false|null)\b/y },
];
const BASH: Rule[] = [
  { kind: "comment", pattern: /(?<=^|\s)#[^\n]*/y },
  { kind: "string", pattern: /"(?:\\.|[^"\\])*"|'[^']*'/y },
  { kind: (_text, _after, before) => (/(?:^|\n|&&\s*|\|\s*)$/.test(before) ? "keyword" : ""), pattern: /[\w./-]+/y },
];
const HTML: Rule[] = [
  { kind: "comment", pattern: /<!--[\s\S]*?-->/y },
  { kind: "keyword", pattern: /<\/?[a-z][\w-]*|\/?>/y },
  { kind: (_text, _after, before) => (before.endsWith("=") ? "string" : ""), pattern: /"[^"]*"/y },
];
const RULES: Record<Exclude<Language, "text">, Rule[]> = { ts: TS, js: TS, json: JSON_RULES, bash: BASH, html: HTML };

/** Neighbours of one kind become one token, which keeps the page small. */
const append = (tokens: [TokenKind, string][], kind: TokenKind, text: string): void => {
  const last = tokens.at(-1);
  // White space has no color, so it can stay with what is before it.
  if (last && (last[0] === kind || !text.trim())) last[1] += text;
  else tokens.push([kind, text]);
};

const run = (code: string, rules: Rule[], tokens: [TokenKind, string][]): void => {
  let at = 0;
  while (at < code.length) {
    if (rules === TS && code[at] === "`") {
      at = template(code, at, tokens);
      continue;
    }
    let length = 1;
    let kind: TokenKind = "";
    for (const rule of rules) {
      rule.pattern.lastIndex = at;
      const text = rule.pattern.exec(code)?.[0];
      if (!text) continue;
      length = text.length;
      kind = typeof rule.kind === "string" ? rule.kind : rule.kind(text, code.slice(at + length), code.slice(0, at));
      break;
    }
    append(tokens, kind, code.slice(at, at + length));
    at += length;
  }
};

/** `text ${code} text`: the part between the braces is code again. Returns where the template ends. */
const template = (code: string, start: number, tokens: [TokenKind, string][]): number => {
  let at = start + 1;
  let from = start;
  while (at < code.length && code[at] !== "`") {
    if (code[at] === "\\") at += 2;
    else if (code[at] === "$" && code[at + 1] === "{") {
      append(tokens, "string", code.slice(from, at));
      const end = endOfBraces(code, at + 1);
      run(code.slice(at, end), TS, tokens);
      at = from = end;
    } else at++;
  }
  append(tokens, "string", code.slice(from, at + 1));
  return at + 1;
};
const endOfBraces = (code: string, open: number): number => {
  let depth = 0;
  for (let at = open; at < code.length; at++) {
    if (code[at] === "{") depth++;
    if (code[at] === "}" && --depth === 0) return at + 1;
  }
  return code.length;
};

export const highlight = (code: string, language: Language): Token[] => {
  if (language === "text") return [["", code]];
  const tokens: [TokenKind, string][] = [];
  run(code, RULES[language], tokens);
  return tokens;
};

/** The code again, for the copy button. */
export const plainCode = (tokens: readonly Token[]): string => tokens.map(([, text]) => text).join("");
