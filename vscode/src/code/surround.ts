import type { Parameter } from "../catalog/catalog.ts";
import { placeAfter, type Change, type Edit, type Refusal } from "./edits.ts";
import { addImports } from "./imports.ts";
import { indentAt, isOneLine, layoutOf, reindent } from "./layout.ts";
import { findTarget, type Target } from "./target.ts";
import { declaredBy, isFunction, usesOf, walk, type Source } from "./tree.ts";

/** A composable to put around something. */
export interface Wrapper {
  name: string;
  parameters: Parameter[];
  /** Where it is imported from. Undefined when the file has it already. */
  from?: string;
}
export interface Options {
  /** One step of indentation, as the editor says. */
  unit?: string;
}

/** What to write before and after the content: `["AnimatedVisibility(visible, ", ")"]`. */
const callOf = ({ name, parameters }: Wrapper): { open: string; close: string; first?: string } => {
  const at = parameters.findIndex(({ kind }) => kind === "content");
  const before = parameters.slice(0, at).flatMap((p) => {
    if (p.kind === "value") return [p.text ?? "undefined"];
    return p.required ? [`{ ${p.required} }`] : [];
  });
  // Without options in front, a composable takes its content alone. Only a value in between needs a place.
  const after = parameters.slice(at + 1).filter((p) => !p.optional && (p.kind === "value" || p.required)).map((p) => (p.kind === "value" ? p.text : `{ ${p.required} }`));
  const open = `${name}(${before.map((text) => `${text}, `).join("")}`;
  return { open, close: `${after.map((text) => `, ${text}`).join("")})`, first: before[0] };
};

/** Why these statements cannot move into a function of their own, or null. */
export const whyNotMovable = (source: Source, { nodes, block }: Target): string | null => {
  let reason: string | null = null;
  for (const node of nodes) {
    walk(node, (each) => {
      if (isFunction(each)) return false;
      if (each.type === "ReturnStatement") reason = "There is a return in the selection. It would leave only the new content, and not the composable.";
      if (/^(Break|Continue)Statement$/.test(each.type) && !source.around(each).some((p) => nodes.some((n) => n.start <= p.start && n.end >= p.end) && /^(For|While|DoWhile|Switch)/.test(p.type))) {
        reason = `There is a ${each.type === "BreakStatement" ? "break" : "continue"} in the selection that belongs to the loop around it.`;
      }
      if (each.type === "AwaitExpression" || each.type === "YieldExpression") reason = "Composing cannot wait, so there cannot be an await in the content of a composable.";
    });
  }
  if (reason || !block) return reason;
  const end = nodes.at(-1)!.end;
  const names = nodes.flatMap(declaredBy).filter((name) => usesOf(source, name, block).some((use) => use.start > end || use.end < nodes[0].start));
  return names.length ? `${names.join(", ")} is used outside of the selection too. Leave its declaration out, or select everything that uses it.` : null;
};

export const surround = (source: Source, from: number, to: number, wrapper: Wrapper, { unit }: Options = {}): Change | Refusal => {
  const target = findTarget(source, from, to);
  if (!target) return { problem: "There is no composable here. Put the cursor on one, or select some." };
  const problem = whyNotMovable(source, target);
  if (problem) return { problem };

  const { code } = source;
  const layout = layoutOf(source, { unit });
  const { open, close, first } = callOf(wrapper);
  const body = code.slice(target.start, target.end);
  const only = target.nodes.length === 1 && target.nodes[0].type === "ExpressionStatement" ? target.nodes[0].expression : null;
  let text: string;
  if (target.isExpression) text = `${open}() => ${body}${close}`;
  // `if (a) Text("b");` stays on its line.
  else if (!target.block && only) text = `${open}() => ${code.slice(only.start, only.end)}${close}${code.slice(only.end, target.end)}`;
  else if (target.block && isOneLine(code, target.block.start, target.block.end)) text = `${open}() => { ${body} }${close}${layout.semi}`;
  else {
    const base = indentAt(code, target.start);
    const inner = base + layout.unit;
    // A comment at the end of the line stays with what it is about.
    text = `${open}() => {${layout.eol}${inner}${reindent(source, target.start, target.end, base, inner)}${layout.eol}${base}}${close}${layout.semi}`;
  }
  const edit: Edit = { start: target.start, end: target.end, text };
  const edits = [...(wrapper.from ? addImports(source, [{ name: wrapper.name, from: wrapper.from }]) : []), edit];
  if (!first) return { edits, selection: { start: placeAfter(edits, edit, 0), end: placeAfter(edits, edit, wrapper.name.length) } };
  const start = placeAfter(edits, edit, wrapper.name.length + 1);
  return { edits, selection: { start, end: start + first.length } };
};
