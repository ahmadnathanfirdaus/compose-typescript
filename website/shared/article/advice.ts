import { Column, Element, Grid, Icon, Modifier, key } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Inline } from "../content/blocks.ts";
import { Type } from "../theme.ts";
import { InlineText } from "./inline.ts";

const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const CROSS = ["M7 7l10 10", "M17 7L7 17"];

/** What to do and what not to do, next to each other where there is room. */
export const Advice = (dos: readonly Inline[][], donts: readonly Inline[][]) => {
  Grid({ columns: { base: 1, md: dos.length && donts.length ? 2 : 1 }, gap: 28, modifier: Modifier.fillMaxWidth().css({ "align-items": "start" }) }, () => {
    if (dos.length) Side("Do", CHECK, Colors.success, dos);
    if (donts.length) Side("Do not", CROSS, Colors.error, donts);
  });
};

const Side = (title: string, sign: string | string[], color: string, items: readonly Inline[][]) => {
  Column({ horizontalAlignment: "stretch" }, () => {
    Text(title, { as: "h3", style: Type.ui, fontWeight: 700, modifier: Modifier.padding({ bottom: 8 }) });
    Element("ul", { modifier: Modifier.css({ display: "grid", gap: "10px" }) }, () => items.forEach((item, i) => key(i, () => {
      Element("li", { modifier: Modifier.css({ display: "grid", "grid-template-columns": "20px minmax(0, 1fr)", gap: "10px", "font-size": "1rem", "line-height": "1.55" }) }, () => {
        Icon(sign, { size: 20, modifier: Modifier.color(color).margin({ top: 2 }) });
        Element("span", {}, () => InlineText(item));
      });
    })));
  });
};
