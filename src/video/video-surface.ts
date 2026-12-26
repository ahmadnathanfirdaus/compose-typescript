import { key } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember, rememberElementRef } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import type { ElementRef } from "../host/types.ts";
import { Modifier } from "../style/modifier.ts";
import { Element, type WithModifier } from "../foundation/element.ts";
import type { PlayerState } from "./player-state.ts";
import { HLS_TYPE, isHls, sourceKey, type StreamAdapter, type VideoSource } from "./video-source.ts";

export interface VideoCaptions {
  src: string;
  srclang: string;
  label: string;
  /** On from the start. */
  default?: boolean;
}
export interface VideoSurfaceProps extends WithModifier {
  player: PlayerState;
  src?: string;
  /** Several formats, best first. The browser takes the first one it can play. */
  sources?: readonly VideoSource[];
  /** Read by screen readers. Leave it out only when something around the video already has this name. */
  contentDescription?: string;
  /** Shown before playing. iPhones show nothing at all without it. */
  poster?: string;
  captions?: readonly VideoCaptions[];
  loop?: boolean;
  /** Default: "metadata". Use "none" for lists with many videos. */
  preload?: "none" | "metadata" | "auto";
  /** The controls of the browser. */
  controls?: boolean;
  /** Default: "contain" */
  contentScale?: "contain" | "cover";
  /** Needed for captions and captureFrame() when the files come from another domain. */
  crossOrigin?: "anonymous" | "use-credentials";
  streamAdapter?: StreamAdapter;
  ref?: ElementRef<HTMLVideoElement>;
}

/** Only the picture, for players with controls of your own. */
export const VideoSurface = (p: VideoSurfaceProps): void => {
  const { player, streamAdapter } = p;
  const own = rememberElementRef<HTMLVideoElement>();
  const ref = p.ref ?? own;
  const sources = p.sources ?? (p.src ? [{ src: p.src }] : []);
  const id = sourceKey(sources);
  const stream = sources.find(isHls);
  /** Only known in the browser, so the exported HTML always has the address itself. */
  const adapted = remember(() => mutableStateOf<string | null>(null));
  const usesAdapter = adapted.value === id;

  Element("video", {
    ref,
    modifier: Modifier.fillMaxSize().css({ "object-fit": p.contentScale ?? "contain" }).then(p.modifier)
      .attach({ name: "playback", key: player, value: null, setup: (el) => player.connect(el as HTMLVideoElement) })
      .attach({ name: "playback-source", key: id, value: null, setup: () => player.openSource(sources.length > 1) }),
    attrs: {
      // One address goes on the element itself, because a change of <source> is not noticed by browsers.
      src: usesAdapter || sources.length !== 1 ? undefined : sources[0].src,
      poster: p.poster, controls: p.controls, loop: p.loop, playsinline: true, preload: p.preload ?? "metadata",
      // Not state: the attribute is only the initial value, and what the person chose must not be overwritten.
      muted: player.startsMuted || undefined, crossorigin: p.crossOrigin, "aria-label": p.contentDescription,
    },
  }, () => {
    if (!usesAdapter && sources.length > 1) {
      for (const s of sources) key(s.src, () => Element("source", { attrs: { src: s.src, type: s.type } }));
    }
    for (const c of p.captions ?? []) {
      key(c.src, () => Element("track", { attrs: { kind: "captions", src: c.src, srclang: c.srclang, label: c.label, default: c.default } }));
    }
  });

  DisposableEffect(id, streamAdapter, () => {
    const needsAdapter = stream && streamAdapter && !ref.current?.canPlayType(HLS_TYPE);
    adapted.value = needsAdapter ? id : null;
  });
  DisposableEffect(usesAdapter, id, player.attempt, () => {
    if (!usesAdapter || !stream || !streamAdapter) return;
    const controller = new AbortController();
    const { signal } = controller;
    const onError: Parameters<StreamAdapter>[2]["onError"] = (kind, cause) => {
      if (!signal.aborted) player.fail(kind, cause);
    };
    const run = async () => {
      try {
        await streamAdapter(ref.current!, stream.src, { signal, onError });
      } catch (e) {
        onError("unknown", e);
      }
    };
    player.clearError();
    void run();
    return () => controller.abort();
  });
};
