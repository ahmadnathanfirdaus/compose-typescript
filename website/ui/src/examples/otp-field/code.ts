import { mutableStateOf, remember } from "compose-typescript";
import { OtpField } from "compose-typescript/ui";

const Verify = () => {
  const code = remember(() => mutableStateOf(""));
  const error = remember(() => mutableStateOf<string | null>(null));
  OtpField({
    label: "Code from the message",
    value: code.value,
    groups: [3, 3],
    onValueChange: (text) => {
      code.value = text;
      error.value = null;
    },
    // A real app would ask its server here.
    onComplete: (text) => {
      if (text !== "123456") error.value = "This code is not right. Try 123456.";
    },
    error: error.value,
    supportingText: code.value === "123456" ? "That is the one." : "Six digits",
  });
};
export default Verify;
