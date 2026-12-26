import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Chip, Select, Stack } from "compose-typescript/material";

const HELPERS = ["Ana", "Budi", "Citra", "Dewi"].map((name) => ({
  value: name.toLowerCase(),
  label: name,
}));

const Several = () => {
  const helpers = remember(() => mutableStateOf(["ana", "citra"]));
  Select({
    label: "Who helps?",
    multiple: true,
    options: HELPERS,
    value: helpers.value,
    onValueChange: (next) => (helpers.value = next),
    renderValue: (chosen) => {
      Stack({ direction: "row", spacing: 0.5, wrap: true }, () => {
        for (const { value, label } of chosen) key(value, () => Chip({ label }));
      });
    },
    fullWidth: true,
    modifier: Modifier.widthIn({ max: 360 }),
  });
};
export default Several;
