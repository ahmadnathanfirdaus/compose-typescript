import { Alignment, Arrangement, Column, Link, Modifier, Row, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";

const Header = (name: string) => {
  Row({
    as: "header",
    modifier: Modifier.fillMaxWidth().padding({ vertical: 20 }),
    horizontalArrangement: Arrangement.SpaceBetween,
    verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Link({ href: "/", modifier: Modifier.color(Colors.onSurface) }, () => Text(name, { fontWeight: 700 }));
    Row({ as: "nav", horizontalArrangement: Arrangement.spacedBy(20), modifier: Modifier.semantics("Main") }, () => {
      Link({ href: "/notes" }, () => Text("Notes"));
      Link({ href: "/about" }, () => Text("About"));
    });
  });
};

/** Stays while the page inside it changes. */
export const SiteLayout = (name: string, page: Content) => {
  Column({
    modifier: Modifier.fillMaxWidth().widthIn({ max: 720 }).margin({ horizontal: "auto" }).padding({ horizontal: 20, bottom: 64 }),
    horizontalAlignment: "stretch",
  }, () => {
    Header(name);
    Column({ as: "main", modifier: Modifier.padding({ top: 32 }), verticalArrangement: Arrangement.spacedBy(20) }, page);
  });
};
