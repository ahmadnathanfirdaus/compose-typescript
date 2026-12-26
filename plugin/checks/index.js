import { createComposition } from "./composition.js";
import { createPlaces } from "./places.js";
import { asyncComposable } from "./rules/async-composable.js";
import { composableAtTopLevel } from "./rules/composable-at-top-level.js";
import { composableInCallback } from "./rules/composable-in-callback.js";
import { loopWithoutKey } from "./rules/loop-without-key.js";
import { lowercaseComposable } from "./rules/lowercase-composable.js";
import { stateWriteWhileComposing } from "./rules/state-write-while-composing.js";
import { placeOfName } from "./name-place.js";
import { readSilenced } from "./silence.js";
import { readSourceFile } from "./source-file.js";
import { createStateFacts } from "./state.js";
import { endOf, startOf } from "./syntax.js";

/** Each rule is `{ name, about, check }`. The names are used in comments and by ESLint, so they stay as they are. */
export const RULES = [composableInCallback, composableAtTopLevel, loopWithoutKey, stateWriteWhileComposing, lowercaseComposable, asyncComposable];

/**
 * Finds mistakes with composables in one file. `ast` is a tree in the ESTree format, with or without types, and
 * `code` the text it was made from. Gives back `[{ rule, start, end, name, message, help, fixes }]`, first in the file first.
 *
 * `start` and `end` hold the whole mistake, and `name` is `{ start, end }` of the part to underline. A fix is
 * `{ title, edits: [{ start, end, text }] }`. It changes what the code does, so a person has to choose it.
 *
 * A warning that is wrong costs more than a mistake that is missed, so whatever is unclear is left alone.
 * Nothing in this folder knows Vite or Node, because editors use the same rules.
 */
export const checkComposables = (ast, code) => {
  const file = readSourceFile(ast);
  const places = createPlaces(file);
  const composition = createComposition(file, places);
  const context = { ast, code, file, places, composition, state: createStateFacts(file, composition) };
  const isSilenced = readSilenced(code);
  return RULES
    .flatMap(({ name, check }) => check(context).map(({ node, message, help, fixes = [] }) => ({
      rule: name, start: startOf(node), end: endOf(node), name: placeOfName(node, code), message, help, fixes,
    })))
    .filter(({ rule, start }) => !isSilenced(rule, start))
    .sort((a, b) => a.start - b.start);
};
