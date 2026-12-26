import {
  contextMenuItem, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  ContextMenu, IconButton, List, ListItem, ListItemText, MenuItem, SvgIcon,
  Typography,
} from "compose-typescript/material";

const CROSS =
  "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z";

const Context = () => {
  const things = remember(() => mutableStateOf(["Desk lamp", "Radio", "Toaster"]));
  const remove = (thing: string) => {
    things.value = things.value.filter((other) => other !== thing);
  };
  const toTop = (thing: string) => {
    things.value = [thing, ...things.value.filter((other) => other !== thing)];
  };
  ContextMenu<string>({
    contentDescription: "Thing", onlyItems: true,
    menu: ({ item }) => {
      MenuItem({ onClick: () => toTop(item) }, () => Typography("Repair it first"));
      MenuItem({ onClick: () => remove(item) }, () => Typography("Take it off"));
    },
  }, () => List(() => {
    for (const thing of things.value) key(thing, () => ListItem({
      modifier: contextMenuItem(thing),
      // The same action, where everybody can see it.
      secondaryAction: () => IconButton({
        edge: "end", contentDescription: `Take ${thing} off`,
        onClick: () => remove(thing),
      }, () => SvgIcon(CROSS)),
    }, () => ListItemText(thing)));
    if (!things.value.length) ListItem(() => ListItemText("Nothing left"));
  }));
};
export default Context;
