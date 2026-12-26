import {
  touchTarget, key, rememberId, LocalRouter, Alignment, Arrangement, widgetCss, Modifier, Element, Row, Icon, pageCountOf, pageSlots, type Content,
  type ModifierChain, type WithModifier,
} from "../../framework.ts";
import { edgeOf, readableOn } from "../theme/color-from-accent.ts";
import { Colors, Sizes, Typography } from "../theme/theme.ts";
import { Select } from "../form/select.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { tray, trayKey } from "../look/relief.ts";
import { Text } from "../text/text.ts";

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

/** `container` is the tray with the pages in it, `selected` the page that is open, and `edge` its side. */
export type PaginationColors = "container" | "content" | "selected" | "selectedContent" | "edge" | "label";
/** `item` is every number and arrow, `arrow` only those, and `range` the text such as "21–40 of 213". */
export type PaginationParts = "tray" | "item" | "arrow" | "range" | "pageSize";
/** `shape` and `contentPadding` are for the tray, and `textStyle` for the numbers. */
export interface PaginationLook extends Look<PaginationColors, PaginationParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { pagination: PaginationLook }
}

export interface PaginationProps extends WithModifier, PaginationLook {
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
export const Pagination = (props: PaginationProps): void => {
  useArrowCss();
  const p: PaginationProps = { ...props, ...lookFor("pagination", props) };
  const { colors = {}, parts = {} } = p;
  const { totalItems, pageSize, labels } = p;
  const pageCount = pageCountOf(totalItems, pageSize);
  const page = Math.min(pageCount, Math.max(1, p.page));
  Row({
    modifier: Modifier.fillMaxWidth().css({ gap: "8px 16px" }).overrideWith(p.modifier), wrap: true,
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween,
  }, () => {
    if (p.pageSizes && p.onPageSizeChange) PageSizeChoice(p, p.pageSizes, p.onPageSizeChange);
    if (labels.range && totalItems > 0) {
      Text(labels.range((page - 1) * pageSize + 1, Math.min(totalItems, page * pageSize), totalItems), {
        style: Typography.bodySmall, color: colors.label ?? Colors.muted, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }).overrideWith(parts.range),
      });
    }
    Element("nav", { attrs: { "aria-label": labels.navigation }, modifier: Modifier.css({ "margin-inline-start": "auto", "max-width": "100%" }) }, () => {
      Row({ as: "ul", modifier: tray(colors.container).attr("role", "list").overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(parts.tray), verticalAlignment: Alignment.CenterVertically }, () => {
        const step = (name: keyof typeof ICONS, to: number) => key(name, () => {
          const enabled = to >= 1 && to <= pageCount && to !== page;
          PageItem(p, { to: enabled ? to : null, label: labels[name], look: parts.arrow }, () => Icon(ICONS[name], { modifier: ARROW }));
        });
        step("first", 1);
        step("previous", page - 1);
        Element("li", { modifier: Modifier.padding({ horizontal: 8 }).sm((m) => m.css({ display: "none" })) }, () => {
          Text(labels.position(page, pageCount), { style: Typography.label, color: colors.content, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "white-space": "nowrap" }) });
        });
        pageSlots(page, pageCount, p.siblings).forEach((slot, i) => {
          if (slot === "gap") {
            key(`gap-${i}`, () => Element("li", {
              modifier: NUMBERS.widthIn({ min: 28 }).css({ "justify-content": "center" }).color(colors.content ?? Colors.muted), attrs: { "aria-hidden": "true" }, text: "…",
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
  /** For the button or link itself. */
  look?: ModifierChain;
}
/** The tray around it is as high as every other control. */
const HEIGHT = `calc(${Sizes.control} - 6px)`;
const ITEM = Modifier.css({
  display: "inline-flex", "align-items": "center", "justify-content": "center", "text-decoration": "none", "font-variant-numeric": "tabular-nums", "font-weight": "600", "font-size": "0.9375rem",
}).heightIn({ min: HEIGHT }).widthIn({ min: HEIGHT }).padding({ horizontal: 8, vertical: 0 });

const PageItem = (p: PaginationProps, item: PageItemProps, content: Content): void => {
  const { to, isCurrent = false } = item;
  const { colors = {}, textStyle, parts } = p;
  const { selected } = colors;
  let look = ITEM.then(trayKey({
    selected: isCurrent, color: selected, contentColor: colors.selectedContent ?? (selected && readableOn(selected)), edge: colors.edge ?? (selected && edgeOf(selected)),
  })).then(touchTarget());
  if (colors.content && !isCurrent) look = look.color(colors.content).hover((m) => m.color(colors.content!));
  look = look.overrideWith(lookModifier({ textStyle })).overrideWith(parts?.item).overrideWith(item.look);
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

const PageSizeChoice = (p: PaginationProps, sizes: readonly number[], onChange: (pageSize: number) => void): void => {
  const id = rememberId("page-size");
  const label = p.labels.pageSize ?? "";
  Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8), modifier: p.parts?.pageSize }, () => {
    Text(label, { as: "label", style: Typography.bodySmall, color: p.colors?.label ?? Colors.muted, modifier: Modifier.attr("for", id) });
    Select({
      label, hideLabel: true, value: String(p.pageSize), onValueChange: (value) => onChange(Number(value)), options: sizes.map((size) => ({ value: String(size), label: String(size) })),
      modifier: Modifier.width("auto"), parts: { input: Modifier.id(id) },
    });
  });
};
