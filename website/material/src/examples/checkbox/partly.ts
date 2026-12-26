import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Checkbox, Stack } from "compose-typescript/material";

const TOOLS = ["Screwdrivers", "Soldering iron", "Sewing machine"];

const Partly = () => {
  const packed = remember(() => mutableStateOf([TOOLS[0]]));
  const isAll = packed.value.length === TOOLS.length;
  const toggle = (tool: string, on: boolean) => {
    const others = packed.value.filter((each) => each !== tool);
    packed.value = on ? [...others, tool] : others;
  };
  Stack({ alignItems: "flex-start" }, () => {
    Checkbox({
      label: "All tools are packed",
      checked: isAll,
      indeterminate: packed.value.length > 0 && !isAll,
      onCheckedChange: (on) => (packed.value = on ? TOOLS : []),
    });
    Stack({ modifier: Modifier.padding({ left: 24 }) }, () => {
      for (const tool of TOOLS) key(tool, () => {
        Checkbox({
          label: tool,
          checked: packed.value.includes(tool),
          onCheckedChange: (on) => toggle(tool, on),
        });
      });
    });
  });
};
export default Partly;
