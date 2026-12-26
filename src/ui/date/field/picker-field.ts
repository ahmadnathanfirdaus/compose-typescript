import { rememberId, Modifier, Icon, type Content } from "../../../framework.ts";
import { BasicPickerInput, type PickerFieldBehavior, type PickerFieldScope } from "../../../date/index.ts";
import { FieldBox, FieldIconButton, bareInput } from "../../form/field-box.ts";
import { FieldFrame, type FieldProps } from "../../form/field.ts";
import type { FieldLook, FieldVariant } from "../../form/field-look.ts";

/** What the date field and the time field add to an ordinary one. */
export interface PickerFieldOptions extends Omit<FieldProps, keyof PickerFieldBehavior>, FieldLook, PickerFieldBehavior {
  variant?: FieldVariant;
}

/** The label, the text with a button that opens a picker, and the message below. */
export const PickerFieldFrame = (p: PickerFieldOptions, field: PickerFieldScope, icon: string[]): void => {
  const [messageId, inputId, labelId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  const { enabled, button } = field;
  const error = p.error || field.problem;
  const invalid = Boolean(error) || p.invalid === true;
  const look: FieldLook = { shape: p.shape, textStyle: p.textStyle, contentPadding: p.contentPadding, colors: p.colors, parts: p.parts };
  const trailingIcon: Content = () => FieldIconButton(button, () => Icon(icon));
  // Large text must not make the field wider than its place.
  FieldFrame({ ...p, error, modifier: Modifier.widthIn({ min: 0 }) }, messageId, () => {
    FieldBox({ invalid, enabled, variant: p.variant, trailingIcon, look, modifier: Modifier.ref(field.anchor) }, () => {
      BasicPickerInput({
        field: { id: inputId, labelId: p.hideLabel ? null : labelId, messageId: error || p.supportingText ? messageId : null }, label: p.hideLabel ? p.label : undefined, invalid,
        modifier: bareInput({ trailingIcon }).overrideWith(p.parts?.input),
      });
    });
  }, { inputId, labelId });
};
