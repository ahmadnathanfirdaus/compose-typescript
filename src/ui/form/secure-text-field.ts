import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Icon } from "../media/media.ts";
import { FieldIconButton } from "./field-box.ts";
import { TextField, type TextFieldProps } from "./text-field.ts";
import { PasswordVisualTransformation } from "../../basic/text/visual-transformation.ts";

const EYE = ["M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6"];
const CROSSED = [...EYE, "M4 4l16 16"];

export interface SecureTextFieldProps extends Omit<TextFieldProps, "type" | "visualTransformation" | "trailingIcon"> {
  /** Name of the button that shows the characters, e.g. "Show password". Its state is read as pressed or not. */
  showLabel: string;
}
/** For passwords, with a button to check what was typed. Set `autocomplete` to "current-password" or "new-password". */
export const SecureTextField = (p: SecureTextFieldProps): void => {
  const visible = remember(() => mutableStateOf(false));
  TextField({
    ...p,
    visualTransformation: visible.value ? undefined : PasswordVisualTransformation(),
    trailingIcon: () => FieldIconButton({
      contentDescription: p.showLabel, pressed: visible.value, onClick: () => { visible.value = !visible.value; },
    }, () => Icon(visible.value ? CROSSED : EYE)),
  });
};
