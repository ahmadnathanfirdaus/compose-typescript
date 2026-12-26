import {
  Column, Modifier, mutableStateOf, remember, rememberTreeState, type TreeNode,
} from "compose-typescript";
import { Text, TreeView } from "compose-typescript/ui";

const NODES: TreeNode[] = [
  {
    id: "trips",
    label: "Trips",
    children: [
      { id: "flores", label: "Flores", children: [{ id: "map", label: "Map.pdf" }] },
      { id: "tickets", label: "Tickets.pdf" },
    ],
  },
  { id: "recipes", label: "Recipes", isBranch: true },
  { id: "letter", label: "Letter.txt" },
];

/** Stands in for a server that needs a moment. */
const loadChildren = async () => {
  await new Promise((done) => setTimeout(done, 700));
  return [{ id: "rendang", label: "Rendang.txt" }, { id: "soto", label: "Soto.txt" }];
};

const Files = () => {
  const tree = rememberTreeState({ initiallyExpanded: ["trips"] });
  const chosen = remember(() => mutableStateOf<string[]>(["tickets"]));
  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" }, () => {
    TreeView({
      label: "Files",
      nodes: NODES,
      state: tree,
      loadChildren,
      selected: chosen.value,
      onSelectedChange: (ids) => (chosen.value = ids),
    });
    Text(`Chosen: ${chosen.value.join(", ") || "nothing"}`, {
      modifier: Modifier.padding({ top: 12 }),
    });
  });
};
export default Files;
