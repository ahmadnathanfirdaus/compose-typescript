import {
  BasicSpeedDial, BasicSpeedDialAction, BasicText, Modifier, Row, key,
  mutableStateOf, remember,
} from "compose-typescript";

const ACTIONS = [
  { label: "Photo", sign: "◉" },
  { label: "Note", sign: "✎" },
  { label: "Place", sign: "⚑" },
];
const round = (size: number, color: string) => Modifier.size(size).borderRadius("50%")
  .background(color).color("white").css({ "text-align": "center" });

const NewEntry = () => {
  const open = remember(() => mutableStateOf(false));
  const last = remember(() => mutableStateOf("Nothing yet"));
  Row({ modifier: Modifier.css({ gap: "190px", "align-items": "center" }) }, () => {
    BasicSpeedDial({
      expanded: open.value, onExpandedChange: (next) => (open.value = next),
      label: "New entry", direction: "end", buttonModifier: round(56, "#1d4f8c"),
      button: ({ isExpanded }) => BasicText(isExpanded ? "×" : "+"),
      // The room next to the button belongs to the list, so the mouse can cross it.
      listModifier: Modifier.padding({ left: 12 }).css({ gap: "8px" })
        .transition("visibility 200ms"),
    }, () => {
      for (const { label, sign } of ACTIONS) {
        key(label, () => BasicSpeedDialAction({
          label, onClick: () => (last.value = label), modifier: round(44, "#0b6b5c"),
        }, () => BasicText(sign)));
      }
    });
    BasicText(last.value);
  });
};

export default NewEntry;
