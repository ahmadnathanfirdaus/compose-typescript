import { Element, key, mutableStateListOf, remember } from "compose-typescript";
import { Button, Chip, Stack, Typography } from "compose-typescript/material";

const TOOLS = ["Screwdriver", "Soldering iron", "Glue", "Multimeter"];

const Removable = () => {
  const tools = remember(() => mutableStateListOf(...TOOLS));
  Stack({ spacing: 2, alignItems: "flex-start" }, () => {
    Stack({ direction: "row", spacing: 1, wrap: true, as: "ul" }, () => {
      for (const tool of tools) key(tool, () => {
        Element("li", {}, () =>
          Chip({
            label: tool,
            onDelete: () => tools.remove(tool),
            deleteLabel: `Remove ${tool}`,
          }),
        );
      });
    });
    Button(
      {
        size: "small",
        enabled: tools.length < TOOLS.length,
        onClick: () => {
          tools.clear();
          tools.push(...TOOLS);
        },
      },
      () => Typography("Bring them back"),
    );
  });
};
export default Removable;
