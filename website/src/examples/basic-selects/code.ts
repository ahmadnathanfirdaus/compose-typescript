import {
  BasicOtpField, BasicText, Modifier, mutableStateOf, remember,
} from "compose-typescript";

const Code = () => {
  const code = remember(() => mutableStateOf(""));
  const message = remember(() => mutableStateOf("Type any four digits."));
  BasicOtpField(
    {
      label: "Code from the message",
      length: 4,
      value: code.value,
      onValueChange: (text) => (code.value = text),
      onComplete: (text) => (message.value = `${text} would be checked now.`),
      modifier: Modifier.css({ gap: "8px" }),
      cellModifier: ({ isActive }) =>
        Modifier.size(44).css({
          display: "grid",
          "place-items": "center",
          "border-bottom": isActive ? "3px solid" : "1px solid",
        }),
    },
    ({ character }) => BasicText(character),
  );
  BasicText(message.value, { as: "p", modifier: Modifier.padding({ top: 12 }) });
};
export default Code;
