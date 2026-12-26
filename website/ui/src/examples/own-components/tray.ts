import { Element, key, mutableStateOf, remember } from "compose-typescript";
import { Text, Typography, tray, trayKey } from "compose-typescript/ui";

const Speeds = () => {
  const speed = remember(() => mutableStateOf("1x"));
  Element(
    "div",
    {
      attrs: { role: "group", "aria-label": "Speed" },
      modifier: tray().css({ display: "inline-flex", gap: "2px" }),
    },
    () => {
      for (const name of ["0.5x", "1x", "2x"])
        key(name, () => {
          const selected = speed.value === name;
          Element(
            "button",
            {
              attrs: { type: "button", "aria-pressed": String(selected) },
              on: { click: () => (speed.value = name) },
              modifier: trayKey({ selected }).height(36).padding({ horizontal: 16 }),
            },
            () => Text(name, { style: Typography.label }),
          );
        });
    },
  );
};
export default Speeds;
