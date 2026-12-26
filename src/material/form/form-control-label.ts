import { Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";
import { isEnabledHere, provideEnabled } from "./enabled.ts";
import { RequiredStar } from "./form-label.ts";

export type LabelPlacement = "end" | "start" | "top" | "bottom";
export interface FormControlLabelDefaults extends Look<"content" | "error", "label"> {
  /** Where the label is, seen from the control. Default: "end" */
  labelPlacement?: LabelPlacement;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { formControlLabel: FormControlLabelDefaults }
}
export interface FormControlLabelProps extends WithModifier, FormControlLabelDefaults {
  /** The name of the control. Content for more than a text, such as one with a link in it. */
  label: string | Content;
  /** false switches the control inside off too. */
  enabled?: boolean;
  /** Adds a star, which screen readers skip, because the control says it by itself. */
  required?: boolean;
  /** Something is wrong with the control. */
  invalid?: boolean;
}

/** The control has room around it, so it goes to the edge, and the next label keeps its distance. */
const PLACES: Record<LabelPlacement, { direction: string; start: number; end: number }> = {
  end: { direction: "row", start: -11, end: 16 }, start: { direction: "row-reverse", start: 16, end: -11 },
  top: { direction: "column-reverse", start: 16, end: 16 }, bottom: { direction: "column", start: 16, end: 16 },
};

/**
 * A name next to a control. A press on the name counts as one on the control. Checkbox, Radio, and Switch do this themselves with
 * `label`, so this is for controls of your own, and for several of them:
 *
 *   FormControlLabel({ label: "Agree" }, () => Checkbox({ checked, onCheckedChange }));
 */
export const FormControlLabel = (props: FormControlLabelProps, control: Content): void => {
  const p = { ...props, ...lookFor("formControlLabel", props) };
  const { label, labelPlacement = "end", colors = {}, invalid } = p;
  const enabled = isEnabledHere(p.enabled);
  const { direction, start, end } = PLACES[labelPlacement];
  const row = Modifier.css({
    display: "inline-flex", "align-items": "center", "vertical-align": "middle", "flex-direction": direction, cursor: enabled ? "pointer" : "default", "-webkit-tap-highlight-color": "transparent",
    "margin-inline": `${start}px ${end}px`,
  }).overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding }));
  let text: ModifierChain = variantModifier("body1").css({ "min-width": "0", "overflow-wrap": "break-word" });
  if (!enabled) text = text.color(Colors.textDisabled);
  else if (colors.content) text = text.color(colors.content);
  Element("label", { modifier: row.overrideWith(p.modifier) }, () => {
    provideEnabled(enabled, control);
    Element("span", { modifier: text.overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(p.parts?.label) }, () => {
      InheritText(typeof label === "string" ? () => Typography(label) : label);
      if (p.required) RequiredStar(invalid ? colors.error ?? Colors.errorText : undefined);
    });
  });
};
