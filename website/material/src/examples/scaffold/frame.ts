import { Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  AppBar, BottomNavigation, BottomNavigationAction, Colors, Drawer, Fab, IconButton,
  List, ListItemButton, ListItemText, Scaffold, SvgIcon, Toolbar, Typography,
} from "compose-typescript/material";

const MENU = "M3 6h18v2H3zM3 11h18v2H3zM3 16h18v2H3z";
const PLUS = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z";
const TOOLS = "M3 7h18v3h-2v8h-2v-8H7v8H5v-8H3z";
const HELP =
  "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 13.5c-4 0-8 1.8-8 4.7V20h16v-1.8c0-2.9-4-4.7-8-4.7z";
// An app needs none of this. There it fills the screen.
const small = Modifier.css({
  "min-height": "380px", border: `1px solid ${Colors.divider}`,
});
const inBox = Modifier.css({
  position: "static", height: "auto", "align-self": "stretch",
});

const Frame = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const tab = remember(() => mutableStateOf("Things"));
  Scaffold({
    // This page has a <main> already.
    contentAs: "div", contentId: "frame-example",
    contentPadding: 16, modifier: small,
    appBar: () => AppBar({ position: "static", as: "div" }, () => Toolbar(() => {
      IconButton({
        edge: "start", color: "inherit", contentDescription: "Menu",
        onClick: () => { isOpen.value = !isOpen.value; },
        modifier: Modifier.attr("aria-expanded", String(isOpen.value)),
      }, () => SvgIcon(MENU));
      Typography(tab.value, {
        variant: "h6", as: "h3", modifier: Modifier.padding({ left: 8 }),
      });
    })),
    drawer: () => Drawer({
      variant: "persistent", open: isOpen.value, width: 150, modifier: inBox,
      contentDescription: "Example menu",
    }, () => List({ as: "div" }, () => {
      ListItemButton({ href: "/components" }, () => ListItemText("Components"));
      ListItemButton({ href: "/guide/theme" }, () => ListItemText("Theme"));
    })),
    floatingActionButton: () => Fab({
      color: "secondary", contentDescription: "Add a thing", onClick: () => {},
    }, () => SvgIcon(PLUS)),
    bottomBar: () => BottomNavigation({
      contentDescription: "Example pages", value: tab.value, showLabels: true,
      onValueChange: (value) => { tab.value = value; },
      colors: { border: Colors.divider },
    }, () => {
      BottomNavigationAction({ label: "Things", icon: () => SvgIcon(TOOLS) });
      BottomNavigationAction({ label: "Helpers", icon: () => SvgIcon(HELP) });
    }),
  }, () => Typography("The content of the page."));
};
export default Frame;
