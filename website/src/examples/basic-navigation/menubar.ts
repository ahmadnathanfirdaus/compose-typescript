import {
  BasicMenuCheckboxItem, BasicMenuItem, BasicMenubar, BasicMenubarMenu, BasicSubMenu,
  BasicText, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { Colors } from "compose-typescript/ui";

const card = Modifier.background(Colors.surface).border(1, Colors.outline)
  .borderRadius(8).padding(4);
const item = Modifier.padding({ horizontal: 16, vertical: 10 }).borderRadius(6)
  .hover((m) => m.background(Colors.surfaceVariant))
  .expanded((m) => m.background(Colors.surfaceVariant));

const Editor = () => {
  const last = remember(() => mutableStateOf("Nothing yet"));
  const wraps = remember(() => mutableStateOf(true));
  const Action = (text: string) =>
    BasicMenuItem({ onClick: () => (last.value = text), modifier: item }, () => {
      BasicText(text);
    });
  Column({ modifier: Modifier.css({ gap: "12px" }) }, () => {
    BasicMenubar({ label: "Document", modifier: card }, () => {
      BasicMenubarMenu({ label: "File", modifier: item, menuModifier: card }, () => {
        Action("New");
        BasicSubMenu({ label: "Share", modifier: item, menuModifier: card }, () => {
          Action("Mail");
          Action("Link");
        });
      });
      BasicMenubarMenu({ label: "View", modifier: item, menuModifier: card }, () => {
        BasicMenuCheckboxItem({
          checked: wraps.value, onCheckedChange: (on) => (wraps.value = on),
          modifier: item,
        }, ({ isChecked }) => BasicText(`${isChecked ? "✓ " : ""}Wrap lines`));
        Action("Zoom in");
      });
    });
    BasicText(`Last: ${last.value}`);
  });
};

export default Editor;
