import {
  BasicFieldLabel, BasicFieldMessage, BasicTextField, Box, Column, Element, Icon, Modifier, Row, rememberField,
  type BasicTextFieldProps, type FieldOptions,
} from "../src/framework.ts";

type FieldProps = Pick<BasicTextFieldProps, "value" | "onValueChange"> & FieldOptions;

export const UnderlinedField = ({ value, onValueChange, ...about }: FieldProps) => {
  const field = rememberField(about);
  Column(() => {
    BasicFieldLabel(field);
    BasicTextField({
      field, value, onValueChange,
      modifier: Modifier.fillMaxWidth().padding({ vertical: 8 }).css({ border: "0", "border-bottom": `2px solid ${field.isInvalid ? "crimson" : "gray"}`, background: "none" }),
    });
    BasicFieldMessage(field, { color: field.isInvalid ? "crimson" : "dimgray" });
  });
};

export const FloatingLabelField = ({ value, onValueChange, ...about }: FieldProps) => {
  const field = rememberField(about);
  BasicTextField({
    field, value, onValueChange,
    modifier: Modifier.css({ border: "1px solid gray", "border-radius": "8px", padding: "22px 12px 6px" }),
    decorationBox: (text, { isFocused }) => Box(() => {
      text();
      BasicFieldLabel(field, { modifier: Modifier.css({ "transform-origin": "left", transition: "transform 150ms", transform: isFocused || value ? "translateY(-16px) scale(0.75)" : "translateY(-8px)" }) });
    }),
  });
};

const LENS = ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16.5 16.5 21 21"];
const CROSS = ["M6 6l12 12", "M18 6 6 18"];

export const SearchField = ({ value, onValueChange, onSearch }: Pick<FieldProps, "value" | "onValueChange"> & { onSearch?: () => void }) => {
  BasicTextField({
    label: "Search", type: "search", value, onValueChange, onSubmit: onSearch,
    modifier: Modifier.css({ background: "#eee", "border-radius": "999px", padding: "8px 16px" }),
    decorationBox: (text) => Row({ verticalAlignment: "center", modifier: Modifier.css({ gap: "8px" }) }, () => {
      Icon(LENS);
      text();
      if (value) Element("button", { modifier: Modifier.css({ border: "0", background: "none" }), attrs: { type: "button", "aria-label": "Clear" }, on: { click: () => onValueChange("") } }, () => Icon(CROSS));
    }),
  });
};
