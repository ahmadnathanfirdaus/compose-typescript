import { endOf, isFunction, startOf, unwrap } from "../syntax.js";

/** The statement of a composable that holds the callback, or null when there is no block to put a line into. */
const statementAround = (callback, { file, places, composition }) => {
  let statement = callback;
  for (const p of file.around(callback)) {
    // What is read above it would come from another provider.
    if (p.type === "CallExpression" && unwrap(p.callee).name === "CompositionLocalProvider") return null;
    if (p.type === "BlockStatement" && isFunction(file.parentOf(p))) {
      const fn = file.parentOf(p);
      const { kind } = places.placeOf(fn);
      if ((kind === "named" || kind === "unknown") && composition.composes(fn)) return statement;
    }
    statement = p;
  }
  return null;
};

/** `onClick: () => LocalRouter.current.navigate("/")` reads it too late. A const above the statement does not. */
export const readBefore = (node, { file, places, composition, code }) => {
  if (node.type !== "MemberExpression") return [];
  const local = unwrap(node.object).name;
  const name = local.slice("Local".length).replace(/^[A-Z]/, (letter) => letter.toLowerCase());
  const callback = places.ownerOf(node);
  const statement = statementAround(callback, { file, places, composition });
  if (!statement || !file.isFree(name)) return [];
  const start = startOf(statement);
  const indent = /(?:^|\n)([ \t]*)$/.exec(code.slice(0, start))?.[1];
  const reads = composition.all().filter((read) => read.name === `${local}.current` && places.ownerOf(read.node) === callback);
  return [{
    title: `Read ${local}.current before, while composing`,
    edits: [
      { start, end: start, text: `const ${name} = ${local}.current;${indent === undefined ? " " : `\n${indent}`}` },
      ...reads.map((read) => ({ start: startOf(read.node), end: endOf(read.node), text: name })),
    ],
  }];
};
