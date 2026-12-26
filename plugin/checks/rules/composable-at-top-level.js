import { endOf, isFunction, startOf, unwrap } from "../syntax.js";

/** `const count = remember(() => mutableStateOf(0))` becomes `const count = mutableStateOf(0)`. */
const dropRemember = (call, { file, code }) => {
  const [make, ...rest] = call.arguments;
  const value = isFunction(make) && !make.async && make.body.type !== "BlockStatement" ? unwrap(make.body) : null;
  if (!value || value.type === "SequenceExpression" || rest.length || file.placeOf(call).parent.type !== "VariableDeclarator") return [];
  return [{ title: "Drop remember() and share one value with the whole app", edits: [{ start: startOf(call), end: endOf(call), text: code.slice(startOf(value), endOf(value)) }] }];
};

/** const count = remember(...) next to the imports: nothing is composing while a file loads. */
export const composableAtTopLevel = {
  name: "composable-at-top-level",
  about: "Composables and remember() that run while the file loads.",
  check: ({ places, composition, file, code }) =>
    composition.all().filter(({ node }) => places.runsIn(node).kind === "module").map(({ node, name, isValue }) => ({
      node, message: `${name} is called while the file loads, and not inside a composable.`,
      help: name === "remember()" ? "Move it into a composable, or drop remember() to share one value with the whole app."
        : isValue ? "Move it into the composable that needs it."
        : "Move it into a composable.",
      fixes: name === "remember()" ? dropRemember(node, { file, code }) : [],
    })),
};
