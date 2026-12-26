import { Alignment, Arrangement, BasicText, Column, Link, Modifier, Row, type Content } from "compose-typescript";
import { ModeSwitch } from "./components/mode-switch.ts";
import { theme } from "./theme.ts";

const { space, text } = theme;
const quiet = Modifier.padding({ vertical: space.s }).css({ "text-decoration": "none" }).hover((m) => m.css({ "text-decoration": "underline" }));

/** Stays while the page inside it changes. */
export const SiteLayout = (name: string, page: Content) => {
  Column({
    modifier: Modifier.fillMaxWidth().widthIn({ max: 680 }).margin({ horizontal: "auto" }).padding({ horizontal: space.l, top: space.m, bottom: space.xl }),
    horizontalAlignment: "stretch",
    verticalArrangement: Arrangement.spacedBy(space.xl),
  }, () => {
    Row({
      as: "header", wrap: true, horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: space.s }),
    }, () => {
      Link({ href: "/", modifier: quiet }, () => BasicText(name, { style: text.label }));
      Row({ as: "nav", horizontalArrangement: Arrangement.spacedBy(space.m), modifier: Modifier.semantics("Main") }, () => {
        Link({ href: "/notes", modifier: quiet }, () => BasicText("Notes", { style: text.label }));
        Link({ href: "/about", modifier: quiet }, () => BasicText("About", { style: text.label }));
      });
      ModeSwitch();
    });
    Column({ as: "main", horizontalAlignment: "stretch", verticalArrangement: Arrangement.spacedBy(space.l) }, page);
  });
};
