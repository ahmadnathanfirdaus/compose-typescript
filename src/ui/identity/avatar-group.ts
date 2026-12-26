import { BasicButton, Element, key, Modifier, visuallyHidden, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { raised } from "../look/relief.ts";
import { Colors, Sizes } from "../theme/theme.ts";
import { Avatar, type AvatarProps } from "./avatar.ts";
import { avatarLabels, type AvatarLabels } from "./avatar-labels.ts";
import { circleLook, pixelsOf, rem, type AvatarSize } from "./avatar-look.ts";

/** `container` and `content` belong to the "+3", and `border` is the ring that keeps the circles apart. */
export interface AvatarGroupLook extends Look<"container" | "content" | "border" | "edge", "avatar" | "more"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { avatarGroup: AvatarGroupLook }
}

export interface AvatarGroupProps extends WithModifier, AvatarGroupLook {
  /** What these people are together, for screen readers, e.g. "Members". */
  label: string;
  avatars: readonly Omit<AvatarProps, "size" | "decorative">[];
  /** How many circles there are at most before the "+3". One person alone is shown instead of a "+1". */
  max?: number;
  /** How many people there are, when `avatars` only holds the first of them. */
  total?: number;
  size?: AvatarSize | number;
  /** Makes a button of the "+3", for example to open a list with everybody. */
  onMoreClick?: () => void;
  labels?: Partial<AvatarLabels>;
}

/** How much of a circle lies below the one before it. */
const OVERLAP = 0.18;

/** People that belong together, one over the other. The names behind the "+3" are read by screen readers too. */
export const AvatarGroup = (props: AvatarGroupProps): void => {
  const p = { ...props, ...lookFor("avatarGroup", props) };
  const { avatars, max = 4, colors = {}, parts = {}, onMoreClick } = p;
  const size = pixelsOf(p.size);
  const total = Math.max(p.total ?? 0, avatars.length);
  const shown = total <= max + 1 && avatars.length === total ? total : Math.min(max, avatars.length);
  const rest = total - shown;
  const border = colors.border ?? Colors.surface;
  const covered = rem(size * OVERLAP);
  // The first one lies on top, so nobody covers a mark, which is on the side of the next one.
  const place = (i: number) => Modifier.css({ position: "relative", display: "inline-grid", "list-style": "none", "z-index": String(shown - i), "margin-inline-start": rem(-size * OVERLAP) });

  const More = () => {
    const words = avatarLabels(p.labels).more(rest, avatars.slice(shown).map(({ name }) => name));
    const text = () => Element("span", { attrs: { "aria-hidden": "true" }, text: `+${rest}` });
    // More than two digits need more room than a circle has.
    const look = circleLook({ size, letters: 0.34, tone: null, isButton: Boolean(onMoreClick), shape: p.shape, border, container: colors.container, content: colors.content })
      .css({ display: "inline-grid", "place-items": "center", width: "auto", "min-width": rem(size), "font-variant-numeric": "tabular-nums" })
      .css({ "box-sizing": "border-box", padding: `0 ${rem(size * 0.14)}`, "padding-inline-start": `calc(${covered} + 4px)` }).borderRadius(p.shape ?? "999px");
    const own = lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding });
    if (!onMoreClick) {
      return Element("span", { modifier: look.overrideWith(own).overrideWith(parts.more) }, () => {
        text();
        Element("span", { modifier: visuallyHidden, text: words });
      });
    }
    const face = raised({ color: colors.container, contentColor: colors.content, edge: colors.edge, height: Sizes.edgeSmall });
    BasicButton({
      onClick: onMoreClick, contentDescription: words,
      modifier: look.then(face).borderRadius(p.shape ?? "999px").css({ height: rem(size) }).overrideWith(own).overrideWith(parts.more),
    }, text);
  };

  Element("ul", {
    modifier: Modifier.css({ display: "flex", "flex-wrap": "wrap", "row-gap": "4px", "align-items": "center", isolation: "isolate", margin: "0", padding: "0", "padding-inline-start": covered }).attrs({ role: "list", "aria-label": p.label }).overrideWith(p.modifier),
  }, () => {
    avatars.slice(0, shown).forEach((avatar, i) => {
      key(`${i} ${avatar.name}`, () => Element("li", { modifier: place(i) }, () => {
        Avatar({ ...avatar, size, shape: avatar.shape ?? p.shape, colors: { border, ...avatar.colors }, modifier: Modifier.css({ "font-size": `max(0.8125rem, ${rem(size * 0.36)})` }).overrideWith(parts.avatar).overrideWith(avatar.modifier) });
      }));
    });
    if (rest > 0) Element("li", { modifier: place(shown) }, More);
  });
};
