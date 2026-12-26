import { BasicAvatar, Element, Icon, initialsOf, Modifier, numberOfName, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { avatarLabels, type AvatarLabels, type AvatarStatus } from "./avatar-labels.ts";
import { circleLook, pixelsOf, rem, TONES, type AvatarSize } from "./avatar-look.ts";

/** `border` is a ring around the circle and around the mark, in the color of what lies behind. */
export interface AvatarLook extends Look<"container" | "content" | "border", "picture" | "initials" | "icon" | "status"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** Also for those in an AvatarGroup. */
    avatar: AvatarLook;
  }
}

export interface AvatarProps extends WithModifier, AvatarLook {
  /** Its initials show while there is no picture, and the color is always the same for a name. */
  name: string;
  /** The picture. When it is missing or cannot be loaded, the initials stay. */
  src?: string | null;
  srcSet?: string;
  sizes?: string;
  /** A name, or a number of px. */
  size?: AvatarSize | number;
  /** Instead of a person when the name has no letters. */
  icon?: Content;
  status?: AvatarStatus;
  /** When the name stands next to it, screen readers would say it twice. The status is still said. */
  decorative?: boolean;
  /** The picture is loaded right away. For the one avatar at the top of a page. */
  priority?: boolean;
  labels?: Partial<AvatarLabels>;
}

const PERSON = ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4.5 20a7.5 7.5 0 0 1 15 0"];

const DISC = "M6 0a6 6 0 1 0 0 12A6 6 0 0 0 6 0z";
/** A disc, a clock, a disc with a bar, and a ring. What is cut out shows what lies behind. */
const MARKS: Record<AvatarStatus, { path: string; color: string }> = {
  online: { path: DISC, color: Colors.success },
  away: { path: `${DISC}M5.2 2.6h1.6v3l2 1.5-.9 1.3-2.7-2z`, color: Colors.warning },
  busy: { path: `${DISC}M2.8 5h6.4v2H2.8z`, color: Colors.error },
  offline: { path: `${DISC}M6 2.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z`, color: Colors.muted },
};
const mark = (status: AvatarStatus, size: number, border: string, own?: ModifierChain): void => {
  const { path, color } = MARKS[status];
  const side = Math.max(10, Math.round(size * 0.28));
  // On the line of the circle, below its middle, on the side where text ends.
  const away = rem(size * 0.146 - side / 2);
  Element("svg", {
    modifier: Modifier.position("absolute").css({ "inset-block-end": `max(${away}, -2px)`, "inset-inline-end": `max(${away}, -2px)`, "z-index": "1" }).size(rem(side)).color(color)
      .background(border).borderRadius("50%").shadow(`0 0 0 2px ${border}`).overrideWith(own),
    attrs: { viewBox: "0 0 12 12", "aria-hidden": "true" },
  }, () => Element("path", { attrs: { d: path, fill: "currentColor", "fill-rule": "evenodd" } }));
};

/**
 * Somebody, as a small round picture. Without one it shows their initials, and without a name a person.
 *
 * It lies flat, because pressing it does nothing. For a menu of the account, put it in an IconButton.
 */
export const Avatar = (props: AvatarProps): void => {
  const p = { ...props, ...lookFor("avatar", props) };
  const { name, status, colors = {}, parts = {} } = p;
  const size = pixelsOf(p.size);
  const initials = initialsOf(name, size < 32 ? 1 : 2);
  const words = [p.decorative ? "" : name.trim(), status && avatarLabels(p.labels)[status]].filter(Boolean).join(", ");
  BasicAvatar({
    src: p.src, srcSet: p.srcSet, sizes: p.sizes, priority: p.priority, contentDescription: words, imageModifier: Modifier.overrideWith(parts.picture),
    modifier: circleLook({ size, tone: initials ? numberOfName(name, TONES) : null, shape: p.shape, ...colors }).css({ isolation: "isolate" })
      .overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(p.modifier),
  }, ({ hasPicture }) => {
    if (!hasPicture) {
      if (initials) Element("span", { modifier: parts.initials, attrs: { "aria-hidden": "true" }, text: initials });
      else Element("span", { modifier: Modifier.css({ display: "grid" }).overrideWith(parts.icon) }, p.icon ?? (() => Icon(PERSON, { modifier: Modifier.size("1.5em") })));
    }
    if (status) mark(status, size, colors.border ?? Colors.surface, parts.status);
  });
};
