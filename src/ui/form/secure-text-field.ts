import { remember, mutableStateOf, Icon, PasswordVisualTransformation } from "../../framework.ts";
import { lookFor } from "../look/customize.ts";
import { FieldIconButton } from "./field-box.ts";
import type { FieldLook } from "./field-look.ts";
import { TextField, type TextFieldProps } from "./text-field.ts";

const EYE = ["M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6"];
const CROSSED = [...EYE, "M4 4l16 16"];

declare module "../look/customize.ts" {
  interface ComponentLooks { secureTextField: FieldLook }
}
export interface SecureTextFieldProps extends Omit<TextFieldProps, "type" | "visualTransformation" | "trailingIcon"> {
  /** Name of the button that shows the characters, e.g. "Show password". Its state is read as pressed or not. */
  showLabel: string;
}
/** For passwords, with a button to check what was typed. Set `autocomplete` to "current-password" or "new-password". What a theme says about textField counts here too. */
export const SecureTextField = (p: SecureTextFieldProps): void => {
  const visible = remember(() => mutableStateOf(false));
  TextField({
    ...p, ...lookFor("secureTextField", p),
    visualTransformation: visible.value ? undefined : PasswordVisualTransformation(),
    trailingIcon: () => FieldIconButton({
      contentDescription: p.showLabel, pressed: visible.value, onClick: () => { visible.value = !visible.value; },
    }, () => Icon(visible.value ? CROSSED : EYE, { size: 20 })),
  });
};
