import { Modifier } from "compose-typescript";
import {
  AppBar, Button, IconButton, SvgIcon, Toolbar, Typography,
} from "compose-typescript/material";

const MENU = "M3 6h18v2H3zM3 11h18v2H3zM3 16h18v2H3z";

const Bar = () => {
  // A page has one <header>, and this example is in the middle of it.
  AppBar({ position: "static", as: "div" }, () =>
    Toolbar(() => {
      IconButton({
        edge: "start", color: "inherit", contentDescription: "Menu",
        onClick: () => {},
      }, () => SvgIcon(MENU));
      Typography("Repair day", {
        variant: "h6", as: "h3", noWrap: true,
        modifier: Modifier.weight(1).padding({ left: 8 }),
      });
      Button({ color: "inherit", onClick: () => {} }, () => Typography("Log in"));
    }),
  );
};
export default Bar;
