import { isComposableName } from "../../transform-composables.js";

/** What comes after the first await is no longer composing. */
export const asyncComposable = {
  name: "async-composable",
  check: ({ file, composition }) =>
    file.functions.filter((fn) => fn.async && composition.composes(fn)).flatMap((fn) => {
      const name = file.bindingOf(fn)?.id.name;
      const isNamed = name && isComposableName(name);
      if (!isNamed && !composition.isContent(fn)) return [];
      return [{
        node: isNamed ? file.bindingOf(fn).id : fn,
        message: `${isNamed ? name : "This content"} is async, but composing cannot wait.`,
        help: "Load the data in load() of the page, in a ViewModel, or in LaunchedEffect, and show what is there so far.",
      }];
    }),
};
