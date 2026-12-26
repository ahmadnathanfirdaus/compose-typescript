import { Arrangement, Column, Modifier } from "compose-typescript";
import { TextField } from "compose-typescript/ui";

const ignore = () => {};

const States = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      verticalArrangement: Arrangement.spacedBy(18),
      horizontalAlignment: "stretch",
    },
    () => {
      TextField({
        label: "With a hint",
        value: "",
        placeholder: "Empty",
        onValueChange: ignore,
        supportingText: "Says what belongs here",
      });
      TextField({
        label: "Wrong",
        value: "ana@",
        onValueChange: ignore,
        error: "This is not an email address.",
      });
      TextField({
        label: "Can be read, but not changed",
        value: "ORD-1042",
        readOnly: true,
        onValueChange: ignore,
      });
      TextField({
        label: "Switched off",
        value: "Bandung",
        enabled: false,
        onValueChange: ignore,
      });
      TextField({
        label: "Filled, for toolbars",
        variant: "filled",
        value: "Quieter",
        onValueChange: ignore,
      });
    },
  );
};
export default States;
