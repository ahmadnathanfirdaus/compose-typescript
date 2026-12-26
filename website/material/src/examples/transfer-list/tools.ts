import { mutableStateOf, remember } from "compose-typescript";
import { TransferList } from "compose-typescript/material";

const TOOLS = [
  { id: "screwdriver", label: "Screwdriver" },
  { id: "pliers", label: "Pliers" },
  { id: "iron", label: "Soldering iron" },
  { id: "meter", label: "Meter" },
  { id: "glue", label: "Wood glue" },
  { id: "saw", label: "Saw, on loan", enabled: false },
];

const Tools = () => {
  const packed = remember(() => mutableStateOf(["pliers"]));
  TransferList({
    options: TOOLS,
    labels: { available: "In the cupboard", chosen: "In the box" },
    value: packed.value,
    onValueChange: (next) => (packed.value = next),
    showSelectAll: true,
    helperText: "The box goes to the hall on Friday.",
  });
};
export default Tools;
