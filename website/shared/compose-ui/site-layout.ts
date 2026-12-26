import {
  CompositionLocalProvider, DisposableEffect, Element, Icon, Modifier, Row, key, mutableStateOf, remember, rememberElementRef, rememberRoute, visibleIn, type Content,
} from "compose-typescript";
import { Colors, ModalNavigationDrawer, NavigationProgress, Scaffold, Text } from "compose-typescript/ui";
import { SiteLink } from "../article/site-link.ts";
import { LocalSite, type Site } from "../site.ts";
import { Type, Width } from "../theme.ts";
import { HEADER_HEIGHT } from "../layout/sizes.ts";
import { SearchBox } from "./site-search.ts";
import { ThemeMenu } from "./theme-menu.ts";

const MENU = ["M4 7h16", "M4 12h16", "M4 17h16"];

export interface SiteLayoutProps {
  site: Site;
  /** The name at the top left, which leads to the start page. */
  wordmark: Content;
  /** Links at the top. `section` is the start of the addresses that belong to it. */
  links: { href: string; label: string; section?: string }[];
  /** Links to every page. `isRoomy` makes them high enough for a finger. */
  PageTree: (options: { isRoomy: boolean }) => void;
  footer: Content;
  /** For the empty search. */
  searchHint: string;
}

/** The frame of the framework and of Compose UI: header, search, the menu at the side or in a drawer, and the footer. */
export const SiteLayout = (p: SiteLayoutProps, page: Content) => CompositionLocalProvider([LocalSite.provides(p.site)], () => Frame(p, page));

const Frame = (p: SiteLayoutProps, page: Content) => {
  const isMenuOpen = remember(() => mutableStateOf(false));
  const isHome = rememberRoute().path === "/";
  NavigationProgress({ label: "Loading page", color: Colors.primary });
  Scaffold({
    topBar: () => Header(p, isMenuOpen.value, () => { isMenuOpen.value = true; }),
    drawer: isHome ? undefined : () => SideNavigation(p.PageTree), topBarHeight: HEADER_HEIGHT, sidePlacement: "belowTopBar", skipLinkLabel: "Skip to content",
  }, () => {
    page();
    Footer(p.footer, isHome);
  });
  MenuDrawer(p, isMenuOpen.value, () => { isMenuOpen.value = false; });
};

const Header = (p: SiteLayoutProps, isMenuOpen: boolean, onOpenMenu: () => void) => {
  Element("header", {
    modifier: Modifier.fillMaxWidth().height(`calc(${HEADER_HEIGHT}px + env(safe-area-inset-top))`).position("sticky", { top: 0 }).zIndex(40)
      .background(Colors.background).padding({ left: 8, right: 8, top: "env(safe-area-inset-top)" }).md((m) => m.padding({ horizontal: 20 }))
      .css({ display: "flex", "align-items": "center", gap: "4px", "border-bottom": `1px solid ${Colors.outline}` }).lg((m) => m.css({ gap: "20px" })),
  }, () => {
    MenuButton(isMenuOpen, onOpenMenu);
    p.wordmark();
    Row({ as: "nav", modifier: visibleIn({ from: "lg" }).semantics("Main pages").css({ gap: "4px" }) }, () => {
      for (const link of p.links) HeaderLink(link);
    });
    Element("div", { modifier: Modifier.css({ flex: "1 1 0" }) });
    Element("div", { modifier: Modifier.css({ flex: "0 1 auto", "min-width": "0" }) }, () => SearchBox(p.searchHint));
    ThemeMenu();
  });
};

/** A link to the page with all links, which JavaScript turns into the button of a drawer. */
const MenuButton = (isOpen: boolean, onOpen: () => void) => {
  Element("a", {
    attrs: { href: `${import.meta.env.BASE_URL}contents`, "aria-label": "All pages", "aria-expanded": String(isOpen) },
    modifier: Modifier.size(44).color(Colors.onSurface).borderRadius(8).css({ display: "grid", "place-items": "center", "flex-shrink": "0" })
      .hover((m) => m.background(Colors.surfaceVariant)).lg((m) => m.css({ display: "none" })),
    on: {
      click: (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onOpen();
      },
    },
  }, () => Icon(MENU, { size: 22 }));
};

const HeaderLink = ({ href, label, section }: SiteLayoutProps["links"][number]) => {
  const { path } = rememberRoute();
  const isCurrent = section !== undefined && (path === section || path.startsWith(`${section}/`));
  SiteLink({
    href,
    modifier: Modifier.color(isCurrent ? Colors.primaryText : Colors.onSurface).padding({ horizontal: 10, vertical: 8 }).css({ "text-decoration": "none", "white-space": "nowrap" })
      .hover((m) => m.color(Colors.primaryText)),
  }, () => Text(label, { style: Type.ui, fontWeight: isCurrent ? 600 : 500 }));
};

const SideNavigation = (PageTree: SiteLayoutProps["PageTree"]) => {
  const ref = rememberElementRef();
  DisposableEffect(true, () => {
    // Opened at a page far down the list: bring its link into view, without moving the page itself.
    const nav = ref.current!;
    const link = nav.querySelector<HTMLElement>("[aria-current=page]");
    if (link) nav.scrollTop = link.getBoundingClientRect().top - nav.getBoundingClientRect().top - nav.clientHeight / 2;
  });
  Element("nav", {
    ref,
    modifier: visibleIn({ from: "lg", display: "block" }).width(Width.side).css({
      "flex-shrink": "0", position: "sticky", top: "var(--k-side-top)", height: "calc(100dvh - var(--k-side-top))", "overflow-y": "auto", "overscroll-behavior": "contain",
      "border-inline-end": `1px solid ${Colors.outline}`, "align-self": "flex-start",
    }).padding({ left: 24, right: 16, vertical: 28 }).semantics("All pages"),
  }, () => PageTree({ isRoomy: false }));
};

const MenuDrawer = ({ links, PageTree }: SiteLayoutProps, isOpen: boolean, onClose: () => void) => {
  // The links are in the HTML of /contents and beside the page, so they only have to be here once someone opens this.
  const wasOpened = remember(() => mutableStateOf(false));
  if (isOpen) wasOpened.value = true;
  ModalNavigationDrawer({ open: isOpen, onDismissRequest: onClose, label: "All pages", color: Colors.background, modifier: Modifier.padding({ horizontal: 20, top: 24 }) }, () => {
    if (!wasOpened.value) return;
    // The way to the other sites, which the header has no room for here.
    Element("div", { modifier: Modifier.margin({ bottom: 16 }).css({ "flex-shrink": "0" }) }, () => {
      for (const other of links.filter((link) => link.section === undefined)) key(other.href, () => {
        SiteLink({ href: other.href, modifier: Modifier.color(Colors.primaryText).heightIn({ min: 44 }).css({ display: "flex", "align-items": "center" }) }, () => Text(other.label, { style: Type.ui, fontWeight: 600 }));
      });
    });
    PageTree({ isRoomy: true });
  });
};

const Footer = (content: Content, isCentered: boolean) => {
  // On the home page the text is in the middle of wide screens, and the footer lines up with it.
  const edge = isCentered ? Modifier.css({ "padding-inline": `max(20px, calc((100% - ${Width.home}) / 2 + 40px))` }) : Modifier.padding({ horizontal: 20 }).md((m) => m.padding({ horizontal: 40 }));
  Element("footer", { modifier: Modifier.fillMaxWidth().padding({ vertical: 24 }).then(edge).css({ "border-top": `1px solid ${Colors.outline}` }) }, content);
};
