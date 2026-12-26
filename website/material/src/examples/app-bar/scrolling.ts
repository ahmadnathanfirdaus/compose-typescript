import { Element, Modifier, key } from "compose-typescript";
import {
  AppBar, Colors, List, ListItem, ListItemText, Toolbar, Typography,
} from "compose-typescript/material";

const THINGS = [
  "Desk lamp", "Radio", "Toaster", "Hand mixer", "Wall clock", "Umbrella",
  "Kettle", "Record player", "Bicycle light", "Sewing machine",
];

// The bar follows the box here. In an app it follows the page.
const box = Modifier.height(280)
  .css({ "overflow-y": "auto", border: `1px solid ${Colors.divider}` })
  .attrs({ tabindex: "0", role: "region", "aria-label": "Things to repair" });

const Scrolling = () => {
  Element("div", { modifier: box }, () => {
    AppBar({
      as: "div", position: "sticky", color: "default",
      elevateOnScroll: true, hideOnScroll: true,
    }, () => {
      Toolbar({ variant: "dense" }, () =>
        Typography("Things to repair", { variant: "h6", as: "h3" }),
      );
    });
    List(() => {
      for (const thing of THINGS) key(thing, () =>
        ListItem(() => ListItemText(thing)),
      );
    });
  });
};
export default Scrolling;
