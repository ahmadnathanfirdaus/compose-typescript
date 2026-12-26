import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { BasicTextInput, type BasicFieldProps } from "./basic-text-field.ts";
import type { DecorationBox } from "./decoration.ts";

export interface BasicTextAreaProps extends BasicFieldProps {
  rows?: number;
  /** Grows with the text instead of scrolling, starting at `rows`. */
  autoGrow?: boolean;
  /** Where growing stops and scrolling starts. */
  maxRows?: number;
  /** Padding and border above and below the text together, when a modifier adds some. With autoGrow the rows come on top of it. */
  verticalPadding?: Size;
  /** Draws what is around the text. Call `field` where the text belongs. */
  decorationBox?: DecorationBox;
}

const growing = ({ rows = 1, maxRows, verticalPadding }: BasicTextAreaProps) => {
  const heightOf = (count: number) => `calc(${count} * 1lh${verticalPadding ? ` + ${px(verticalPadding)}` : ""})`;
  return Modifier.css({ "field-sizing": "content", resize: "none" })
    // One row is as high as the browser makes it anyway.
    .heightIn({ min: rows > 1 || verticalPadding ? heightOf(rows) : undefined, max: maxRows && heightOf(maxRows) });
};

/** One <textarea> without a look of its own. `decorationBox` works as in BasicTextField. */
export const BasicTextArea = (p: BasicTextAreaProps): void => {
  const ref = rememberElementRef<HTMLTextAreaElement>();
  const inputModifier = p.autoGrow ? (p.inputModifier ?? Modifier).then(growing(p)) : p.inputModifier;
  BasicTextInput({ ...p, inputModifier }, { tag: "textarea", inputRef: ref, attrs: { rows: p.rows ?? (p.autoGrow ? 1 : 4) } }, p.decorationBox);
  DisposableEffect(p.autoGrow, p.value, () => {
    const el = ref.current;
    if (!p.autoGrow || !el || globalThis.CSS?.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  });
};
