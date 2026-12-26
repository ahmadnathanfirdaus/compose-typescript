import { BasicFieldLabel, BasicTextField, Column, Modifier, rememberField, type WithModifier } from "compose-typescript";
import { theme } from "../theme.ts";

const { colors, corners, space } = theme;
const LOOK = Modifier.fillMaxWidth().padding({ horizontal: 12, vertical: 11 }).border(2, colors.ink).borderRadius(corners.control).background("transparent");

export interface TextFieldProps extends WithModifier {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}
/** A label with a field below it. BasicTextField is the <input>, and rememberField() connects the two for screen readers. */
export const TextField = ({ label, value, onValueChange, modifier }: TextFieldProps) => {
  const field = rememberField({ label });
  Column({ modifier: Modifier.css({ gap: space.s }).then(modifier), horizontalAlignment: "stretch" }, () => {
    BasicFieldLabel(field);
    BasicTextField({ field, value, onValueChange, modifier: LOOK });
  });
};
