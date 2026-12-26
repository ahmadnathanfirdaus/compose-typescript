import type { Attachment } from "../../host/types.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

export interface BasicAvatarProps extends WithModifier {
  /** Who it is, for screen readers. "" when the name stands next to it already. */
  contentDescription: string;
  /** The picture. While there is none, and when it cannot be loaded, the content shows instead. */
  src?: string | null;
  srcSet?: string;
  sizes?: string;
  /** For the picture, which lies over the content and fills it. */
  imageModifier?: ModifierChain;
  /** Loaded right away. For the one avatar at the top of a page, not for those in a list. */
  priority?: boolean;
}

export interface AvatarState {
  /** The picture is there, so nothing has to stand in for it. */
  hasPicture: boolean;
}

const BOX = Modifier.css({ position: "relative", display: "inline-grid", "place-items": "center", "flex-shrink": "0" });
const PICTURE = Modifier.position("absolute").css({ inset: "0", width: "100%", height: "100%", "object-fit": "cover", "border-radius": "inherit" });

/**
 * A picture of somebody over something that stands in for it, such as their initials:
 *
 *   BasicAvatar({ src: user.photo, contentDescription: user.name }, ({ hasPicture }) => { if (!hasPicture) BasicText(initialsOf(user.name)); });
 *
 * What stands in is on the page from the start, so there is never an empty place or a broken picture.
 */
export const BasicAvatar = (p: BasicAvatarProps, content: (state: AvatarState) => void): void => {
  const { src, contentDescription } = p;
  const picture = remember(src, () => mutableStateOf<"loading" | "loaded" | "failed">("loading"));
  const loaded = () => { picture.value = "loaded"; };
  const fail = () => { picture.value = "failed"; };
  const follow = (img: HTMLImageElement) => {
    if (!img.complete) return;
    if (img.naturalWidth) loaded();
    // Broken, or a drawing without a size of its own.
    else img.decode?.().then(loaded, fail);
  };
  // It may have loaded or failed before the page came to life.
  const missed: Attachment = { name: "avatarPicture", key: src, value: null, setup: (el) => follow(el as HTMLImageElement) };
  const hasPicture = Boolean(src) && picture.value === "loaded";
  Element("span", {
    modifier: BOX.attrs(contentDescription ? { role: "img", "aria-label": contentDescription } : { "aria-hidden": "true" }).then(p.modifier),
  }, () => {
    content({ hasPicture });
    if (!src || picture.value === "failed") return;
    Element("img", {
      modifier: PICTURE.attach(missed).then(p.imageModifier),
      attrs: { src, srcset: p.srcSet, sizes: p.sizes, alt: "", loading: p.priority ? "eager" : "lazy", decoding: "async", draggable: "false" },
      on: { load: loaded, error: fail },
    });
  });
};
