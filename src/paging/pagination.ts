import { key, type Content } from "../runtime/composer.ts";
import { rememberId } from "../runtime/remember.ts";
import { LocalRouter } from "../router/router.ts";
import { Alignment, Arrangement } from "../style/arrangement.ts";
import { widgetCss } from "../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";
import { Colors, Shapes, Typography } from "../style/theme.ts";
import { Element, type WithModifier } from "../ui/element.ts";
import { Row } from "../ui/layout/flex.ts";
import { Icon } from "../ui/media/media.ts";
import { Text } from "../ui/text/text.ts";
import { pageCountOf, pageSlots } from "./page-numbers.ts";

export interface PaginationLabels {
  /** Name of the whole control, e.g. "Pages of the listing table". */
  navigation: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  /** For screen readers, e.g. "Page 3". */
  page: (page: number) => string;
  /** On phones, instead of the numbers, e.g. "Page 3 of 12". */
  position: (page: number, pageCount: number) => string;
  /** Next to the choice of page sizes, e.g. "Rows per page". Needed together with `pageSizes`. */
  pageSize?: string;
  /** e.g. "21–40 of 213". Left out without it. */
  range?: (from: number, to: number, totalItems: number) => string;
}

export interface PaginationProps extends WithModifier {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  totalItems: number;
  labels: PaginationLabels;
  /** Address per page. Makes every number a real link, which also works in a new tab and before the script has loaded. */
  hrefFor?: (page: number) => string;
  /** For pages that are not in the address. Not called when there are links. */
  onPageChange?: (page: number) => void;
  /** Sizes to choose from. No choice without them. */
  pageSizes?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** How many numbers to show on both sides of the current one. Defaults to 1. */
  siblings?: number;
}

const ICONS = { first: "M18 6l-6 6 6 6M7 5v14", previous: "M15 6l-6 6 6 6", next: "M9 6l6 6-6 6", last: "M6 6l6 6-6 6M17 5v14" };

/** Page numbers, first, previous, next, and last. Phones get "Page 3 of 12" instead of the numbers. */
export const Pagination = (p: PaginationProps): void => {
  useArrowCss();
  const { totalItems, pageSize, labels } = p;
  const pageCount = pageCountOf(totalItems, pageSize);
  const page = Math.min(pageCount, Math.max(1, p.page));
  Row({
    modifier: Modifier.fillMaxWidth().css({ gap: "8px 16px" }).then(p.modifier), wrap: true,
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween,
  }, () => {
    if (p.pageSizes && p.onPageSizeChange) PageSizeChoice(p.pageSizes, pageSize, labels.pageSize ?? "", p.onPageSizeChange);
    if (labels.range && totalItems > 0) {
      Text(labels.range((page - 1) * pageSize + 1, Math.min(totalItems, page * pageSize), totalItems), {
        style: Typography.bodySmall, color: Colors.muted, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }),
      });
    }
    Element("nav", { attrs: { "aria-label": labels.navigation }, modifier: Modifier.css({ "margin-inline-start": "auto", "max-width": "100%" }) }, () => {
      Row({ as: "ul", modifier: Modifier.attr("role", "list"), verticalAlignment: Alignment.CenterVertically }, () => {
        const step = (name: keyof typeof ICONS, to: number) => key(name, () => {
          const enabled = to >= 1 && to <= pageCount && to !== page;
          PageItem(p, { to: enabled ? to : null, label: labels[name] }, () => Icon(ICONS[name], { modifier: ARROW }));
        });
        step("first", 1);
        step("previous", page - 1);
        Element("li", { modifier: Modifier.padding({ horizontal: 8 }).sm((m) => m.css({ display: "none" })) }, () => {
          Text(labels.position(page, pageCount), { style: Typography.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
        });
        pageSlots(page, pageCount, p.siblings).forEach((slot, i) => {
          if (slot === "gap") {
            key(`gap-${i}`, () => Element("li", {
              modifier: NUMBERS.width(44).css({ "justify-content": "center" }).color(Colors.muted), attrs: { "aria-hidden": "true" }, text: "…",
            }));
          } else {
            key(slot, () => PageItem(p, { to: slot, label: labels.page(slot), isCurrent: slot === page, modifier: NUMBERS }, () => Text(slot)));
          }
        });
        step("next", page + 1);
        step("last", pageCount);
      });
    });
  });
};

/** Arrows point the other way in right-to-left languages. */
const useArrowCss = widgetCss("pagination", ["[data-k-arrow]:dir(rtl){scale:-1 1}"]);
const ARROW = Modifier.attr("data-k-arrow", "");
const NUMBERS = Modifier.css({ display: "none" }).sm((m) => m.css({ display: "flex" }));

interface PageItemProps {
  /** null when there is nothing to go to. */
  to: number | null;
  label: string;
  isCurrent?: boolean;
  modifier?: ModifierChain;
}
const PageItem = (p: PaginationProps, item: PageItemProps, content: Content): void => {
  const { to, isCurrent = false } = item;
  const look = Modifier
    .css({ display: "inline-flex", "align-items": "center", "justify-content": "center", border: "0", "text-decoration": "none", "font-variant-numeric": "tabular-nums" })
    .heightIn({ min: 44 }).widthIn({ min: 44 }).padding({ horizontal: 8 }).borderRadius(Shapes.small)
    .background(isCurrent ? Colors.primary : "transparent").color(isCurrent ? Colors.onPrimary : Colors.onSurface)
    .css({ cursor: to === null ? "default" : "pointer" }).alpha(to === null ? 0.4 : 1)
    .hover((m) => (to === null || isCurrent ? m : m.background(Colors.surfaceVariant)));
  const attrs = { "aria-label": item.label, "aria-current": isCurrent ? "page" : null, "aria-disabled": to === null ? "true" : null } as const;
  const { hrefFor, onPageChange } = p;

  Element("li", { modifier: item.modifier }, () => {
    if (hrefFor) return PageLink(to === null ? null : hrefFor(to), look, attrs, content);
    // Not `disabled`: the button for the next page would lose the focus on the last one.
    Element("button", {
      modifier: look, attrs: { type: "button", ...attrs },
      on: { click: () => { if (to !== null && !isCurrent) onPageChange?.(to); } },
    }, content);
  });
};

const PageLink = (path: string | null, look: ModifierChain, attrs: Record<`aria-${string}`, string | null>, content: Content): void => {
  const router = LocalRouter.current;
  Element("a", {
    modifier: look,
    // Without an address it is no longer a stop for Tab, but it can keep the focus it had.
    attrs: { href: path === null ? null : router.href(path), role: path === null ? "link" : null, tabindex: path === null ? -1 : null, ...attrs },
    on: {
      click: (e) => {
        if (path === null || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        router.navigate(e.currentTarget.href);
      },
    },
  }, content);
};

const PageSizeChoice = (sizes: readonly number[], value: number, label: string, onChange: (pageSize: number) => void): void => {
  const id = rememberId("page-size");
  Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    Element("label", { attrs: { for: id }, text: label, modifier: Modifier.css({ "font-size": "0.875rem" }).color(Colors.muted) });
    Element("select", {
      modifier: Modifier.heightIn({ min: 44 }).padding({ horizontal: 10 }).background(Colors.surface).border(1, Colors.outline).borderRadius(Shapes.small),
      value: String(value), attrs: { id }, on: { change: (e) => onChange(Number(e.currentTarget.value)) },
    }, () => {
      for (const size of sizes) key(size, () => Element("option", { attrs: { value: String(size) }, text: String(size) }));
    });
  });
};
