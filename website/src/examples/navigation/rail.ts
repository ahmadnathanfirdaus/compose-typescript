import {
  Icon, Modifier, Row, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Colors, NavigationRail, NavigationRailItem, Text,
} from "compose-typescript/ui";

const PLACES = {
  Home: "M4 11l8-7 8 7v9H4z",
  Search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.500 4.500"],
  Saved: "M7 4h10v16l-5-4-5 4z",
};

const Rail = () => {
  const place = remember(() => mutableStateOf("Home"));
  Row({ modifier: Modifier.fillMaxWidth().border(1, Colors.outline) }, () => {
    NavigationRail(
      {
        label: "Places",
        modifier: Modifier.css({ height: "auto", position: "static" }),
      },
      () => {
        for (const [label, icon] of Object.entries(PLACES)) {
          key(label, () =>
            NavigationRailItem({
              label,
              icon: () => Icon(icon),
              selected: place.value === label,
              onClick: () => (place.value = label),
            }),
          );
        }
      },
    );
    Text(place.value, { modifier: Modifier.padding(20) });
  });
};
export default Rail;
