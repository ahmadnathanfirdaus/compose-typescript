import { BasicAvatar, emit, initialsOf, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { PERSON } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { Colors, Shape, TextStyles } from "../theme/theme.ts";
import { contrastTextOn, lightDark } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";

export type AvatarVariant = "circular" | "rounded" | "square";
/** `border` is a ring of 2px outside of it, which an AvatarGroup has around each. */
export interface AvatarDefaults extends Look<"container" | "content" | "border", "img" | "fallback"> {
  /** Default: "circular" */
  variant?: AvatarVariant;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { avatar: AvatarDefaults }
}
export interface AvatarProps extends WithModifier, AvatarDefaults {
  /** Who or what it is, for screen readers. "" when the name stands next to it already. */
  contentDescription: string;
  /** The picture. While there is none, and when it cannot be loaded, the content shows instead. */
  src?: string | null;
  /** The same picture in other sizes, as in Image. */
  srcSet?: string;
  /** How wide it is on the page, for `srcSet`: "40px". */
  sizes?: string;
  /** Loaded right away. For the one avatar at the top of a page, not for those in a list. */
  priority?: boolean;
}

/** Internal: a component with avatars of a size of its own sets these on the element around them. */
export const AVATAR_SIZE = "--m-avatar-size";
export const AVATAR_FONT = "--m-avatar-font";
const CORNERS: Record<AvatarVariant, string> = { circular: "50%", rounded: Shape.borderRadius, square: "0" };

const lookOf = (p: AvatarDefaults): ModifierChain => {
  const { container, content = container ? contrastTextOn(container) : Colors.backgroundDefault, border } = p.colors ?? {};
  let m = Modifier.size(`var(${AVATAR_SIZE},40px)`).borderRadius(CORNERS[p.variant ?? "circular"]).then(forcedEdge())
    .css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0", overflow: "hidden", "vertical-align": "middle", "user-select": "none", "-webkit-user-select": "none" })
    .css({ "font-family": TextStyles.body1.fontFamily!, "font-size": `var(${AVATAR_FONT},1.25rem)`, "line-height": "1", "background-color": container ?? lightDark(Colors.grey400, Colors.grey600) }).color(content);
  if (border) m = m.border(2, border).css({ "box-sizing": "content-box" });
  return m.overrideWith(lookModifier(p));
};

/**
 * Somebody or something as a small picture, two letters, or an icon:
 *
 *   Avatar({ contentDescription: "Ana Putri", src: "/ana.jpg" });
 *   Avatar({ contentDescription: "Ana Putri" }, () => Typography("AP"));
 *
 * The content is on the page from the start and shows until the picture is there. Without content, that is the first letter of
 * `contentDescription` for something with a picture, and a person for something without. Another size: `Modifier.size(56)`.
 */
export const Avatar = (props: AvatarProps, content?: Content): void => {
  const p = { ...props, ...lookFor("avatar", props) };
  const { src, contentDescription, parts = {} } = p;
  const letter = src ? initialsOf(contentDescription, 1) : "";
  BasicAvatar({
    src, srcSet: p.srcSet, sizes: p.sizes, priority: p.priority, contentDescription, imageModifier: parts.img, modifier: lookOf(p).overrideWith(p.modifier),
  }, ({ hasPicture }) => {
    if (hasPicture) return;
    if (content) InheritText(content);
    else if (letter) emit("span", { text: letter });
    else SvgIcon(PERSON, { modifier: Modifier.size("75%").overrideWith(parts.fallback) });
  });
};
