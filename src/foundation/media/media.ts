import { key } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../element.ts";

export interface ImageSource {
  srcSet: string;
  type?: string;
  media?: string;
  sizes?: string;
}
export interface ImageProps extends WithModifier {
  src: string;
  /** Use "" for decorative images only. */
  contentDescription: string;
  width?: number;
  height?: number;
  /** The same picture in other sizes: "/hills-400.jpg 400w, /hills-800.jpg 800w". */
  srcSet?: string;
  /** How wide it is on the page, for `srcSet`: "(min-width: 600px) 400px, 100vw". */
  sizes?: string;
  /** Alternative formats or crops; wrapped in <picture>. */
  sources?: ImageSource[];
  contentScale?: "cover" | "contain" | "fill" | "none";
  /** For the main image on the first screen: loaded right away instead of lazily. */
  priority?: boolean;
}
/** A picture with its size, so nothing jumps. */
export const Image = (p: ImageProps): void => {
  const img = () => Element("img", {
    modifier: (p.contentScale ? Modifier.css({ "object-fit": p.contentScale }) : Modifier).then(p.modifier),
    attrs: {
      src: p.src, alt: p.contentDescription, srcset: p.srcSet, sizes: p.sizes, width: p.width, height: p.height,
      loading: p.priority ? "eager" : "lazy", decoding: "async", fetchpriority: p.priority ? "high" : null,
    },
  });
  if (!p.sources?.length) return img();
  Element("picture", { modifier: Modifier.css({ display: "contents" }).attr("data-k-through", "") }, () => {
    for (const s of p.sources!) {
      key(s.srcSet, () => Element("source", { attrs: { srcset: s.srcSet, type: s.type, media: s.media, sizes: s.sizes } }));
    }
    img();
  });
};

export interface VideoProps extends WithModifier {
  src: string;
  /** Read by screen readers. */
  contentDescription: string;
  poster?: string;
  captions?: { src: string; srclang: string; label: string }[];
  controls?: boolean;
  /** Always muted, because browsers block autoplay with sound. */
  autoplay?: boolean;
  loop?: boolean;
  width?: number;
  height?: number;
}
/** The video element of the browser. */
export const Video = (p: VideoProps): void => {
  Element("video", {
    modifier: p.modifier,
    attrs: {
      src: p.src, poster: p.poster, controls: p.controls ?? !p.autoplay, autoplay: p.autoplay, muted: p.autoplay, loop: p.loop,
      playsinline: true, preload: "metadata", width: p.width, height: p.height, "aria-label": p.contentDescription,
    },
  }, () => {
    for (const c of p.captions ?? []) {
      key(c.src, () => Element("track", { attrs: { kind: "captions", src: c.src, srclang: c.srclang, label: c.label } }));
    }
  });
};

export interface EmbedProps extends WithModifier {
  src: string;
  /** Required title for screen readers. */
  title: string;
  allow?: string;
  sandbox?: string;
}
/** Another page inside an iframe: maps, videos, forms. */
export const Embed = (p: EmbedProps): void => {
  Element("iframe", {
    modifier: Modifier.fillMaxWidth().then(p.modifier),
    attrs: {
      src: p.src, title: p.title, allow: p.allow, sandbox: p.sandbox, loading: "lazy", allowfullscreen: true,
      referrerpolicy: "strict-origin-when-cross-origin",
    },
  });
};

export interface IconProps extends WithModifier {
  /** Leave empty when purely decorative. */
  contentDescription?: string;
  size?: number;
  viewBox?: string;
  strokeWidth?: number;
}
/** SVG line icon. `paths` holds "d" attributes. Follows the text color. */
export const Icon = (paths: string | string[], p: IconProps = {}): void => {
  const size = p.size ?? 20;
  Element("svg", {
    modifier: Modifier.css({ "flex-shrink": "0" }).then(p.modifier),
    attrs: {
      viewBox: p.viewBox ?? "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor",
      "stroke-width": p.strokeWidth ?? 1.75, "stroke-linecap": "round", "stroke-linejoin": "round",
      ...(p.contentDescription ? { role: "img", "aria-label": p.contentDescription } : { "aria-hidden": "true" }),
    },
  }, () => {
    for (const d of [paths].flat()) key(d, () => Element("path", { attrs: { d } }));
  });
};
