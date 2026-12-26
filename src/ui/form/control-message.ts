import { Column, ExpandableContent, Modifier, rememberId, type ModifierChain, type WithModifier } from "../../framework.ts";
import type { Look } from "../look/customize.ts";
import { Colors, Typography } from "../theme/theme.ts";
import { motionOf, type Animated } from "../overlay/theme-speed.ts";
import { Text, type TextProps } from "../text/text.ts";

/** For controls that name themselves, such as a checkbox or a slider. */
/** `animationSpec` is for the message, which grows into its place. */
export interface ControlMessage extends Animated {
  /** Shown below, and marks the control as wrong. Pass null while there is none: a control that never had one has no room for it. */
  error?: string | null;
  /** A hint below. An error takes its place. */
  supportingText?: string;
}
type MessageLook = Look<"error", "message">;

/** Colors for a control with an error. Its line says so too, not only the text. */
export const withErrorLine = <P extends ControlMessage & Look<"error" | "border">>(p: P): P =>
  (p.error ? { ...p, colors: { ...p.colors, border: p.colors?.error ?? Colors.error } } : p);

/** The line below a field or a control. */
export const Message = (p: Animated, text: string | null | undefined, look: Pick<TextProps, "color" | "modifier">): void => {
  ExpandableContent(Boolean(text), () => Text(text!, { style: Typography.bodySmall, ...look }), { animationSpec: motionOf(p, "fast") });
};

export const ErrorText = (p: ControlMessage & MessageLook, id: string): void => {
  const text = p.error || p.supportingText;
  Message(p, text, { color: p.error ? p.colors?.error ?? Colors.error : Colors.muted, modifier: Modifier.id(id).overrideWith(p.parts?.message) });
};

export interface OwnModifiers {
  /** What people gave the component, unless the frame has it already. */
  modifier?: ModifierChain;
  /** For the native input. */
  input: ModifierChain;
}
/**
 * The frame depends on whether there is an `error` property or a hint, not on whether something is wrong. Otherwise the control would be made again with
 * the first mistake, and lose the focus.
 */
export const WithMessage = (p: ControlMessage & MessageLook & WithModifier, control: (own: OwnModifiers) => void): void => {
  if (p.error === undefined && !p.supportingText) return control({ modifier: p.modifier, input: Modifier });
  const id = rememberId("message");
  // The row of the control has air of its own.
  Column({ modifier: p.modifier }, () => {
    control({ input: Modifier.attrs({ "aria-invalid": p.error ? "true" : undefined, "aria-describedby": p.error || p.supportingText ? id : undefined }) });
    ErrorText(p, id);
  });
};
