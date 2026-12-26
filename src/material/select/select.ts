import {
  BasicCombobox, BasicSelect, Element, fadeIn, fadeOut, key, Modifier, scaleIn, type ModifierChain, type PhysicalSide, type SelectOption, type SelectOptionGroup,
} from "../../framework.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { DROP_DOWN } from "../form/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { FieldFrame, type FieldBox, type FrameProps } from "../text-field/field-frame.ts";
import { inputPadding, type FieldColors, type FieldDefaults, type FieldParts } from "../text-field/field-look.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { themeMotion } from "../transitions/theme-motion.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { groupHeading, listLook, rowLook } from "./list-look.ts";

/** `selected` is the color behind chosen options. `list` floats below the field, `option` is one of its rows, and `group` the name above some. */
export interface SelectDefaults extends Look<FieldColors | "selected", FieldParts | "arrow" | "list" | "option" | "group">, FieldDefaults {
  /** The list of the browser instead of one of our own. On phones it is the one that people know from everywhere else. */
  native?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { select: SelectDefaults }
}
/** What a Select for one choice and one for several have in common. */
export interface SelectOptions extends Omit<FrameProps, "colors" | "parts">, SelectDefaults {
  /** Choices, and groups of choices with a title. */
  options: readonly (SelectOption | SelectOptionGroup)[];
  /** Shows while nothing is chosen, and keeps the label up. */
  placeholder?: string;
  /** Draws an option. By default its label. */
  optionContent?: (option: SelectOption, state: { isSelected: boolean }) => void;
  /** Draws what is chosen, e.g. as chips. By default the labels, with commas. */
  renderValue?: (chosen: readonly SelectOption[]) => void;
  /** Shows the choice, but nobody can change it. */
  readOnly?: boolean;
  /** Forms send the value under this name, and several values as several entries. */
  name?: string;
  /** Called when people leave the field. */
  onBlur?: () => void;
}
export interface OneChoiceSelectProps extends SelectOptions {
  /** With true, people choose several, and `value` is a list. Default: false */
  multiple?: false;
  /** The `value` of the chosen option, and "" while nothing is chosen. A list with `multiple`. */
  value: string;
  /** Gets the new value. */
  onValueChange: (value: string) => void;
}
export interface SeveralChoicesSelectProps extends SelectOptions {
  multiple: true;
  native?: false;
  value: readonly string[];
  onValueChange: (value: string[]) => void;
}
export type SelectProps = OneChoiceSelectProps | SeveralChoicesSelectProps;

interface Choice extends SelectOption {
  group?: string;
}
const flat = (options: SelectOptions["options"]): Choice[] =>
  options.flatMap((o): Choice[] => ("options" in o ? o.options.map((option) => ({ ...option, group: o.label, enabled: o.enabled !== false && option.enabled !== false })) : [o]));

const arrowLook = (p: SelectProps, enabled: boolean, isOpen: boolean): ModifierChain => {
  const m = Modifier.position("absolute").css({ "inset-inline-end": (p.variant ?? "outlined") === "standard" ? "0" : "7px", top: "calc(50% - .5em)", "pointer-events": "none" }).transition(createTransition("rotate", { duration: "shortest" }))
    .color(!enabled ? Colors.actionDisabled : p.colors?.icon ?? (p.colors?.container ? "inherit" : Colors.actionActive));
  return (isOpen ? m.css({ rotate: "180deg" }) : m).overrideWith(p.parts?.arrow);
};
/** The text ends before the arrow. */
const paddingWithArrow = (p: SelectProps, hasStart: boolean, hasEnd: boolean): Record<string, string> =>
  ({ ...inputPadding(p, { hasStart, hasEnd }), "padding-inline-end": hasEnd ? "0px" : (p.variant ?? "outlined") === "standard" ? "24px" : "32px" });

/** Out of the edge that touches the field. */
const motion = {
  enter: (side: PhysicalSide) => fadeIn().plus(scaleIn({ initialScale: 0.75, transformOrigin: side === "top" ? "bottom" : "top" })), exit: () => fadeOut(), animationSpec: themeMotion("shorter"),
};

/**
 * One of several, or several with `multiple`. The keyboard works as in the list of the browser: letters look for an option, Space and Enter
 * open the list and choose.
 *
 *   Select({ label: "Size", options: [{ value: "s", label: "Small" }, { value: "l", label: "Large" }], ...form.field("size") });
 *
 * For a list to search in, take an Autocomplete.
 */
export const Select = (props: SelectProps): void => {
  const p = { ...props, ...lookFor("select", props) } as SelectProps;
  const enabled = isEnabledHere(p.enabled);
  const isUp = p.multiple ? p.value.length > 0 : p.value !== "";
  const { endAdornment } = p;
  // The arrow is at the very end, so something else keeps its distance from it.
  const end = endAdornment === undefined ? undefined : p.parts?.endAdornment ?? Modifier.margin({ right: 32 });
  FieldFrame({ ...p, parts: { ...p.parts, ...(end && { endAdornment: end }) } }, enabled, isUp || Boolean(p.placeholder), (box) => (p.native && !p.multiple ? NativeControl(p, enabled, box) : ListControl(p, enabled, box)));
};

const NativeControl = (p: OneChoiceSelectProps, enabled: boolean, { field, modifier, around }: FieldBox): void => {
  Element("div", { modifier }, () => around(() => {
    BasicSelect({
      value: p.value, options: p.options, onValueChange: p.onValueChange, placeholder: p.placeholder ?? (p.value === "" ? " " : undefined), name: p.name, required: p.required, enabled,
      modifier: Modifier.css({
        ...paddingWithArrow(p, p.startAdornment !== undefined, p.endAdornment !== undefined), appearance: "none", "-webkit-appearance": "none", border: "0", margin: "0", "background-color": "transparent", "border-radius": "inherit",
        cursor: enabled ? "pointer" : "default", width: "100%", "min-width": "16px", height: "auto", "line-height": "inherit", "text-overflow": "ellipsis", "box-sizing": "border-box",
      }).then(field.controlModifier).overrideWith(p.parts?.input),
    });
    SvgIcon(DROP_DOWN, { modifier: arrowLook(p, enabled, false) });
  }));
};

const ListControl = (p: SelectProps, enabled: boolean, { field, modifier, around }: FieldBox): void => {
  const { parts = {}, renderValue, optionContent } = p;
  const options = flat(p.options);
  const values: readonly string[] = p.multiple ? p.value : p.value === "" ? [] : [p.value];
  const chosen = values.flatMap((value) => options.find((o) => o.value === value) ?? []);
  const ends = [p.startAdornment !== undefined, p.endAdornment !== undefined] as const;
  const padding = paddingWithArrow(p, ...ends);
  // What people see is drawn, and the text in the field is for screen readers. It still lies over all of it, so it takes the presses.
  const isDrawn = renderValue !== undefined && chosen.length > 0;
  const input = Modifier.css({ "background-color": "transparent", cursor: enabled ? "pointer" : "default", "text-overflow": "ellipsis", "user-select": "none", "-webkit-user-select": "none", "caret-color": "transparent", ...padding })
    .css(isDrawn ? { position: "absolute", inset: "0", width: "100%", height: "100%", opacity: "0", "z-index": "1" } : { height: "auto", "min-height": "1.4375em", "box-sizing": "content-box", "min-width": "16px" });

  BasicCombobox<Choice>({
    accepts: "select", value: chosen.map((o) => o.label).join(", "), onValueChange: () => {}, options, optionText: (o) => o.label, optionKey: (o) => o.value, optionEnabled: (o) => o.enabled !== false,
    optionGroup: options.some((o) => o.group !== undefined) ? (o) => o.group : undefined, isSelected: (o) => values.includes(o.value), multiple: p.multiple, maxOptions: Infinity,
    onSelect: ({ value }) => {
      if (p.multiple) p.onValueChange(values.includes(value) ? values.filter((x) => x !== value) : [...values, value]);
      else if (value !== p.value) p.onValueChange(value);
    },
    field, enabled, readOnly: p.readOnly, required: p.required, onBlur: p.onBlur, placeholder: p.placeholder || " ", modifier: modifier.css({ cursor: enabled ? "pointer" : "default" }).overrideWith(parts.field),
    inputModifier: input.overrideWith(parts.input), matchFieldWidth: true, listModifier: listLook(8).padding({ vertical: 8 }).overrideWith(parts.list), ...motion,
    optionModifier: (_, state) => rowLook(state, { color: p.colors?.selected, modifier: parts.option }), groupHeading: groupHeading(-8, parts.group),
    decorationBox: (text, { isExpanded }) => around(() => {
      if (isDrawn) {
        Element("div", { modifier: Modifier.css({ ...padding, flex: "1 1 auto", "min-width": "0", "min-height": "1.4375em", "box-sizing": "content-box" }), attrs: { "aria-hidden": "true" } }, () => InheritText(() => renderValue(chosen)));
      }
      text();
      SvgIcon(DROP_DOWN, { modifier: arrowLook(p, enabled, isExpanded) });
      if (p.name && enabled) for (const value of values.length ? values : [""]) key(value, () => Element("input", { attrs: { type: "hidden", name: p.name, value, disabled: p.multiple && !values.length } }));
    }),
  }, (option, { isSelected }) => InheritText(() => {
    if (optionContent) optionContent(option, { isSelected });
    else Element("span", { text: option.label });
  }));
};
