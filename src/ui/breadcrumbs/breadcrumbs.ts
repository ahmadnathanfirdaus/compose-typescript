import {
  BasicBreadcrumbs, BasicButton, Box, Column, Element, Icon, Link, Modifier, key, mutableStateOf, remember, touchTarget, widgetCss,
  type Breadcrumb, type Content, type WithModifier,
} from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { quiet } from "../look/relief.ts";
import { Popup } from "../overlay/popup.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";

/** `content` is the color of the page that is open, and `link` that of the steps before it. */
export interface BreadcrumbsLook extends Look<"content" | "link" | "icon", "link" | "current" | "separator" | "more"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { breadcrumbs: BreadcrumbsLook }
}

export interface BreadcrumbItem extends Breadcrumb {
  /** Before the label. */
  icon?: Content;
  /** Only the icon is seen, e.g. a house for the start page. Screen readers still say the label. */
  hideLabel?: boolean;
}
export interface BreadcrumbsProps extends WithModifier, BreadcrumbsLook {
  /** From the start page to the page that is open. See rememberRouteBreadcrumbs() to make them from the address. */
  items: readonly BreadcrumbItem[];
  /** Name for screen readers. */
  label?: string;
  /** Name of the button for the steps that do not fit. */
  moreLabel?: string;
  /** Instead of the arrow between two steps. */
  separator?: Content;
  /** At most this many steps, however much room there is. */
  maxItems?: number;
  /** Tells search engines about the steps. On by default. */
  structuredData?: boolean;
}

const useArrowCss = widgetCss("crumb-arrow", ["[data-k-crumb-arrow]:dir(rtl){scale:-1 1}"]);
const DOTS = ["M5 12h.01", "M12 12h.01", "M19 12h.01"];
const TINT = "color-mix(in oklab, currentColor 9%, transparent)";

const shape = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "6px", "min-width": "0" }).borderRadius(Shapes.extraSmall);
const words = Modifier.css({ overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" });

const face = (item: BreadcrumbItem): void => {
  item.icon?.();
  Element("span", { modifier: item.hideLabel && item.icon ? HIDDEN : words, text: item.label });
};
const HIDDEN = Modifier.position("absolute").size(1).css({ overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap" });

/** The button for the steps in the middle, and the links behind it. */
const More = (hidden: readonly BreadcrumbItem[], p: BreadcrumbsProps): void => {
  const open = remember(() => mutableStateOf(false));
  const label = p.moreLabel ?? "Show more";
  const close = () => { open.value = false; };
  Box({ modifier: Modifier.position("relative") }, () => {
    BasicButton({
      contentDescription: label, onClick: () => { open.value = !open.value; },
      modifier: Modifier.css({ display: "grid", "place-items": "center" }).size(Sizes.small).margin({ horizontal: -5 }).borderRadius(Shapes.extraSmall).color(p.colors?.link ?? Colors.muted)
        .then(quiet(TINT)).then(touchTarget()).attrs({ "aria-haspopup": "dialog", "aria-expanded": String(open.value) }).overrideWith(p.parts?.more),
    }, () => Icon(DOTS, { size: 18, strokeWidth: 3 }));
    Popup({ expanded: open.value && hidden.length > 0, onDismissRequest: close, label, contentPadding: 6, modifier: Modifier.widthIn({ min: 180, max: "min(320px, calc(100vw - 24px))" }) }, () => {
      Column({ as: "ol", modifier: Modifier.margin(0).padding(0).css({ "list-style": "none" }).attr("role", "list"), horizontalAlignment: "stretch" }, () => {
        for (const item of hidden) {
          key(`${item.href} ${item.label}`, () => Element("li", {}, () => {
            const row = Modifier.css({ display: "flex", "align-items": "center", gap: "10px", "text-decoration": "none", "overflow-wrap": "anywhere" }).color("inherit")
              .heightIn({ min: Sizes.row }).padding({ horizontal: Spacing.medium, vertical: 6 }).borderRadius(Shapes.small);
            const draw = () => { item.icon?.(); Element("span", { text: item.label }); };
            if (item.href === undefined) Element("span", { modifier: row.color(Colors.muted) }, draw);
            else Link({ href: item.href, onClick: close, modifier: row.then(quiet(TINT)).focus((m) => m.css({ "outline-offset": "-2px" })) }, draw);
          }));
        }
      });
    });
  });
};

/**
 * Where people are on the site, and the way back up. It stays on one line: on a narrow screen the steps in the middle go behind a
 * button, and the start and the end stay.
 */
export const Breadcrumbs = (props: BreadcrumbsProps): void => {
  const p = { ...props, ...lookFor("breadcrumbs", props) };
  const { colors = {}, parts = {} } = p;
  useArrowCss();
  BasicBreadcrumbs<BreadcrumbItem>({
    items: p.items, label: p.label ?? "Breadcrumbs", maxItems: p.maxItems, structuredData: p.structuredData,
    modifier: Modifier.css(textCss({ style: Typography.bodySmall })).fillMaxWidth().css({ "min-width": "0" })
      .overrideWith(lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding })).overrideWith(p.modifier),
    itemModifier: ({ href }, { isCurrent }) => {
      const m = shape.heightIn({ min: Sizes.small }).then(p.shape === undefined ? undefined : Modifier.borderRadius(p.shape));
      if (isCurrent) return m.color(colors.content ?? Colors.onSurface).css({ "font-weight": "600", "text-decoration": "none" }).overrideWith(parts.current);
      const quietText = m.color(colors.link ?? Colors.muted);
      if (href === undefined) return quietText.overrideWith(parts.link);
      return quietText.css({ "text-decoration": "underline", "text-underline-offset": "0.25em", "text-decoration-thickness": "1px", "text-decoration-color": "color-mix(in oklab, currentColor 40%, transparent)" })
        .hover((h) => h.css({ "text-decoration-color": "currentColor", ...(!colors.link && { color: Colors.onSurface }) })).then(touchTarget()).overrideWith(parts.link);
    },
    separator: () => Element("span", { modifier: Modifier.css({ display: "inline-flex" }).padding({ horizontal: 6 }).color(colors.icon ?? Colors.muted).overrideWith(parts.separator) },
      p.separator ?? (() => Icon("M9 6l6 6-6 6", { size: 14, strokeWidth: 2, modifier: Modifier.attr("data-k-crumb-arrow", "") }))),
    more: (hidden) => More(hidden, p),
  }, face);
};
