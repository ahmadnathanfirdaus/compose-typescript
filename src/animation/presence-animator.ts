import { cssTimingOf, supportedEasing } from "./css-timing.ts";
import type { Effects, EnterTransition, ExitTransition } from "./enter-exit.ts";
import { prefersReducedMotion } from "./reduced-motion.ts";
import type { AnimationSpec, CssTiming } from "./types.ts";

type Styles = Record<string, string>;
type Kind = keyof Effects;

/** One effect turned into CSS. Each uses its own property, so they can run side by side with their own timing. */
interface Track {
  kind: Kind;
  rest: Styles;
  away: Styles;
  /** Applied for as long as the animation runs. */
  constant: Styles;
  timing: CssTiming;
  /** Moves the content so that this part of it stays in view while its container is smaller. */
  anchor?: { axis: "x" | "y"; property: "height" | "width"; amount: number };
}
interface RunningTrack {
  track: Track;
  animations: Animation[];
}

const REDUCED_FADE_MS = 150;
/** Browsers pause animations in hidden tabs, so leaving content does not wait for them longer than this. */
const GRACE_MS = 100;

/** Half a pixel less than it needs is enough to wrap a text. The other one is for elements that are scaled. */
const widthOf = (element: HTMLElement): number => {
  const [{ width }, whole] = [element.getBoundingClientRect(), element.offsetWidth];
  return Math.abs(width - whole) < 1 ? width : whole;
};

const shifted = (rest: string, x: number, y: number): string => {
  if (!rest || rest === "none") return `${x}px ${y}px`;
  // Modifier.offset() uses the same property.
  const [restX, restY = "0px"] = rest.match(/[\w-]+\([^)]*\)|[^\s]+/g)!;
  return `calc(${restX} + ${x}px) calc(${restY} + ${y}px)`;
};

/** Runs enter and exit transitions of one element in the browser's own animation engine, without JavaScript per frame. */
export class PresenceAnimator {
  private element: HTMLElement | null = null;
  private readonly running = new Map<Kind, RunningTrack>();

  constructor(private readonly label?: string) {}

  enter(element: HTMLElement, transition: EnterTransition, fallback: AnimationSpec): void {
    this.play(element, transition.effects, fallback, true);
  }

  /** Resolves when the content can be removed, also when enter() took over in the meantime. */
  async exit(element: HTMLElement, transition: ExitTransition, fallback: AnimationSpec): Promise<void> {
    const tracks = this.play(element, transition.effects, fallback, false);
    if (!tracks.length) return;
    const animations = [...this.running.values()].flatMap((r) => r.animations);
    const limit = Math.max(...tracks.map(({ timing }) => timing.delay + timing.duration)) + GRACE_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      Promise.allSettled(animations.map((a) => a.finished)),
      new Promise((done) => { timer = setTimeout(done, limit); }),
    ]);
    clearTimeout(timer);
  }

  /** Drops everything that moves or was left in its last position, for an element that is hidden in another way. */
  stop(): void {
    for (const { animations } of this.running.values()) for (const a of animations) a.cancel();
    this.running.clear();
  }

  private play(element: HTMLElement, effects: Effects, fallback: AnimationSpec, entering: boolean): Track[] {
    if (this.element !== element) this.running.clear();
    this.element = element;
    if (typeof element.animate !== "function") return [];

    const computed = getComputedStyle(element) as unknown as Styles;
    const interrupted = this.running.size > 0;
    const valuesOf = ({ rest }: Track): Styles => Object.fromEntries(Object.keys(rest).map((name) => [name, computed[name]]));
    const current = new Map([...this.running].map(([kind, { track }]) => [kind, { track, from: valuesOf(track) }] as const));
    this.stop();

    const reduced = prefersReducedMotion();
    const tracks = tracksOf(element, computed, reduced ? { fade: effects.fade } : effects, fallback);
    if (reduced) for (const t of tracks) t.timing = { duration: Math.min(t.timing.duration, REDUCED_FADE_MS), delay: 0, easing: "ease-out" };

    for (const track of tracks) {
      const now = current.get(track.kind)?.from;
      current.delete(track.kind);
      // Content that is already partly visible must not jump away first.
      if (entering && interrupted && !now) continue;
      const from = now ?? (entering ? track.away : track.rest);
      this.start(element, track, from, entering ? track.rest : track.away, entering);
    }
    // Effects of the interrupted transition that this one does not have go back to rest.
    if (!reduced) {
      const timing = tracks[0]?.timing ?? cssTimingOf(fallback);
      for (const { track, from } of current.values()) {
        const rest = valuesOf(track);
        this.start(element, { ...track, rest, timing }, from, rest, true);
      }
    }
    return tracks;
  }

  private start(element: HTMLElement, track: Track, from: Styles, to: Styles, entering: boolean): void {
    const { timing, constant, anchor } = track;
    const options: KeyframeAnimationOptions = {
      duration: timing.duration, delay: timing.delay, easing: supportedEasing(timing.easing),
      // Leaving content stays hidden until it is removed.
      fill: entering ? "backwards" : "both",
      ...(this.label && { id: this.label }),
    };
    const contents: [child: Element, frames: Styles[]][] = [];
    if (anchor) {
      const full = parseFloat(track.rest[anchor.property]);
      const shift = (styles: Styles) => {
        const offset = (parseFloat(styles[anchor.property]) - full) * anchor.amount;
        return { translate: anchor.axis === "x" ? `${offset}px 0px` : `0px ${offset}px` };
      };
      for (const child of element.children) {
        // Measured before the container moves. Without a fixed width, text would wrap again on every frame.
        const fixed: Styles = anchor.axis === "x" ? { minWidth: `${widthOf(child as HTMLElement)}px` } : {};
        contents.push([child, [{ ...shift(from), ...fixed }, { ...shift(to), ...fixed }]]);
      }
    }
    const animations = [
      element.animate([{ ...from, ...constant }, { ...to, ...constant }], options),
      // Added to the translate a child may already have.
      ...contents.map(([child, frames]) => child.animate(frames, { ...options, composite: "add" })),
    ];
    // cancel() rejects this promise, and a test DOM reports that as an error when nobody listens.
    for (const a of animations) a.finished?.catch(() => {});
    const entry: RunningTrack = { track, animations };
    this.running.set(track.kind, entry);
    if (entering) {
      animations[0].onfinish = () => {
        if (this.running.get(track.kind) === entry) this.running.delete(track.kind);
      };
    }
  }
}

/** Safari knows "clip" from version 16. */
const cutOff = (): string => (globalThis.CSS?.supports?.("overflow", "clip") === false ? "hidden" : "clip");

const isInFlow = (element: Element): boolean => element.getClientRects().length > 0 && !/absolute|fixed/.test(getComputedStyle(element).position);
/** Whether something else takes room on this side of the element, in the same parent. */
const hasNeighbor = (element: Element, side: "previousElementSibling" | "nextElementSibling"): boolean => {
  for (let at = element[side]; at; at = at[side]) if (isInFlow(at)) return true;
  return false;
};
/**
 * What is gone along with the element besides its size and padding: borders, margins, and the gap of a Row or Column around it. Only
 * what is there, as pairs of the value at rest and the value of nothing.
 */
const surroundings = (element: HTMLElement, computed: Styles, vertical: boolean): [name: string, rest: string, away: string][] => {
  const [start, end] = vertical ? ["Top", "Bottom"] : ["Left", "Right"];
  const parent = (element.parentElement ? getComputedStyle(element.parentElement) : {}) as Styles;
  const isAlong = parent.display?.endsWith("flex") && (parent.flexDirection ?? "row").startsWith("column") === vertical;
  const gap = isAlong ? parseFloat(vertical ? parent.rowGap : parent.columnGap) || 0 : 0;
  const before = gap > 0 && hasNeighbor(element, "previousElementSibling");
  const after = gap > 0 && !before && hasNeighbor(element, "nextElementSibling");
  const isMirrored = !vertical && parent.direction === "rtl";
  const sides: [string, boolean][] = [[start, isMirrored ? after : before], [end, isMirrored ? before : after]];
  return sides.flatMap(([side, hasGap]) => {
    const [border, margin] = [`border${side}Width`, `margin${side}`];
    const found: [string, string, string][] = [];
    if (parseFloat(computed[border])) found.push([border, computed[border], "0px"]);
    if (hasGap || parseFloat(computed[margin])) found.push([margin, computed[margin] || "0px", `${hasGap ? -gap : 0}px`]);
    return found;
  });
};

const tracksOf = (element: HTMLElement, computed: Styles, effects: Effects, fallback: AnimationSpec): Track[] => {
  const tracks: Track[] = [];
  const { fade, slide, scale } = effects;
  const timingOf = (effect: { animationSpec?: AnimationSpec }) => cssTimingOf(effect.animationSpec ?? fallback);

  if (fade) {
    tracks.push({ kind: "fade", rest: { opacity: computed.opacity || "1" }, away: { opacity: String(fade.alpha) }, constant: {}, timing: timingOf(fade) });
  }
  if (slide) {
    const { x, y } = slide.offset({ width: element.offsetWidth, height: element.offsetHeight });
    const rest = computed.translate || "none";
    tracks.push({ kind: "slide", rest: { translate: rest }, away: { translate: shifted(rest, x, y) }, constant: {}, timing: timingOf(slide) });
  }
  if (scale) {
    tracks.push({
      kind: "scale", rest: { scale: computed.scale || "none" }, away: { scale: String(scale.scale) },
      constant: { transformOrigin: scale.origin }, timing: timingOf(scale),
    });
  }
  for (const property of ["height", "width"] as const) {
    const effect = effects[property];
    if (!effect) continue;
    const vertical = property === "height";
    const padding = vertical ? ["paddingTop", "paddingBottom"] : ["paddingLeft", "paddingRight"];
    const rest: Styles = { [property]: computed[property] };
    for (const side of padding) rest[side] = computed[side] || "0px";
    const size = Math.max(0, effect.away(parseFloat(computed[property]) || 0));
    // Padding is part of the size, so it has to go too for the content to disappear completely.
    const away: Styles = { ...rest, [property]: `${size}px` };
    if (size === 0) {
      for (const side of padding) away[side] = "0px";
      for (const [name, atRest, gone] of surroundings(element, computed, vertical)) [rest[name], away[name]] = [atRest, gone];
    }
    tracks.push({
      kind: property, rest, away, timing: timingOf(effect),
      constant: { [vertical ? "minHeight" : "minWidth"]: "0px", ...(effect.clip && { overflow: cutOff() }) },
      ...((effect.anchor > 0 || !vertical) && { anchor: { axis: vertical ? "y" : "x", property, amount: effect.anchor } }),
    });
  }
  return tracks;
};
