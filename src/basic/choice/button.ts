import { emit, type Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { longClick } from "./long-click.ts";
import { pressReset } from "./press-reset.ts";

/** What every kind of button has. */
export interface PressProps extends WithModifier {
  /** What a press does. */
  onClick?: () => void;
  /** false switches it off. Default: true */
  enabled?: boolean;
  /** "submit" sends the form around it. Default: "button" */
  type?: "button" | "submit";
  /**
   * Ignores presses while something is on its way. The button keeps the focus, and it does not submit its form. Pass
   * false before and after, rather than leaving it out.
   */
  loading?: boolean;
  /** Announced when loading starts, e.g. "Saving". */
  loadingLabel?: string;
}

/** Internal: the <button> itself, with what the browser draws still in place. Not a composable, so it costs no extra scope. */
export const emitButton = (p: PressProps, modifier: ModifierChain, content: Content): void => {
  const { onClick, enabled = true, type = "button", loading } = p;
  const m = modifier.toProps();
  const click = loading ? (e: Event) => e.preventDefault() : onClick && (() => onClick());
  emit("button", {
    ...m,
    attrs: { type, disabled: !enabled, ...(loading && { "aria-disabled": "true", "aria-busy": "true" }), ...m.attrs },
    on: { ...m.on, ...(click && { click }) },
  }, content);
};

const HIDDEN = Modifier.position("absolute").size(1).css({ overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap" });
/** Internal: says that loading started. Screen readers only announce changes inside an element that was already there. */
export const emitLoadingLabel = ({ loading, loadingLabel }: PressProps): void => {
  if (loadingLabel) emit("span", { ...HIDDEN.attr("role", "status").toProps(), text: loading ? loadingLabel : "" });
};

export interface ButtonState {
  isEnabled: boolean;
  isLoading: boolean;
}
export interface BasicButtonProps extends PressProps {
  /** Name for screen readers when the content is not text, or not enough. */
  contentDescription?: string;
  /** Long press, right click, the menu key, Shift+F10, or Shift+Enter. Hard to discover, so offer it in another place too. */
  onLongClick?: () => void;
  /** Written as an instruction, because people hear it: "Hold to delete". */
  onLongClickLabel?: string;
}
/** A <button> without a look. For something that goes to another page, use Link. */
export const BasicButton = (p: BasicButtonProps, content: (state: ButtonState) => void): void => {
  const { enabled = true, loading = false, contentDescription, onLongClick } = p;
  let modifier = pressReset().attrs({ "aria-label": contentDescription });
  if (p.loadingLabel) modifier = modifier.position("relative");
  if (onLongClick) modifier = modifier.then(longClick(onLongClick, p.onLongClickLabel));
  emitButton(p, modifier.then(p.modifier), () => {
    content({ isEnabled: enabled, isLoading: loading });
    emitLoadingLabel(p);
  });
};
