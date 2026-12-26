import {
  BasicButton, BasicMenu, BasicMenuItem, BasicSubMenu, BasicText, Box, Modifier,
  mutableStateOf, remember,
} from "compose-typescript";
import { Colors } from "compose-typescript/ui";

const card = Modifier.background(Colors.surface).border(1, Colors.outline)
  .borderRadius(8).padding(4);
const item = Modifier.fillMaxWidth().padding({ horizontal: 16, vertical: 10 })
  .css({ background: "none", border: "0", "text-align": "start" })
  .hover((m) => m.css({ background: Colors.surfaceVariant }));

const FileMenu = () => {
  const open = remember(() => mutableStateOf(false));
  const last = remember(() => mutableStateOf("Nothing yet"));
  const choose = (text: string) => () => (last.value = text);
  Box(() => {
    BasicButton({
      onClick: () => (open.value = true),
      modifier: card.padding(12).attr("aria-haspopup", "menu"),
    }, () => BasicText(`File: ${last.value}`));
    BasicMenu({
      expanded: open.value, onDismissRequest: () => (open.value = false),
      label: "File", modifier: card,
    }, () => {
      BasicMenuItem({ onClick: choose("Copied"), modifier: item }, () => {
        BasicText("Copy");
      });
      BasicSubMenu({ label: "Share", modifier: item, menuModifier: card }, () => {
        for (const way of ["Mail", "Link"]) {
          BasicMenuItem({ onClick: choose(way), modifier: item }, () => BasicText(way));
        }
      });
    });
  });
};

export default FileMenu;
