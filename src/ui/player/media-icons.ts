import { Modifier, Icon } from "../../framework.ts";

const solid = Modifier.css({ fill: "currentColor" });
const SPEAKER = "M4 9.5v5h3.5l4.5 4v-13l-4.5 4z";
const arrow = (d: string[]) => (size?: number) => Icon(d, { size });

/** Line icons for the players. Decorative: the buttons around them have the name. */
export const MediaIcons = {
  play: (size?: number) => Icon("M8 5v14l11-7z", { size, modifier: solid }),
  pause: (size?: number) => Icon(["M8.5 5v14", "M15.5 5v14"], { size, strokeWidth: 3 }),
  replay: arrow(["M4 12a8 8 0 1 0 2.6-5.9", "M4 4v4.5h4.5"]),
  next: (size?: number) => Icon(["M6 5v14l10-7z", "M19 5v14"], { size, modifier: solid }),
  previous: (size?: number) => Icon(["M18 5v14L8 12z", "M5 5v14"], { size, modifier: solid }),
  volume: arrow([SPEAKER, "M15.5 9a4 4 0 0 1 0 6", "M18 6.5a8 8 0 0 1 0 11"]),
  muted: arrow([SPEAKER, "M16 9.5l5 5", "M21 9.5l-5 5"]),
  shuffle: arrow(["M3 7h4l10 10h4", "M3 17h4l3-3", "M14 10l3-3h4", "M18.5 4.5L21 7l-2.5 2.5", "M18.5 14.5L21 17l-2.5 2.5"]),
  repeat: arrow(["M4 11V9a2 2 0 0 1 2-2h14", "M17.5 4.5L20 7l-2.5 2.5", "M20 13v2a2 2 0 0 1-2 2H4", "M6.5 14.5L4 17l2.5 2.5"]),
  repeatOne: arrow(["M4 11V9a2 2 0 0 1 2-2h14", "M17.5 4.5L20 7l-2.5 2.5", "M20 13v2a2 2 0 0 1-2 2H4", "M6.5 14.5L4 17l2.5 2.5", "M11 10.8l1.4-.8v4.2"]),
};
