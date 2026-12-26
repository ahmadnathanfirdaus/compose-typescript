/** const count = remember(...) next to the imports: nothing is composing while a file loads. */
export const composableAtTopLevel = {
  name: "composable-at-top-level",
  check: ({ places, composition }) =>
    composition.all().filter(({ node }) => places.runsIn(node).kind === "module").map(({ node, name, isValue }) => ({
      node, message: `${name} is called while the file loads, and not inside a composable.`,
      help: name === "remember()" ? "Move it into a composable, or drop remember() to share one value with the whole app."
        : isValue ? "Move it into the composable that needs it."
        : "Move it into a composable.",
    })),
};
