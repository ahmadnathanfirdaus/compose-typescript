import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { Modifier } from "../style/modifier.ts";
import { Shapes } from "../style/theme.ts";
import { Element } from "../ui/element.ts";

/** One large picture with small ones in rows, left to right and top to bottom. */
export interface SpritePreviews {
  src: string;
  /** Size of one small picture. */
  width: number;
  height: number;
  columns: number;
  /** Time between two of them. */
  intervalMs: number;
  /** How many there are. Without it the last one is not known. */
  count?: number;
}
/** A WebVTT file whose cues name a picture, optionally with a part of it: `thumbs.jpg#xywh=160,0,160,90`. */
export interface VttPreviews {
  vtt: string;
}
export type SeekPreviews = SpritePreviews | VttPreviews;

export interface PreviewPicture {
  src: string;
  /** The part to show. null shows the whole picture. */
  area: { x: number; y: number; width: number; height: number } | null;
}
export interface PreviewCue extends PreviewPicture {
  startMs: number;
  endMs: number;
}

const toMillis = (time: string): number =>
  Math.round(time.trim().split(":").reduce((total, part) => total * 60 + Number(part), 0) * 1000);

/** `baseUrl` is the address of the file itself: names in it are relative to that. */
export const parsePreviewCues = (vtt: string, baseUrl: string): PreviewCue[] =>
  vtt.replace(/\r\n?/g, "\n").split(/\n{2,}/).flatMap((block) => {
    const lines = block.split("\n");
    const at = lines.findIndex((line) => line.includes("-->"));
    const name = lines[at + 1]?.trim();
    if (at < 0 || !name) return [];
    const [start, end] = lines[at].split("-->");
    const [address, part] = name.split("#xywh=");
    const [x, y, width, height] = (part ?? "").replace("pixel:", "").split(",").map(Number);
    return [{
      startMs: toMillis(start), endMs: toMillis(end.trim().split(/\s/)[0]),
      src: new URL(address, baseUrl).href, area: height ? { x, y, width, height } : null,
    }];
  });

const fromSprite = (s: SpritePreviews, positionMs: number): PreviewPicture => {
  const index = Math.min(Math.floor(positionMs / s.intervalMs), (s.count ?? Infinity) - 1);
  return { src: s.src, area: { x: (index % s.columns) * s.width, y: Math.floor(index / s.columns) * s.height, width: s.width, height: s.height } };
};

/** A function that finds the picture for a time. The WebVTT file is only fetched once `isNeeded`. */
export const rememberSeekPreviews = (previews: SeekPreviews | undefined, isNeeded: boolean): ((positionMs: number) => PreviewPicture | null) => {
  const cues = remember(() => mutableStateOf<PreviewCue[]>([]));
  const vtt = previews && "vtt" in previews ? previews.vtt : null;
  DisposableEffect(vtt, isNeeded, () => {
    if (!vtt || !isNeeded) return;
    const controller = new AbortController();
    const load = async () => {
      const { signal } = controller;
      try {
        const answer = await fetch(vtt, { signal });
        const text = answer.ok ? await answer.text() : "";
        if (!signal.aborted) cues.value = parsePreviewCues(text, new URL(vtt, document.baseURI).href);
      } catch {
        // Seeking works without pictures.
      }
    };
    void load();
    return () => controller.abort();
  });
  return (positionMs) => {
    if (!previews) return null;
    if (!("vtt" in previews)) return fromSprite(previews, positionMs);
    return cues.value.find((c) => positionMs >= c.startMs && positionMs < c.endMs) ?? null;
  };
};

export const PreviewImage = ({ src, area }: PreviewPicture): void => {
  // The address ends up inside url("..."), so nothing in it may end that early.
  const address = src.replace(/["\\\n]/g, encodeURIComponent);
  const frame = Modifier.borderRadius(Shapes.extraSmall).css({ overflow: "hidden", "max-width": "none" });
  if (!area) return Element("img", { modifier: frame.width(160), attrs: { src, alt: "" } });
  Element("div", {
    modifier: frame.style({
      width: `${area.width}px`, height: `${area.height}px`, background: `url("${address}") -${area.x}px -${area.y}px no-repeat`,
    }),
  });
};
