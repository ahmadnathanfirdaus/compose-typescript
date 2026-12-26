import { isComposableName } from "../../transform-composables.js";
import { someInside, startOf } from "../syntax.js";

/** Nothing in it waits, so the word was only left over. */
const dropAsync = (fn, code) => {
  const word = /^async\s+/.exec(code.slice(startOf(fn)))?.[0];
  const isWaiting = someInside(fn, (node) => node.type === "AwaitExpression" || (node.type === "ForOfStatement" && node.await));
  if (!word || fn.returnType || isWaiting) return [];
  return [{ title: "Remove async", edits: [{ start: startOf(fn), end: startOf(fn) + word.length, text: "" }] }];
};

/** What comes after the first await is no longer composing. */
export const asyncComposable = {
  name: "async-composable",
  about: "Composables and content that are async.",
  check: ({ file, composition, code }) =>
    file.functions.filter((fn) => fn.async && composition.composes(fn)).flatMap((fn) => {
      const name = file.bindingOf(fn)?.id.name;
      const isNamed = name && isComposableName(name);
      if (!isNamed && !composition.isContent(fn)) return [];
      return [{
        node: isNamed ? file.bindingOf(fn).id : fn,
        message: `${isNamed ? name : "This content"} is async, but composing cannot wait.`,
        help: "Load the data in load() of the page, in a ViewModel, or in LaunchedEffect, and show what is there so far.",
        fixes: dropAsync(fn, code),
      }];
    }),
};
