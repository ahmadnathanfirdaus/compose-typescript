import { Element, Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Paper, Slider, Stack, Typography, type Elevation } from "compose-typescript/material";

/** What is that high in Compose Material, from low to high. */
const USES: { from: number; name: string; text: string }[] = [
  { from: 0, name: "Outlined card", text: "Lies flat. A line around it is enough." },
  { from: 1, name: "Card, paper", text: "Holds things that belong together." },
  { from: 2, name: "Contained button", text: "Wants to be pressed." },
  { from: 4, name: "App bar", text: "Stays while the page goes by below it." },
  { from: 6, name: "Floating button", text: "The main action, above everything on the page." },
  { from: 8, name: "Menu", text: "Came up for a moment, and leaves again." },
  { from: 16, name: "Drawer", text: "Lies over the page until it is closed." },
  { from: 24, name: "Dialog", text: "Has to be answered before anything else." },
];

/** One sheet of paper whose height people can change. */
export const Heights = () => {
  const height = remember(() => mutableStateOf(4));
  const use = USES.findLast(({ from }) => from <= height.value)!;
  Element("div", { modifier: Modifier.css({ display: "grid", gap: "40px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "center" }).md((m) => m.css({ "grid-template-columns": "minmax(0, 1fr) minmax(0, 1fr)", gap: "72px" })) }, () => {
    Stack({ spacing: 3 }, () => {
      Slider({
        label: "Elevation", value: height.value, onValueChange: (value) => { height.value = value; }, min: 0, max: 24, valueLabelDisplay: "auto",
        marks: [0, 8, 16, 24].map((value) => ({ value, label: String(value) })),
      });
      Element("ul", { modifier: Modifier.css({ display: "grid", "grid-template-columns": "repeat(auto-fill, minmax(9.5rem, 1fr))", gap: "4px 16px" }) }, () => {
        for (const { from, name } of USES) key(name, () => {
          Typography(`${from}  ${name}`, { as: "li", variant: "body2", color: name === use.name ? "primary" : "textSecondary", textStyle: { fontWeight: name === use.name ? 500 : 400 } });
        });
      });
    });
    Element("div", { modifier: Modifier.padding(24).css({ display: "grid", "place-items": "center" }) }, () => {
      Paper({ elevation: height.value as Elevation, modifier: Modifier.fillMaxWidth().widthIn({ max: 340 }).heightIn({ min: 184 }).padding(24).css({ display: "grid", "align-content": "end", gap: "4px", "box-sizing": "border-box" }) }, () => {
        Typography(use.name, { variant: "h5", as: "h3" });
        Typography(use.text, { variant: "body2", color: "textSecondary" });
      });
    });
  });
};
