import {
  mutableStateOf, remember, rememberTreeState, type TreeNode,
} from "compose-typescript";
import { RichTreeView } from "compose-typescript/material";

const TOOLS: TreeNode[] = [
  {
    id: "electric", label: "Electric", children: [
      { id: "tester", label: "Voltage tester" },
      { id: "iron", label: "Soldering iron" },
    ],
  },
  {
    id: "sewing", label: "Sewing", children: [
      { id: "machine", label: "Sewing machine" },
      { id: "scissors", label: "Scissors" },
    ],
  },
];

const Checks = () => {
  const tree = rememberTreeState({ initiallyExpanded: ["electric", "sewing"] });
  const packed = remember(() => mutableStateOf<string[]>(["electric", "scissors"]));
  RichTreeView({
    contentDescription: "Tools to bring", nodes: TOOLS, state: tree,
    checked: packed.value, onCheckedChange: (ids) => { packed.value = ids; },
  });
};
export default Checks;
