import type { TransformedText, VisualTransformation } from "./visual-transformation.ts";

export interface Edit {
  value: string;
  /** In the value, not in the text on screen. */
  caret: number;
}

interface EditedField {
  /** The value and the text on screen before the edit. */
  value: string;
  shown: TransformedText;
  /** What is in the field now. */
  typed: string;
  caret: number;
  /** The key that deletes backward or forward, as in InputEvent.inputType. */
  inputType?: string;
}

/**
 * Works out what an edit of the text on screen means for the value. Everything behind the caret is still as it was,
 * which tells exactly what was replaced, however the edit was made: a key, pasting, or autofill.
 */
export const applyEdit = ({ value, shown, typed, caret, inputType = "" }: EditedField, transformation: VisualTransformation): Edit => {
  const before = shown.text;
  const kept = Math.min(typed.length - caret, before.length);
  let start = 0;
  while (start < Math.min(caret, before.length - kept) && before[start] === typed[start]) start++;
  const { transformedToOriginal } = shown.offsetMapping;
  let from = transformedToOriginal(start);
  let to = transformedToOriginal(before.length - kept);
  const inserted = typed.slice(start, typed.length - kept);

  if (!inserted && from === to && before.length > typed.length) {
    // Only a separator was deleted. It would come right back, so the character next to it goes instead.
    if (inputType.endsWith("Forward")) to = Math.min(value.length, to + 1);
    else from = Math.max(0, from - 1);
  }
  const clean = transformation.clean ? transformation.clean(inserted, from === 0) : inserted;
  const next = value.slice(0, from) + clean + value.slice(to);
  return { value: transformation.limit?.(next) ?? next, caret: from + clean.length };
};
