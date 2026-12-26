import { transformedText, type VisualTransformation } from "./visual-transformation.ts";

const SLOTS: Record<string, RegExp> = { "#": /\d/, A: /\p{L}/u, "*": /[\p{L}\d]/u };

const cache = new Map<string, VisualTransformation>();

/**
 * Fills a pattern: # is a digit, A a letter, * either of them, and everything else is shown as it is.
 *
 *   PatternVisualTransformation("#### #### #### ####")   "42424" is shown as "4242 4"
 *   PatternVisualTransformation("+62 ###-####-####")     pasting the whole number works too
 */
export const PatternVisualTransformation = (pattern: string): VisualTransformation => {
  let own = cache.get(pattern);
  if (!own) cache.set(pattern, (own = create(pattern)));
  return own;
};

const create = (pattern: string): VisualTransformation => {
  const marks = [...pattern];
  const slots = marks.filter((c) => c in SLOTS);
  if (!slots.length) throw new Error(`The pattern "${pattern}" has no place for a character. Use # for a digit, A for a letter, or * for either.`);
  const lead = pattern.slice(0, marks.findIndex((c) => c in SLOTS));
  const kinds = [...new Set(slots)].map((c) => SLOTS[c]);

  return {
    filter: (value) => {
      let text = "";
      const places: number[] = [];
      let at = 0;
      for (const mark of marks) {
        // Signs only appear once something follows them, otherwise Backspace would have nothing to delete.
        if (at >= value.length) break;
        if (mark in SLOTS) {
          places.push(text.length);
          text += value[at++];
        } else {
          text += mark;
        }
      }
      return transformedText(text, places);
    },
    clean: (typed, atStart) => {
      const own = atStart && lead.trim() && typed.trim().startsWith(lead.trim()) ? typed.trim().slice(lead.trim().length) : typed;
      return [...own].filter((c) => kinds.some((kind) => kind.test(c))).join("");
    },
    limit: (value) => value.slice(0, slots.length),
  };
};
