import type { ApiEntry, ApiParameter } from "../../plugins/api-reference.ts";
import type { ComponentReference, DocBlock, OptionRow } from "./blocks.ts";
import { highlight } from "./highlight.ts";
import { parseInline } from "./markdown.ts";
import { SUMMARIES } from "./summaries.ts";

/** Comments in the framework: paragraphs, with example code that is indented by two spaces or more. */
export const parseComment = (comment: string): DocBlock[] => {
  const blocks: DocBlock[] = [];
  let text: string[] = [];
  let code: string[] = [];
  const endText = () => {
    if (text.length) blocks.push({ kind: "text", content: parseInline(text.join(" ")) });
    text = [];
  };
  const endCode = () => {
    while (code.length && !code.at(-1)!.trim()) code.pop();
    if (code.length) blocks.push({ kind: "code", language: "ts", tokens: highlight(code.map((line) => line.slice(2)).join("\n"), "ts") });
    code = [];
  };
  for (const line of comment.split("\n")) {
    if (/^ {2,}/.test(line)) {
      endText();
      code.push(line);
    } else if (!line.trim()) {
      if (code.length) code.push("");
      else endText();
    } else {
      endCode();
      // A list in a comment keeps its lines apart.
      if (/^- /.test(line)) endText();
      text.push(line.trim());
    }
  }
  endText();
  endCode();
  return blocks;
};

/** What a component is, in one line: mostly the first sentence of its comment. */
export const summaryOf = ({ name, doc }: Pick<ApiEntry, "name" | "doc">): string =>
  SUMMARIES[name] ?? (/^(.+?(?<!\be\.g|\bi\.e|\be|\bi)[.:])(?:\s|$)/s.exec(doc)?.[1] ?? doc).replace(/\s+/g, " ").replace(/:$/, ".");

/** Names such as `p` and `__0` are private matters of the framework. */
const nameOf = (parameter: ApiParameter): string => (parameter.options.length && /^(?:p|a|_.*)$/.test(parameter.name) ? "props" : parameter.name);

const isPlainContent = (parameter: ApiParameter): boolean => parameter.name === "content" && parameter.type === "Content";

export const describeComponent = (entry: ApiEntry): ComponentReference => {
  const plain = entry.parameters.filter((p) => !p.options.length);
  const args: OptionRow[] = plain.map((p) => ({ name: p.name, type: p.type, required: p.required, doc: [] }));
  const options: OptionRow[] = entry.parameters.flatMap((p) => p.options)
    // What has to be there comes first; the rest stays in the order of its author.
    .toSorted((a, b) => Number(b.required) - Number(a.required))
    .map(({ name, type, required, doc }) => ({ name, type, required, doc: parseInline(doc) }));
  return {
    name: entry.name,
    from: entry.from,
    call: `${entry.name}(${entry.parameters.map((p) => `${nameOf(p)}${p.required ? "" : "?"}`).join(", ")})`,
    doc: parseComment(entry.doc),
    tables: [
      ...(plain.every(isPlainContent) ? [] : [{ title: "Arguments", rows: args }]),
      ...(options.length ? [{ title: "Options", rows: options }] : []),
    ],
  };
};
