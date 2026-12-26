import { Element, Modifier, type FieldIds, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { variantModifier } from "../typography/typography.ts";
import { labelMark } from "./form-css.ts";

export interface FormLabelDefaults extends Look<"content" | "error"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { formLabel: FormLabelDefaults }
}
export interface FormLabelProps extends WithModifier, FormLabelDefaults {
  /** "label" names a control, "legend" is the first child of a `<fieldset>`, and "span" is only text. Default: "label" */
  as?: "label" | "legend" | "span";
  /** From rememberField(): connects the label with the control. */
  field?: FieldIds;
  /** Adds a star, which screen readers skip, because the control says it by itself. */
  required?: boolean;
  /** false draws it in the color of something that is off. Default: true */
  enabled?: boolean;
  /** Something is wrong with what it names. */
  invalid?: boolean;
}

/** Internal: the star after the name of something that has to be filled in. */
export const RequiredStar = (color?: string): void => Element("span", { modifier: color ? Modifier.color(color) : undefined, attrs: { "aria-hidden": "true" }, text: "\u2009*" });

/**
 * The name above a control or above a group of them. Most components need none, because they have a `label` themselves. This one is for
 * what you put together yourself:
 *
 *   const field = rememberField({ label: "Color", error });
 *   FormLabel(field.label, { field });
 *   ColorPicker({ modifier: field.controlModifier });
 *   FormHelperText(field.message, { field, invalid: field.isInvalid });
 */
export const FormLabel = (text: string, props: FormLabelProps = {}): void => {
  const p = { ...props, ...lookFor("formLabel", props) };
  const { as = "label", field, colors = {}, invalid, enabled = true } = p;
  const color = invalid ? colors.error ?? Colors.errorText : colors.content ?? (enabled ? undefined : Colors.textDisabled);
  let m = labelMark().then(variantModifier("body1")).css({ "line-height": "1.4375em" });
  if (color) m = m.color(color);
  Element(as, {
    modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier), attrs: { ...(as === "label" && { for: field?.id ?? undefined }), id: field?.labelId ?? undefined },
  }, () => {
    Element("span", { text });
    if (p.required) RequiredStar();
  });
};
