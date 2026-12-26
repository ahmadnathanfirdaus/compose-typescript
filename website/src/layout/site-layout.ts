import {
  DisposableEffect, Element, Icon, Link, Modifier, Row, mutableStateOf, remember, rememberElementRef, rememberRoute, visibleIn, type Content,
} from "compose-typescript";
import { Colors, ModalNavigationDrawer, NavigationProgress, Scaffold, Text } from "compose-typescript/ui";
import { version } from "../../../package.json";
import { SearchBox } from "../search/site-search.ts";
import { MONO, Type, Width } from "../theme/theme.ts";
import { PageTree } from "./page-tree.ts";
import { HEADER_HEIGHT } from "./sizes.ts";
import { ThemeMenu } from "./theme-menu.ts";

const MENU = ["M4 7h16", "M4 12h16", "M4 17h16"];

export const SiteLayout = (page: Content) => {
  const isMenuOpen = remember(() => mutableStateOf(false));
  const isHome = rememberRoute().path === "/";
  NavigationProgress({ label: "Loading page", color: Colors.primary });
  Scaffold({
    topBar: () => Header(isMenuOpen.value, () => { isMenuOpen.value = true; }),
    drawer: isHome ? undefined : SideNavigation, topBarHeight: HEADER_HEIGHT, sidePlacement: "belowTopBar", skipLinkLabel: "Skip to content",
  }, () => {
    page();
    Footer(isHome);
  });
  MenuDrawer(isMenuOpen.value, () => { isMenuOpen.value = false; });
};

const Header = (isMenuOpen: boolean, onOpenMenu: () => void) => {
  Element("header", {
    modifier: Modifier.fillMaxWidth().height(`calc(${HEADER_HEIGHT}px + env(safe-area-inset-top))`).position("sticky", { top: 0 }).zIndex(40)
      .background(Colors.background).padding({ left: 8, right: 8, top: "env(safe-area-inset-top)" }).md((m) => m.padding({ horizontal: 20 }))
      .css({ display: "flex", "align-items": "center", gap: "4px", "border-bottom": `1px solid ${Colors.outline}` }).lg((m) => m.css({ gap: "20px" })),
  }, () => {
    MenuButton(isMenuOpen, onOpenMenu);
    Wordmark();
    Row({ as: "nav", modifier: visibleIn({ from: "lg" }).semantics("Main pages").css({ gap: "4px" }) }, () => {
      HeaderLink("/docs/getting-started", "Documentation", "/docs");
      HeaderLink("/components", "Components", "/components");
    });
    Element("div", { modifier: Modifier.css({ flex: "1 1 0" }) });
    Element("div", { modifier: Modifier.css({ flex: "0 1 auto", "min-width": "0" }) }, SearchBox);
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

const Wordmark = () => {
  Link({ href: "/", modifier: Modifier.color(Colors.onSurface).css({ display: "flex", "align-items": "center", "text-decoration": "none", "white-space": "nowrap", "min-height": "44px" }) }, () => {
    Text("compose-typescript", { fontFamily: MONO, fontSize: "1rem", fontWeight: 600, letterSpacing: "-0.02em" });
  });
};

const HeaderLink = (href: string, label: string, section: string) => {
  const { path } = rememberRoute();
  const isCurrent = path === section || path.startsWith(`${section}/`);
  Link({
    href,
    modifier: Modifier.color(isCurrent ? Colors.primary : Colors.onSurface).padding({ horizontal: 10, vertical: 8 }).css({ "text-decoration": "none" }).hover((m) => m.color(Colors.primary)),
  }, () => Text(label, { style: Type.ui, fontWeight: isCurrent ? 600 : 500 }));
};

const SideNavigation = () => {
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
  }, () => PageTree());
};

const MenuDrawer = (isOpen: boolean, onClose: () => void) => {
  // The links are in the HTML of /contents and beside the page, so they only have to be here once someone opens this.
  const wasOpened = remember(() => mutableStateOf(false));
  if (isOpen) wasOpened.value = true;
  ModalNavigationDrawer({ open: isOpen, onDismissRequest: onClose, label: "All pages", color: Colors.background, modifier: Modifier.padding({ horizontal: 20, top: 24 }) }, () => {
    if (wasOpened.value) PageTree({ isRoomy: true });
  });
};

const Footer = (isCentered: boolean) => {
  // On the home page the text is in the middle of wide screens, and the footer lines up with it.
  const edge = isCentered ? Modifier.css({ "padding-inline": `max(20px, calc((100% - ${Width.home}) / 2 + 40px))` }) : Modifier.padding({ horizontal: 20 }).md((m) => m.padding({ horizontal: 40 }));
  Element("footer", { modifier: Modifier.fillMaxWidth().padding({ vertical: 24 }).then(edge).css({ "border-top": `1px solid ${Colors.outline}` }) }, () => {
    Text(`Version ${version}, a prototype. These pages are made with compose-typescript and describe the copy they were built with.`, {
      as: "p", style: Type.small, color: Colors.muted, modifier: Modifier.widthIn({ max: Width.measure }),
    });
  });
};
