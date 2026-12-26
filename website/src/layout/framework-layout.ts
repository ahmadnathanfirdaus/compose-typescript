import { Link, Modifier, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { version } from "../../../package.json";
import { SiteLayout } from "../../shared/compose-ui/site-layout.ts";
import { MONO, Type, Width } from "../../shared/theme.ts";
import { SITE } from "../site.ts";
import { PageTree } from "./page-tree.ts";

const LINKS = [
  { href: "/docs/getting-started", label: "Documentation", section: "/docs" },
  { href: "/components", label: "Components", section: "/components" },
  { href: "ui:/", label: "Compose UI" },
  { href: "material:/", label: "Compose Material" },
];

export const FrameworkLayout = (page: Content) => SiteLayout({ site: SITE, wordmark: Wordmark, links: LINKS, PageTree, footer: Footer, searchHint: "Type a word, such as remember, Row, or upload." }, page);

const Wordmark = () => {
  Link({ href: "/", modifier: Modifier.color(Colors.onSurface).css({ display: "flex", "align-items": "center", "text-decoration": "none", "white-space": "nowrap", "min-height": "44px" }) }, () => {
    Text("compose-typescript", { fontFamily: MONO, fontSize: "1rem", fontWeight: 600, letterSpacing: "-0.02em" });
  });
};

const Footer = () => {
  Text(`Version ${version}, a prototype. These pages are made with compose-typescript and describe the copy they were built with.`, {
    as: "p", style: Type.small, color: Colors.muted, modifier: Modifier.widthIn({ max: Width.measure }),
  });
};
