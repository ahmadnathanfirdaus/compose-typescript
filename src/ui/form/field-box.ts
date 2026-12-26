import { BasicButton, BasicToggleButton, touchTarget, widgetCss, Modifier, Element, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { quiet } from "../look/relief.ts";
import { Colors, Shapes, Sizes } from "../theme/theme.ts";
import { keyLook, useFieldCss, wellLook, type FieldLook, type FieldVariant, type KeyFieldLook } from "./field-look.ts";

/** What can be placed around the text of a field. */
export interface FieldDecoration {
  /** An Icon, or a FieldIconButton. */
  leadingIcon?: Content;
  trailingIcon?: Content;
  /** Text before the value that is not part of it, e.g. "Rp". */
  prefix?: string;
  suffix?: string;
  /** "outlined" has a line all around. "filled" is a quieter one for toolbars, with a line only at the bottom. */
  variant?: FieldVariant;
}

export const isDecorated = (p: FieldDecoration): boolean => Boolean(p.leadingIcon || p.trailingIcon || p.prefix || p.suffix);

const slot = Modifier.css({ display: "flex", "align-items": "center", "flex-shrink": "0" });
const affix = Modifier.css({ "flex-shrink": "0", "white-space": "nowrap" });

const bare = Modifier.padding({ vertical: 4, horizontal: 0 }).css({
  // Not "background", which would take the rule for text that was filled in by the browser away.
  flex: "1 1 0", "min-width": "0", "align-self": "stretch", border: "0", margin: "0", "background-color": "transparent", "border-radius": "inherit", appearance: "none",
});
/** The text itself fills the height of the box. */
export const bareInput = (_: FieldDecoration = {}): ModifierChain => bare;

/** Padding above and below the text of a TextArea, so its first line is where that of a TextField would be. */
export const LINE_PADDING = `max(8px, ${Sizes.control} - 2px - 1lh)`;
/** The text of a TextArea reaches the edge of the box, where the browser puts the scroll bar and the handle. */
export const bareArea = (p: FieldDecoration & FieldLook): ModifierChain => {
  const text = bare.padding({ vertical: p.contentPadding === undefined ? `calc(${LINE_PADDING} / 2)` : 0 });
  return isDecorated(p) ? text : text.padding({ horizontal: "var(--field-x)" }).margin({ horizontal: "calc(-1 * var(--field-x))" });
};

/**
 * Chips and the text wrap, and the icon at the end must not: alone on a new line it would be at the wrong end. So the text keeps room
 * free for it, which the icon then moves into.
 */
const useChipsCss = widgetCss("field-chips", [
  "[data-k-chips]>:is(button[role=combobox],input:not([type=hidden],[aria-hidden])){margin-inline-end:72px}[data-k-chips]>[data-k-chips-end]{margin-inline-start:-72px}",
]);

export interface FieldBoxProps extends FieldDecoration, WithModifier {
  invalid: boolean;
  enabled?: boolean;
  readOnly?: boolean;
  /** Before the text and on the same lines, e.g. chosen items. The text then wraps along with them. */
  chips?: Content;
  /** Several lines of text: icons, prefix, and suffix stay next to the first one. */
  isTall?: boolean;
  /** Pressing it opens something, so it is a key instead of a well. */
  opens?: { isOpen: boolean };
  look?: FieldLook | KeyFieldLook;
}
/** The box around the text of a field, with everything next to it. */
export const FieldBox = (p: FieldBoxProps, input: Content): void => {
  useFieldCss();
  if (p.chips) useChipsCss();
  const { invalid: isInvalid, enabled: isEnabled, look = {} } = p;
  const { colors = {}, parts = {} } = look;
  const base = p.opens ? keyLook({ isInvalid, isEnabled, isOpen: p.opens.isOpen }, look) : wellLook(p.variant, { isInvalid, isEnabled, isReadOnly: p.readOnly }, look);
  // Another box needs another quiet color, and nobody can tell which: then they are like the text.
  const beside = colors.container || colors.content ? "inherit" : Colors.muted;
  const firstLine = Modifier.css(p.isTall ? { "align-self": "flex-start", "min-height": `max(${Sizes.control} - 2px, 1lh + 8px)`, display: "flex", "align-items": "center" } : {});
  const Icon = (icon?: Content, place?: ModifierChain) => { if (icon) Element("span", { modifier: slot.color(colors.icon ?? beside).then(firstLine).then(place).overrideWith(parts.icon) }, icon); };
  const Affix = (text: string | undefined, part?: ModifierChain) => { if (text) Element("span", { modifier: affix.color(beside).then(firstLine).overrideWith(part), text }); };
  Element("div", {
    modifier: base.css({ display: "flex", "align-items": "center", gap: "8px", cursor: isEnabled === false ? "not-allowed" : p.opens ? "pointer" : "text" })
      .then(p.chips ? Modifier.css({ "flex-wrap": "wrap", gap: "6px" }).padding(look.contentPadding ?? { horizontal: 6, vertical: 4 }) : undefined)
      .overrideWith(parts.field).then(p.modifier),
    attrs: { "data-k-field": p.opens ? "key" : "", "data-k-chips": p.chips && p.trailingIcon ? "" : undefined },
    // Pressing an icon must not take the focus away for a moment. The label then still passes the click on to the field.
    on: { mousedown: (e) => { if (!(e.target as HTMLElement).closest("input,textarea,button,a")) e.preventDefault(); } },
  }, () => {
    Icon(p.leadingIcon);
    p.chips?.();
    Affix(p.prefix, parts.prefix);
    input();
    Affix(p.suffix, parts.suffix);
    Icon(p.trailingIcon, p.chips && Modifier.attr("data-k-chips-end", ""));
  });
};

export interface FieldIconButtonLook extends Look<"container" | "content"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { fieldIconButton: FieldIconButtonLook }
}
export interface FieldIconButtonProps extends WithModifier, FieldIconButtonLook {
  /** Required, because icons have no text. */
  contentDescription: string;
  onClick: () => void;
  enabled?: boolean;
  /** For a button that stays on, such as "show password". */
  pressed?: boolean;
}
const buttonLook = Modifier.css({ display: "grid", "place-items": "center", "flex-shrink": "0" }).size(Sizes.small).padding(0).borderRadius(Shapes.extraSmall)
  // Its icon ends where the text of a field without a button would.
  .margin({ horizontal: "calc(-1 * min(8px, var(--field-x, 8px)))" })
  .then(quiet()).checked((m) => m.color(Colors.primaryText));

/** A button inside a field. Pressing it with the mouse or a finger leaves the focus, and the keyboard of a phone, where it was. */
export const FieldIconButton = (props: FieldIconButtonProps, icon: Content): void => {
  const p = { ...props, ...lookFor("fieldIconButton", props) };
  const { onClick, enabled, contentDescription, pressed, colors = {} } = p;
  const look = buttonLook.background(colors.container ?? "transparent").color("inherit").then(touchTarget())
    .overrideWith(lookModifier(p)).overrideWith(Modifier.css({ ...(colors.container && { background: colors.container }), ...(colors.content && { color: colors.content }) }));
  const shared = { enabled, contentDescription, modifier: look.on("mousedown", (e: MouseEvent) => e.preventDefault()).overrideWith(p.modifier) };
  if (pressed === undefined) BasicButton({ ...shared, onClick }, icon);
  else BasicToggleButton({ ...shared, checked: pressed, onCheckedChange: onClick }, icon);
};
