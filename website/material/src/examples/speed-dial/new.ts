import {
  Element, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  SpeedDial, SpeedDialAction, SvgIcon, Typography,
} from "compose-typescript/material";

const ACTIONS = [
  ["Thing", "M3 7h18v3h-2v8h-2v-8H7v8H5v-8H3z"],
  ["Photo", "M4 5h16v14H4zM6 17h12l-4-5-3 3.5-2-2.2z"],
  ["Note", "M5 3h14v18H5zM8 8v2h8V8zM8 12v2h8v-2zM8 16v2h5v-2z"],
];

const New = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const last = remember(() => mutableStateOf("nothing"));
  // In an app: Modifier.position("fixed").css({ right: "16px", bottom: "16px" }).
  const place = Modifier.position("absolute").css({ right: "0", bottom: "0" });
  Element("div", { modifier: Modifier.position("relative").height(290) }, () => {
    Typography(`Added: ${last.value}`, {
      modifier: Modifier.attr("role", "status"),
    });
    SpeedDial({
      open: isOpen.value, onOpenChange: (open) => { isOpen.value = open; },
      contentDescription: "Add", modifier: place,
    }, () => {
      for (const [label, icon] of ACTIONS) key(label, () => SpeedDialAction({
        label, icon: () => SvgIcon(icon), showLabel: true,
        onClick: () => { last.value = label; },
      }));
    });
  });
};
export default New;
