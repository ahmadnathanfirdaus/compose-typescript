import { BasicAvatarGroup, emit, Modifier, type WithModifier } from "../../framework.ts";
import { lookFor, provideLooks, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { Avatar, type AvatarVariant } from "./avatar.ts";

/** `container` and `content` belong to the "+3", and `border` is the ring that keeps the avatars apart, in the color of what lies behind. */
export interface AvatarGroupDefaults extends Look<"container" | "content" | "border", "surplus"> {
  /** How many places there are, that of the "+3" included. Default: 5 */
  max?: number;
  /** How much they lie over each other: 8px, 16px for "small", or any number of px. Default: "medium" */
  spacing?: "small" | "medium" | number;
  /** For all of them. Default: "circular" */
  variant?: AvatarVariant;
  /** Says for people who cannot see it what the "+3" means: `(rest) => \`${rest} more\``. */
  surplusLabel?: (rest: number) => string;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { avatarGroup: AvatarGroupDefaults }
}
export interface AvatarGroupProps<T> extends WithModifier, AvatarGroupDefaults {
  /** What these people are together, for screen readers, e.g. "Members". */
  contentDescription: string;
  /** The people, the most important ones first. The content draws one of them. */
  items: readonly T[];
  /** Keeps an avatar together with its place when the list changes. The place by default. */
  itemKey?: (item: T, index: number) => string | number;
  /** How many there are, when `items` only holds the first of them. */
  total?: number;
  /** Draws what is in the last place instead of "+3". */
  surplus?: (rest: number) => void;
}
const OVERLAPS = { small: 16, medium: 8 };

/**
 * People that belong together, one over the other, and how many more there are:
 *
 *   AvatarGroup({ contentDescription: "Members", items: members, max: 4 }, (member) => Avatar({ contentDescription: member.name, src: member.photo }));
 */
export const AvatarGroup = <T>(props: AvatarGroupProps<T>, content: (item: T, index: number) => void): void => {
  const p: AvatarGroupProps<T> = { ...props, ...lookFor("avatarGroup", props) };
  const { items, itemKey = (_, index) => index, max = 5, spacing = "medium", variant, colors = {}, parts = {} } = p;
  const overlap = typeof spacing === "number" ? spacing : OVERLAPS[spacing];
  const look = { variant, shape: p.shape, textStyle: p.textStyle, colors: { border: colors.border ?? Colors.backgroundDefault } };
  provideLooks({ avatar: look }, () => {
    BasicAvatarGroup({
      label: p.contentDescription, count: items.length, total: p.total, max: Math.max(1, max - 1), itemKey: (i) => itemKey(items[i], i),
      // The first one is on top.
      itemModifier: (i, shown) => Modifier.css({ display: "flex", position: "relative", "z-index": String(shown - i), "margin-inline-start": i ? `${-overlap}px` : "0" }),
      more: (rest) => Avatar(
        { contentDescription: p.surplusLabel?.(rest) ?? `+${rest}`, colors: { container: colors.container, content: colors.content }, modifier: parts.surplus },
        () => (p.surplus ? p.surplus(rest) : emit("span", { text: `+${rest}` })),
      ),
      modifier: Modifier.css({ isolation: "isolate" }).padding(p.contentPadding ?? 0).overrideWith(p.modifier),
    }, (i) => content(items[i], i));
  });
};
