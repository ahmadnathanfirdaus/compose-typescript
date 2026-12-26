import {
  BasicFieldLabel, BasicFieldMessage, BasicText, BasicTextField, Column,
  Modifier, Row, mutableStateOf, remember, rememberField,
} from "compose-typescript";

const LineField = () => {
  const email = remember(() => mutableStateOf(""));
  const isWrong = email.value !== "" && !email.value.includes("@");
  const field = rememberField({
    label: "Email", error: isWrong ? "An @ is missing" : undefined,
  });
  const line = `2px solid ${isWrong ? "crimson" : "gray"}`;
  Column(() => {
    BasicFieldLabel(field);
    BasicTextField({
      field, value: email.value, onValueChange: (v) => (email.value = v),
      modifier: Modifier.padding({ vertical: 8 })
        .css({ border: "0", "border-bottom": line, background: "none" }),
    });
    BasicFieldMessage(field);
  });
};

const PriceField = () => {
  const price = remember(() => mutableStateOf("25"));
  BasicTextField({
    label: "Price", value: price.value, inputMode: "numeric",
    onValueChange: (v) => (price.value = v),
    modifier: Modifier.border(1, "gray").borderRadius(20).padding(12),
    decorationBox: (text) => Row({ modifier: Modifier.css({ gap: "8px" }) }, () => {
      BasicText("$");
      text();
    }),
  });
};

const BasicFields = () => {
  Column({ modifier: Modifier.css({ gap: "20px" }) }, () => {
    LineField();
    PriceField();
  });
};

export default BasicFields;
