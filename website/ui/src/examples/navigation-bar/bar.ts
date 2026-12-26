import {
  Column, Icon, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Badge, Colors, NavigationBar, NavigationBarItem, Text,
} from "compose-typescript/ui";

const PLACES = {
  Home: "M4 11l8-7 8 7v9H4z",
  Search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.5 4.5"],
  Messages: "M4 5h16v11H9l-5 4z",
};

const Bar = () => {
  const place = remember(() => mutableStateOf("Home"));
  Column(
    {
      modifier: Modifier.fillMaxWidth()
        .widthIn({ max: 380 })
        .border(1, Colors.outline)
        .clip(),
      horizontalAlignment: "stretch",
    },
    () => {
      Text(place.value, { modifier: Modifier.padding(24) });
      NavigationBar({ label: "Places at the bottom" }, () => {
        for (const [label, icon] of Object.entries(PLACES))
          key(label, () =>
            NavigationBarItem({
              label,
              icon: () => Icon(icon),
              badge: label === "Messages" ? () => Badge({ count: 3 }) : undefined,
              contentDescription: label === "Messages" ? "Messages, 3 new" : undefined,
              selected: place.value === label,
              onClick: () => (place.value = label),
            }),
          );
      });
    },
  );
};
export default Bar;
