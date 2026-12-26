import { emit, Modifier, type Content, type ModifierChain } from "../../framework.ts";
import { emitLoadingLabel, type PressProps } from "../../building-blocks/index.ts";
import { Spinner } from "../progress/spinner.ts";
import { Colors } from "../theme/theme.ts";

/** Seen by nobody, but the button keeps its width and its name. */
const hidden = (isHidden: boolean) => Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center" }).alpha(isHidden ? 0 : 1);
const MIDDLE = Modifier.position("absolute").css({ inset: "0", margin: "auto" }).color(Colors.actionDisabled);

/** Internal: the content, with a spinner in its place while loading. As it is for a button that never loads. */
export const withSpinner = (p: PressProps, content: Content, { isInMiddle = true, spinner }: { isInMiddle?: boolean; spinner?: ModifierChain } = {}): Content => {
  if (p.loading === undefined) return content;
  return () => {
    const isShown = Boolean(p.loading && isInMiddle);
    emit("span", hidden(isShown).toProps(), content);
    if (isShown) Spinner(16, MIDDLE.overrideWith(spinner));
    emitLoadingLabel(p);
  };
};
