import { isComposableName } from "../../transform-composables.js";
import { startOf } from "../syntax.js";

/** Renames it everywhere, when everywhere is this file and the word stands for nothing else in it. */
const rename = (binding, better, { file, code }) => {
  const { name } = binding.id;
  const places = new Map([binding.id, ...binding.uses].map((id) => [startOf(id), id]));
  if (!file.isFree(better) || code.match(new RegExp(`(?<![\\w$])${name.replaceAll("$", "\\$")}(?![\\w$])`, "g")).length !== places.size) return [];
  const edits = [...places.values()].map((id) => {
    const parent = file.parentOf(id);
    return { start: startOf(id), end: startOf(id) + name.length, text: parent.type === "Property" && parent.shorthand ? `${name}: ${better}` : better, isShared: parent.type === "ExportSpecifier" };
  });
  if (edits.some((edit) => edit.isShared)) return [];
  return [{ title: `Rename it to ${better}`, edits: edits.map(({ start, end, text }) => ({ start, end, text })) }];
};

/**
 * Composables are recognized by name. A function like `row(...)` that only puts others together works all the same,
 * and is a handy way to share a few lines. Once it remembers something, its calls have to be told apart, and they are not.
 */
export const lowercaseComposable = {
  name: "lowercase-composable",
  about: "Functions that remember something and are not named like a composable.",
  check: ({ ast, file, places, composition, state, code }) =>
    file.functions.flatMap((fn) => {
      const binding = file.bindingOf(fn);
      if (binding?.scope !== ast || isComposableName(binding.id.name) || places.placeOf(fn).kind !== "named") return [];
      const { name } = binding.id;
      const isExported = file.parentOf(binding.kind === "function" ? fn : file.parentOf(binding.node)).type === "ExportNamedDeclaration";
      const isCalled = binding.uses.some((use) => file.calls.some((call) => call.callee === use));
      if (!isExported && !isCalled) return [];
      const calls = composition.callsOf(fn);
      const held = calls.find((call) => state.holdsState(call, fn));
      if (!held) return [];
      const emits = calls.some((call) => composition.needsComposition(call) && /^[A-Z]/.test(file.calleeOf(call).name));
      const capital = name[0].toUpperCase() + name.slice(1);
      const better = emits ? capital : `remember${capital.replace(/^(Use|Get|Create|Make)(?=[A-Z])/, "")}`;
      return [{
        node: binding.id, message: `${name}() calls ${file.calleeOf(held).name}(), but its name does not say that it is a composable, so two calls of it can mix up what they remember.`,
        help: `Call it ${better}.`,
        fixes: isExported ? [] : rename(binding, better, { file, code }),
      }];
    }),
};
