import { CompositionLocalProvider, DisposableEffect, Element, Modifier, key, mutableStateOf, remember, rememberElementRef, rememberRoute, type Content } from "compose-typescript";
import { AppBar, Button, CssBaseline, Drawer, Link, Scaffold, SvgIcon, Toolbar, Typography, ripple } from "compose-typescript/material";
import { version } from "../../../../package.json";
import { textLink } from "../../../shared/article/inline.ts";
import { SiteLink } from "../../../shared/article/site-link.ts";
import { LocalSite } from "../../../shared/site.ts";
import { Text } from "../../../shared/text.ts";
import { DocsColors, Type, Width } from "../../../shared/theme.ts";
import { SITE } from "../site.ts";
import { Band } from "../theme.ts";
import { gutters } from "./material-page.ts";
import { PageList } from "./page-list.ts";
import { PageProgress } from "./page-progress.ts";
import { SearchDialog } from "./search-dialog.ts";
import { ThemeMenu } from "./theme-menu.ts";

const MENU = "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z";
const LINKS = [
  { href: "/guide/getting-started", label: "Guide", section: "/guide" },
  { href: "/components", label: "Components", section: "/components" },
  { href: "/theme", label: "Try a theme", section: "/theme" },
  { href: "framework:/", label: "Framework" },
];

export const MaterialLayout = (page: Content) => CompositionLocalProvider([LocalSite.provides(SITE)], () => Frame(page));

const Frame = (page: Content) => {
  const isMenuOpen = remember(() => mutableStateOf(false));
  const isHome = rememberRoute().path === "/";
  CssBaseline();
  PageProgress();
  Scaffold({
    skipLinkLabel: "Skip to content", appBar: () => Bar(isMenuOpen.value, () => { isMenuOpen.value = true; }), drawer: isHome ? undefined : SideMenu,
  }, () => {
    page();
    Footer(isHome);
  });
  MenuDrawer(isMenuOpen.value, () => { isMenuOpen.value = false; });
};

const Bar = (isMenuOpen: boolean, onOpenMenu: () => void) => {
  AppBar({ position: "sticky", elevateOnScroll: true, colors: { container: Band.container, content: Band.content } }, () => {
    Toolbar({ modifier: Modifier.css({ gap: "4px" }) }, () => {
      MenuButton(isMenuOpen, onOpenMenu);
      Wordmark();
      Element("nav", { modifier: Modifier.semantics("Main pages").css({ display: "none", gap: "4px", "margin-inline-start": "16px" }).md((m) => m.css({ display: "flex" })) }, () => {
        for (const link of LINKS) key(link.href, () => BarLink(link));
      });
      Element("div", { modifier: Modifier.weight(1) });
      SearchDialog();
      ThemeMenu();
    });
  });
};

/** A link to the page with all links, which JavaScript turns into the button of a drawer. A plain one, because the router would follow it. */
const MenuButton = (isOpen: boolean, onOpen: () => void) => {
  Element("a", {
    attrs: { href: `${import.meta.env.BASE_URL}contents`, "aria-label": "All pages", "aria-expanded": String(isOpen) },
    modifier: Modifier.size(48).margin({ left: -12 }).color("inherit").borderRadius("50%").css({ display: "grid", "place-items": "center", "flex-shrink": "0" })
      .hover((m) => m.background(`color-mix(in srgb, ${Band.content} 8%, transparent)`)).then(ripple({ centered: true })).md((m) => m.css({ display: "none" })),
    on: {
      click: (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onOpen();
      },
    },
  }, () => SvgIcon(MENU));
};

/** The mark is two sheets of paper, one above the other. */
const Wordmark = () => {
  Link({ href: "/", color: "inherit", underline: "none", modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "12px", "white-space": "nowrap", "min-height": "44px" }) }, () => {
    Element("svg", { attrs: { viewBox: "0 0 26 26", width: 26, height: 26, "aria-hidden": "true" }, modifier: Modifier.css({ "flex-shrink": "0" }) }, () => {
      Element("rect", { attrs: { width: 18, height: 18, rx: 2 }, modifier: Modifier.css({ fill: "currentColor", opacity: "0.5" }) });
      Element("rect", { attrs: { x: 8, y: 8, width: 18, height: 18, rx: 2 }, modifier: Modifier.css({ fill: "currentColor" }) });
    });
    Typography("Compose Material", { variant: "h6", as: "span" });
  });
};

const BarLink = ({ href, label, section }: (typeof LINKS)[number]) => {
  const { path } = rememberRoute();
  const isCurrent = section !== undefined && (path === section || path.startsWith(`${section}/`));
  SiteLink({
    href, modifier: Modifier.color(Band.content).padding({ horizontal: 12, vertical: 10 }).borderRadius(4).css({ "text-decoration": "none", "white-space": "nowrap", ...(isCurrent && { "box-shadow": "inset 0 -2px currentColor", "border-radius": "0" }) })
      .hover((m) => m.background(`color-mix(in srgb, ${Band.content} 8%, transparent)`)),
  }, () => Typography(label, { variant: "body2", as: "span", textStyle: { fontWeight: 500 } }));
};

const SideMenu = () => {
  const ref = rememberElementRef();
  DisposableEffect(true, () => {
    // Opened at a page far down the list: bring its link into view, without moving the page itself.
    const link = ref.current!.querySelector<HTMLElement>("[aria-current=page]");
    const nav = ref.current!.parentElement!;
    if (link) nav.scrollTop = link.getBoundingClientRect().top - nav.getBoundingClientRect().top - nav.clientHeight / 2;
  });
  Drawer({ variant: "permanent", contentDescription: "All pages", width: 264, modifier: Modifier.css({ display: "none" }).md((m) => m.css({ display: "flex" })) }, () => {
    Element("div", { ref, modifier: Modifier.padding({ vertical: 8 }) }, () => PageList());
  });
};

const MenuDrawer = (isOpen: boolean, onClose: () => void) => {
  // The links are in the HTML of /contents and beside the page, so they only have to be here once someone opens this.
  const wasOpened = remember(() => mutableStateOf(false));
  if (isOpen) wasOpened.value = true;
  Drawer({ open: isOpen, onDismissRequest: onClose, contentDescription: "All pages", width: 304 }, () => {
    if (!wasOpened.value) return;
    Element("div", { modifier: Modifier.padding({ horizontal: 8, top: 8 }).css({ display: "grid", "justify-items": "start" }) }, () => {
      Button({ onClick: onClose }, () => Typography("Close"));
      SiteLink({ href: "framework:/", modifier: Modifier.color(DocsColors.link).padding({ horizontal: 8 }).heightIn({ min: 44 }).css({ display: "flex", "align-items": "center" }) }, () => Text("The framework", { style: Type.ui }));
    });
    PageList({ isRoomy: true });
  });
};

const Footer = (isCentered: boolean) => {
  // On the home page the text is in the middle of wide screens, and the footer lines up with it.
  const edge = isCentered ? gutters.css({ "max-width": Width.home, "margin-inline": "auto", "box-sizing": "border-box" }) : gutters;
  Element("footer", { modifier: Modifier.fillMaxWidth().css({ "border-top": `1px solid ${DocsColors.line}` }) }, () => {
    Element("div", { modifier: edge.color(DocsColors.quiet).css({ display: "grid", gap: "8px", "font-size": Type.small.fontSize, "line-height": "1.55", "padding-block": "24px" }) }, () => {
      Element("p", {}, () => {
        Text(`Compose Material ${version}, a design system for `);
        SiteLink({ href: "framework:/", modifier: textLink }, () => Text("compose-typescript"));
        Text(". These pages are made with it. The other one is ");
        SiteLink({ href: "ui:/", modifier: textLink }, () => Text("Compose UI"));
        Text(".");
      });
      Text("Compose Material belongs to neither MUI nor Google.", { as: "p" });
    });
  });
};
