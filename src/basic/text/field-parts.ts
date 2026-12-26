import { key } from "../../runtime/composer.ts";
import { remember, rememberId } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { BasicText, type BasicTextProps } from "./basic-text.ts";

/** The ids that connect a field with its label and its message. null leaves the connection out. */
export interface FieldIds {
  id: string | null;
  labelId: string | null;
  messageId: string | null;
}

export interface FieldOptions {
  /** What the field is for. BasicFieldLabel shows it. */
  label: string;
  /** What is wrong with the value. It marks the field as invalid, and takes the place of the supporting text. */
  error?: string | null;
  /** Help that stays below the field. */
  supportingText?: string | null;
}

export interface Field extends FieldIds {
  label: string;
  /** The error, or else the supporting text. */
  message: string | null;
  isInvalid: boolean;
  /** For a control that has no `field` of its own, such as a checkbox: the id, the name, and the message. */
  controlModifier: ModifierChain;
}

/** Leaves out what is not set, because it would hide an attribute from the modifier. */
export const givenAttributes = <T extends object>(attributes: T): Partial<T> =>
  Object.fromEntries(Object.entries(attributes).filter(([, value]) => value != null && value !== false)) as Partial<T>;

/** What screen readers have to know about a field: its name, its message, and whether something is wrong. */
export const fieldAttributes = (field: FieldIds | undefined, isInvalid: boolean | undefined) => ({
  "aria-invalid": isInvalid ? "true" : undefined,
  "aria-describedby": field?.messageId ?? undefined,
  id: field?.id ?? undefined,
  "aria-labelledby": field?.labelId ?? undefined,
});

/**
 * Connects a field with its label and its message, wherever they are drawn:
 *
 *   const field = rememberField({ label: "Email", error: state.emailError });
 *   BasicFieldLabel(field);
 *   BasicTextField({ field, value, onValueChange });
 *   BasicFieldMessage(field);
 */
export const rememberField = ({ label, error, supportingText }: FieldOptions): Field => {
  const [id, labelId, messageId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  return remember(label, error, supportingText, () => {
    const message = error || supportingText || null;
    const isInvalid = Boolean(error);
    const ids = { id, labelId, messageId: message ? messageId : null };
    return { ...ids, label, message, isInvalid, controlModifier: Modifier.attrs(fieldAttributes(ids, isInvalid)) };
  });
};

/** The <label> of a field. Clicking it goes to the field. */
export const BasicFieldLabel = (field: Field, props: Omit<BasicTextProps, "as"> = {}): void => {
  BasicText(field.label, { ...props, as: "label", modifier: Modifier.attrs({ for: field.id!, id: field.labelId! }).then(props.modifier) });
};

/** The error or the supporting text of a field, and nothing when there is neither. Errors are read aloud when they appear. */
export const BasicFieldMessage = (field: Field, props: BasicTextProps = {}): void => {
  const { message, messageId, isInvalid } = field;
  if (!message) return;
  // A new element for an error: screen readers often miss a text that only becomes an alert later.
  key(isInvalid ? "error" : "supporting", () => {
    BasicText(message, { as: "p", ...props, modifier: Modifier.attrs({ id: messageId!, role: isInvalid ? "alert" : undefined }).then(props.modifier) });
  });
};
