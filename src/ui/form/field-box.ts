import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors, Motion, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { fieldBorder } from "./field.ts";

/** What can be placed around the text of a field. */
export interface FieldDecoration {
  /** An Icon, or a FieldIconButton. */
  leadingIcon?: Content;
  trailingIcon?: Content;
  /** Text before the value that is not part of it, e.g. "Rp". */
  prefix?: string;
  suffix?: string;
  /** "filled" has a background and only a line below. */
  variant?: "outlined" | "filled";
}

export const isDecorated = (p: FieldDecoration): boolean => Boolean(p.leadingIcon || p.trailingIcon || p.prefix || p.suffix);

/** For an element with the attribute data-k-field: it shows the focus in place of the text inside it, because it looks like the field. */
export const useFieldCss = widgetCss("field", [
  "@supports selector(:has(*)){[data-k-field] :is(input,textarea):focus-visible{outline:none}" +
  "[data-k-field]:has(:is(input,textarea):focus-visible){outline:2px solid var(--k-primary);outline-offset:2px}}",
]);

const slot = Modifier.css({ display: "flex", "align-items": "center", "justify-content": "center", "min-width": "44px", "flex-shrink": "0" }).color(Colors.muted);
const affix = Modifier.css({ "flex-shrink": "0", "white-space": "nowrap" }).color(Colors.muted);
const filled = (invalid: boolean) => Modifier.background(Colors.surfaceVariant).border(1, "transparent")
  .borderRadius(`${Shapes.small} ${Shapes.small} 0 0`).shadow(`inset 0 -1px 0 ${invalid ? Colors.error : Colors.muted}`);

/** The text itself fills the box, so a click anywhere in it reaches the field. */
export const bareInput = (p: FieldDecoration): ModifierChain => Modifier.padding({ vertical: 10 })
  .css({
    flex: "1 1 0", "min-width": "0", "align-self": "stretch", border: "0", margin: "0", background: "none", "border-radius": "inherit",
    "padding-inline-start": p.leadingIcon ? "0" : p.prefix ? "6px" : "12px", "padding-inline-end": p.trailingIcon ? "0" : p.suffix ? "6px" : "12px",
  });

export interface FieldBoxProps extends FieldDecoration, WithModifier {
  invalid: boolean;
  /** Before the text and on the same lines, e.g. chosen items. The text then wraps along with them. */
  chips?: Content;
}
/** Border and decorations around the text of a field. */
export const FieldBox = (p: FieldBoxProps, input: Content): void => {
  useFieldCss();
  Element("div", {
    modifier: fieldBorder(p.invalid).css({ display: "flex", "align-items": "center", ...(p.chips && { "flex-wrap": "wrap" }) })
      .then(p.variant === "filled" ? filled(p.invalid) : undefined).then(p.modifier),
    attrs: { "data-k-field": "" },
    // Pressing an icon must not take the focus away for a moment. The label then still passes the click on to the field.
    on: { mousedown: (e) => { if (!(e.target as HTMLElement).closest("input,textarea,button,a")) e.preventDefault(); } },
  }, () => {
    if (p.leadingIcon) Element("span", { modifier: slot }, p.leadingIcon);
    p.chips?.();
    if (p.prefix) Element("span", { modifier: affix.css({ "padding-inline-start": p.leadingIcon ? "0" : "12px" }), text: p.prefix });
    input();
    if (p.suffix) Element("span", { modifier: affix.css({ "padding-inline-end": p.trailingIcon ? "0" : "12px" }), text: p.suffix });
    if (p.trailingIcon) Element("span", { modifier: slot }, p.trailingIcon);
  });
};

export interface FieldIconButtonProps extends WithModifier {
  /** Required, because icons have no text. */
  contentDescription: string;
  onClick: () => void;
  enabled?: boolean;
  /** For a button that stays on, such as "show password". */
  pressed?: boolean;
}
const buttonLook = Modifier
  .css({ display: "grid", "place-items": "center", border: "0", background: "none", cursor: "pointer", color: "inherit" })
  .size(44).padding(0).borderRadius(Shapes.small).transition(`background ${Motion.fast}`)
  .hover((m) => m.background(Colors.surfaceVariant)).focus((m) => m.css({ "outline-offset": "-4px" }));

/** A button inside a field. Pressing it with the mouse or a finger leaves the focus, and the keyboard of a phone, where it was. */
export const FieldIconButton = (p: FieldIconButtonProps, icon: Content): void => {
  Element("button", {
    modifier: buttonLook.then(p.modifier),
    attrs: { type: "button", "aria-label": p.contentDescription, "aria-pressed": p.pressed === undefined ? null : String(p.pressed), disabled: p.enabled === false },
    on: { mousedown: (e) => e.preventDefault(), click: () => p.onClick() },
  }, icon);
};
