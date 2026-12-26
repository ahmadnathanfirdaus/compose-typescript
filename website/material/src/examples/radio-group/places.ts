import { mutableStateOf, remember } from "compose-typescript";
import { Radio, RadioGroup } from "compose-typescript/material";

const Places = () => {
  const place = remember(() => mutableStateOf("hall"));
  RadioGroup(
    {
      label: "Where do we meet?",
      value: place.value,
      onValueChange: (next) => (place.value = next),
    },
    () => {
      Radio({ value: "hall", label: "The hall behind the library" });
      Radio({
        value: "school",
        label: "The school",
        helperText: "The door is on the side of the playground.",
      });
      Radio({ value: "yard", label: "The yard, in summer", enabled: false });
    },
  );
};
export default Places;
