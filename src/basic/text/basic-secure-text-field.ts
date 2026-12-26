import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { BasicTextField, type BasicTextFieldProps } from "./basic-text-field.ts";
import type { DecorationBox, TextFieldState } from "./decoration.ts";
import { PasswordVisualTransformation } from "./visual-transformation.ts";

export interface SecureTextFieldState extends TextFieldState {
  /** Whether the characters are shown. */
  isVisible: boolean;
  /** Shows the characters, or hides them again. */
  toggleVisibility: () => void;
}

export interface BasicSecureTextFieldProps extends Omit<BasicTextFieldProps, "type" | "visualTransformation" | "decorationBox"> {
  /** Shows the characters. Only for a button outside the field; one in the decorationBox gets `isVisible` and `toggleVisibility`. */
  visible?: boolean;
  decorationBox?: DecorationBox<SecureTextFieldState>;
}

/** While the characters are shown it is an ordinary field, and some browsers send its text away to check the spelling. */
const secret = Modifier.attrs({ spellcheck: "false", autocapitalize: "off", autocorrect: "off" });

/**
 * For passwords. The browser hides the characters, so password managers keep working. Set `autocomplete` to
 * "current-password" or "new-password".
 */
export const BasicSecureTextField = ({ visible, decorationBox, ...p }: BasicSecureTextFieldProps): void => {
  const shown = remember(() => mutableStateOf(false));
  const isVisible = visible ?? shown.value;
  const toggleVisibility = remember(() => () => { shown.value = !shown.value; });
  BasicTextField({
    ...p,
    inputModifier: secret.then(p.inputModifier),
    visualTransformation: isVisible ? undefined : PasswordVisualTransformation(),
    decorationBox: decorationBox && ((field, state) => decorationBox(field, { ...state, isVisible, toggleVisibility })),
  });
};
