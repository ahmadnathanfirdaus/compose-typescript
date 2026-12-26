import {
  mutableStateOf, remember, rememberTreeState, type TreeNode,
} from "compose-typescript";
import { RichTreeView, Stack, Typography } from "compose-typescript/material";

const NODES: TreeNode[] = [
  {
    id: "lamp", label: "Desk lamp", children: [
      { id: "plan", label: "Plan.pdf" },
      {
        id: "photos", label: "Photos",
        children: [{ id: "cable", label: "Cable.jpg" }],
      },
    ],
  },
  // Its children only come when somebody opens it.
  { id: "radio", label: "Radio", isBranch: true },
  { id: "rules", label: "Rules of the house.txt" },
];
/** Stands in for a server that needs a moment. */
const loadChildren = async (): Promise<TreeNode[]> => {
  await new Promise((done) => setTimeout(done, 700));
  return [
    { id: "circuit", label: "Circuit.pdf" }, { id: "dial", label: "Dial.jpg" },
  ];
};

const Manual = () => {
  const tree = rememberTreeState({ initiallyExpanded: ["lamp"] });
  const chosen = remember(() => mutableStateOf<string[]>(["plan"]));
  Stack({ spacing: 2 }, () => {
    RichTreeView({
      contentDescription: "Files", nodes: NODES, state: tree, loadChildren,
      selected: chosen.value, onSelectedChange: (ids) => { chosen.value = ids; },
    });
    Typography(`Chosen: ${chosen.value.join(", ") || "nothing"}`, {
      variant: "body2", color: "textSecondary",
    });
  });
};
export default Manual;
