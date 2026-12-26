import { Alignment, Arrangement, BasicText, Column, Link, Modifier, Row, type Content } from "compose-typescript";
import { ModeSwitch } from "./components/mode-switch.ts";
import { theme } from "./theme.ts";

const { space, text } = theme;

/** Stays while the page inside it changes. */
export const SiteLayout = (name: string, page: Content) => {
  Column({
    modifier: Modifier.fillMaxWidth().widthIn({ max: 680 }).margin({ horizontal: "auto" }).padding({ horizontal: space.l, top: space.m, bottom: space.xl }),
    horizontalAlignment: "stretch",
    verticalArrangement: Arrangement.spacedBy(space.xl),
  }, () => {
    Row({ as: "header", horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
      Link({ href: "/", modifier: Modifier.css({ "text-decoration": "none" }) }, () => BasicText(name, { style: text.label }));
      ModeSwitch();
    });
    Column({ as: "main", horizontalAlignment: "stretch", verticalArrangement: Arrangement.spacedBy(space.l) }, page);
  });
};
