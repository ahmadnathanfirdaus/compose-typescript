import { Element, ExpandableContent, Modifier, type FieldIds, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { variantModifier } from "../typography/typography.ts";
import { messageMotion, type ControlMessage } from "./control-message.ts";

export interface FormHelperTextDefaults extends Look<"content" | "error"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { formHelperText: FormHelperTextDefaults }
}
export interface FormHelperTextProps extends WithModifier, FormHelperTextDefaults, Pick<ControlMessage, "animationSpec"> {
  /** From rememberField(): lets the control say this text too. */
  field?: FieldIds;
  /** It says what is wrong. */
  invalid?: boolean;
  /** false draws it in the color of something that is off. Default: true */
  enabled?: boolean;
  /** In line with the text of an outlined or a filled field. */
  contained?: boolean;
  /** Default: "medium" */
  size?: "small" | "medium";
}

/** Help or an error below a control. It grows into its place, and shrinks out of it when there is no text any more. */
export const FormHelperText = (text: string | null | undefined, props: FormHelperTextProps = {}): void => {
  const p = { ...props, ...lookFor("formHelperText", props) };
  const { colors = {}, invalid, enabled = true, contained, field } = p;
  const color = invalid ? colors.error ?? Colors.errorText : colors.content ?? (enabled ? Colors.textSecondary : Colors.textDisabled);
  const look = variantModifier("caption").css({ "text-align": "start" }).color(color).attrs({ id: field?.messageId ?? undefined });
  ExpandableContent(Boolean(text), () => Element("p", {
    // Inside, so the room above it comes and goes with the text.
    modifier: Modifier.margin({ top: p.size === "small" ? 4 : 3, horizontal: contained ? 14 : 0 }), text: text!,
  }), { modifier: look.overrideWith(lookModifier(p)).overrideWith(p.modifier), animationSpec: messageMotion(p.animationSpec) });
};
