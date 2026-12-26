import {
  BasicText, BasicTreeView, Modifier, Row, mutableStateOf, remember,
  rememberTreeState, type TreeLabels, type TreeNode,
} from "compose-typescript";

const FILES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "main", label: "main.ts" },
      { id: "pages", label: "pages", children: [{ id: "home", label: "index.ts" }] },
    ],
  },
  { id: "readme", label: "README.md" },
];
const labels: TreeLabels = {
  rename: (name) => `New name for ${name}`,
  loading: "Loading",
  loaded: (name, count) => `${name}, ${count} items`,
  failed: (name) => `${name} could not be loaded`,
  cut: (names) => `${names.join(", ")} cut`,
  moved: (names, target) => `${names.join(", ")} moved to ${target ?? "the top"}`,
};

const Files = () => {
  const tree = rememberTreeState({ initiallyExpanded: ["src"] });
  const chosen = remember(() => mutableStateOf<string[]>(["main"]));
  BasicTreeView(
    {
      label: "Files",
      nodes: FILES,
      state: tree,
      labels,
      selected: chosen.value,
      onSelectedChange: (ids) => (chosen.value = ids),
      rowModifier: (_node, { level }) =>
        Modifier.padding({ vertical: 6, left: (level - 1) * 20 }),
    },
    (node, { isBranch, isExpanded, isSelected }) =>
      Row({ modifier: Modifier.css({ gap: "8px" }) }, () => {
        BasicText(isBranch ? (isExpanded ? "−" : "+") : "·");
        BasicText(node.label, {
          style: { fontWeight: isSelected ? 700 : 400 },
        });
      }),
  );
};
export default Files;
