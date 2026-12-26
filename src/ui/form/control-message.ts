import { Column, Modifier, rememberId, type ModifierChain, type WithModifier } from "../../framework.ts";
import type { Look } from "../look/customize.ts";
import { Colors, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";

/** For controls that name themselves, such as a checkbox or a slider. */
export interface ControlMessage {
  /** Shown below, and marks the control as wrong. Pass null while there is none: a control that never had one has no room for it. */
  error?: string | null;
}
type MessageLook = Look<"error", "message">;

/** Colors for a control with an error. Its line says so too, not only the text. */
export const withErrorLine = <P extends ControlMessage & Look<"error" | "border">>(p: P): P =>
  (p.error ? { ...p, colors: { ...p.colors, border: p.colors?.error ?? Colors.error } } : p);

export const ErrorText = (p: ControlMessage & MessageLook, id: string): void => {
  if (p.error) Text(p.error, { style: Typography.bodySmall, color: p.colors?.error ?? Colors.error, modifier: Modifier.id(id).overrideWith(p.parts?.message) });
};

export interface OwnModifiers {
  /** What people gave the component, unless the frame has it already. */
  modifier?: ModifierChain;
  /** For the native input. */
  input: ModifierChain;
}
/**
 * The frame depends on whether there is an `error` property, not on what it says. Otherwise the control would be made again with
 * the first mistake, and lose the focus.
 */
export const WithMessage = (p: ControlMessage & MessageLook & WithModifier, control: (own: OwnModifiers) => void): void => {
  if (p.error === undefined) return control({ modifier: p.modifier, input: Modifier });
  const id = rememberId("message");
  // The row of the control has air of its own.
  Column({ modifier: p.modifier }, () => {
    control({ input: p.error ? Modifier.attrs({ "aria-invalid": "true", "aria-describedby": id }) : Modifier });
    ErrorText(p, id);
  });
};
