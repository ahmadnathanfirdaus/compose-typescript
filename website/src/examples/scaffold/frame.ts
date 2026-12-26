import {
  Icon, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Colors, FloatingActionButton, IconButton, NavigationBar, NavigationBarItem,
  Scaffold, Text, TopAppBar,
} from "compose-typescript/ui";

const ICONS = {
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  home: "M4 11l8-7 8 7v9H4z",
  list: ["M5 6h14", "M5 12h14", "M5 18h14"],
  plus: ["M12 5v14", "M5 12h14"],
};

const Frame = () => {
  const tab = remember(() => mutableStateOf("Home"));
  // In an app it fills the screen. Here it is a small one, inside a page that
  // already has
  // a <main>.
  Scaffold(
    {
      contentAs: "div",
      contentId: "frame-demo",
      modifier: Modifier.css({ "min-height": "340px" }).border(1, Colors.outline),
      contentModifier: Modifier.padding(16),
      topBar: () =>
        TopAppBar({
          title: tab.value,
          titleAs: "p",
          scrollBehavior: "none",
          navigationIcon: () =>
            IconButton({ contentDescription: "Menu", onClick: () => {} }, () =>
              Icon(ICONS.menu),
            ),
        }),
      floatingActionButton: () =>
        FloatingActionButton({ contentDescription: "Add", onClick: () => {} }, () =>
          Icon(ICONS.plus),
        ),
      bottomBar: () =>
        NavigationBar({ label: "Demo pages" }, () => {
          for (const [label, icon] of [
            ["Home", ICONS.home],
            ["Lists", ICONS.list],
          ] as const) {
            key(label, () =>
              NavigationBarItem({
                label,
                icon: () => Icon(icon),
                selected: tab.value === label,
                onClick: () => (tab.value = label),
              }),
            );
          }
        }),
    },
    () => Text(`This is the content of ${tab.value}.`),
  );
};
export default Frame;
