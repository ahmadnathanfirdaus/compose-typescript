import { Alignment, Arrangement, BasicText, Column, Modifier, Row, key, mutableStateSetOf, remember } from "compose-typescript";
import { Button } from "../components/button.ts";
import { CheckRow } from "../components/check-row.ts";
import { ThemeScope, theme } from "../theme.ts";

export const meta = { title: "Packing list", description: "The first page of a new website with a design of its own." };

const { colors, corners, space, text } = theme;
const THINGS = ["Rain jacket", "Two pairs of socks", "Headlamp", "Water bottle", "Map", "Something sweet"];

/** In here `ink` and `paper` mean something else, so the button inside fits without knowing where it is. */
const Summary = (left: number, onReset: () => void) => {
  ThemeScope({ colors: { paper: colors.accent, ink: colors.onAccent } }, () => {
    Row({
      wrap: true, horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.Bottom,
      modifier: Modifier.background(colors.paper).color(colors.ink).borderRadius(corners.control).padding(space.l).css({ gap: space.l }),
    }, () => {
      Column({ verticalArrangement: Arrangement.spacedBy(space.m), modifier: Modifier.semantics({ liveRegion: "polite" }) }, () => {
        BasicText(left, { style: text.number });
        BasicText(left ? "left to pack" : "left. Off you go.", { style: text.label });
      });
      Button({ onClick: onReset, enabled: left < THINGS.length }, () => BasicText("Start again"));
    });
  });
};

const PackingPage = () => {
  const packed = remember(() => mutableStateSetOf<string>());

  BasicText("Packing list", { as: "h1", style: text.title });
  Summary(THINGS.length - packed.size, () => packed.clear());
  Column({ as: "ul", horizontalAlignment: "stretch" }, () => {
    for (const thing of THINGS) key(thing, () => {
      Column({ as: "li", horizontalAlignment: "stretch" }, () => {
        CheckRow({
          label: thing, checked: packed.has(thing),
          onCheckedChange: (isPacked) => { if (isPacked) packed.add(thing); else packed.delete(thing); },
        });
      });
    });
  });
  BasicText("Change a color in src/theme.ts and save it. What is ticked stays ticked.", { as: "p", color: colors.quiet });
};
export default PackingPage;
