import { endOf, startOf, unwrap } from "./syntax.js";

const partOf = (node) => {
  switch (node.type) {
    case "CallExpression": return unwrap(node.callee);
    case "AssignmentExpression": return unwrap(node.left);
    case "UpdateExpression": return unwrap(node.argument);
    default: return node;
  }
};

/** What an editor underlines: `Text` in `Text("a")`, and not the whole call, which may go on for a page. */
export const placeOfName = (node, code) => {
  const start = startOf(partOf(node));
  if (/Function/.test(node.type) && code.startsWith("async", start)) return { start, end: start + "async".length };
  return { start, end: endOf(partOf(node)) };
};
