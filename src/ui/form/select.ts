import { BasicSelect, Element, Icon, Modifier, px, rememberId, type Content, type SelectOptionGroup, type Size, type Sides } from "../../framework.ts";
import { lookFor } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { FieldFrame, fieldAria, type FieldProps } from "./field.ts";
import { keyLook, useFieldCss, type KeyFieldLook } from "./field-look.ts";

export interface Option {
  value: string;
  label: string;
  enabled?: boolean;
}

export interface SelectLook extends KeyFieldLook {}
declare module "../look/customize.ts" {
  interface ComponentLooks { select: SelectLook }
}

export interface SelectProps extends FieldProps, SelectLook {
  value: string;
  onValueChange: (value: string) => void;
  /** Choices, and groups of choices with a title. */
  options: readonly (Option | SelectOptionGroup)[];
  /** Empty first option, e.g. "Choose a service". */
  placeholder?: string;
  leadingIcon?: Content;
  /** Takes the place of the arrow. */
  trailingIcon?: Content;
}

/** Below the icons, so the whole key opens the list, and long texts end before them. */
const paddingOf = (padding: Size | Sides | undefined, hasIcon: boolean): Record<string, string> => {
  const all: Sides = typeof padding === "object" ? padding : { horizontal: padding ?? 12, vertical: padding ?? 4 };
  const start = px(all.left ?? all.horizontal ?? 0), end = px(all.right ?? all.horizontal ?? 0);
  return {
    "padding-top": px(all.top ?? all.vertical ?? 0), "padding-bottom": px(all.bottom ?? all.vertical ?? 0),
    "padding-inline-start": hasIcon ? `calc(${start} + 28px)` : start, "padding-inline-end": `calc(${end} + 26px)`,
  };
};
const bare = Modifier.css({
  appearance: "none", border: "0", margin: "0", background: "none", color: "inherit", "border-radius": "inherit", cursor: "inherit", width: "100%", "min-width": "0", "text-overflow": "ellipsis",
});
const slot = Modifier.position("absolute").css({ display: "flex", "align-items": "center", top: "0", bottom: "0", "pointer-events": "none" });

/** One of several. The list is the one of the browser, so it is as large and as usable as people know it. */
export const Select = (props: SelectProps): void => {
  const p = { ...props, ...lookFor("select", props) };
  const { colors = {}, parts = {}, contentPadding } = p;
  const messageId = rememberId("field");
  useFieldCss();
  FieldFrame(p, messageId, () => {
    const isInvalid = Boolean(p.error);
    const isEmpty = p.value === "" && Boolean(p.placeholder);
    const icon = (name: "start" | "end") => slot.css({ [`inset-inline-${name}`]: "var(--field-x)" }).color(colors.icon ?? (colors.container || colors.content ? "inherit" : Colors.muted)).overrideWith(name === "start" ? parts.icon : parts.arrow);
    Element("div", {
      modifier: keyLook({ isInvalid, isEnabled: p.enabled }, p).padding(0).css({ display: "grid", position: "relative" }).overrideWith(parts.field),
      attrs: { "data-k-field": "key" },
    }, () => {
      const aria = fieldAria(p, messageId);
      BasicSelect({
        value: p.value, onValueChange: p.onValueChange, options: p.options, placeholder: p.placeholder,
        name: p.name, required: p.required, enabled: p.enabled, contentDescription: aria["aria-label"] ?? undefined,
        modifier: bare.css(paddingOf(contentPadding, Boolean(p.leadingIcon))).color(isEmpty && !colors.content && !colors.container ? Colors.muted : "inherit")
          .attrs({ "aria-invalid": aria["aria-invalid"] ?? undefined, "aria-describedby": aria["aria-describedby"] ?? undefined }).overrideWith(parts.input),
      });
      if (p.leadingIcon) Element("span", { modifier: icon("start") }, p.leadingIcon);
      Element("span", { modifier: icon("end") }, p.trailingIcon ?? (() => Icon("M6 9l6 6 6-6", { size: 18 })));
    });
  });
};
