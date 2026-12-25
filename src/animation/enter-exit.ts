import type { AnimationSpec } from "./types.ts";

interface Point { x: number; y: number }
interface Dimensions { width: number; height: number }
interface WithSpec {
  /** The animationSpec of AnimatedVisibility by default. In keyframes(), use fractions. */
  animationSpec?: AnimationSpec;
}

export interface SizeEffect extends WithSpec {
  /** Size in px while hidden, given the full size. */
  away: (full: number) => number;
  /** Which part of the content stays in view while it is cut off: 0 the start, 1 the end. */
  anchor: number;
  clip: boolean;
}
/** What differs from the resting state while the content is hidden. */
export interface Effects {
  fade?: WithSpec & { alpha: number };
  slide?: WithSpec & { offset: (size: Dimensions) => Point };
  scale?: WithSpec & { scale: number; origin: string };
  height?: SizeEffect;
  width?: SizeEffect;
}

/** How content comes in. Combine with plus(): fadeIn().plus(slideInVertically()). */
export class EnterTransition {
  static readonly None = new EnterTransition({});
  constructor(readonly effects: Effects) {}

  /** When both have the same kind of effect, the first one counts. */
  plus(other: EnterTransition): EnterTransition {
    return new EnterTransition({ ...other.effects, ...this.effects });
  }
  /** For AnimatedContent: how the new content comes in while the old content leaves. */
  togetherWith(exit: ExitTransition, sizeTransform?: SizeTransform | null): ContentTransform {
    return { enter: this, exit, sizeTransform };
  }
}

/** How content leaves. Combine with plus(): fadeOut().plus(shrinkVertically()). */
export class ExitTransition {
  static readonly None = new ExitTransition({});
  /** Keeps TypeScript from accepting an EnterTransition here. */
  readonly leaves = true;
  constructor(readonly effects: Effects) {}

  /** When both have the same kind of effect, the first one counts. */
  plus(other: ExitTransition): ExitTransition {
    return new ExitTransition({ ...other.effects, ...this.effects });
  }
}

/** How the container moves from the size of the old content to the size of the new content. */
export interface SizeTransform {
  animationSpec?: AnimationSpec;
  /** Cut off what does not fit while the size changes. On by default. */
  clip?: boolean;
}
export interface ContentTransform {
  enter: EnterTransition;
  exit: ExitTransition;
  /** null changes the size at once. */
  sizeTransform?: SizeTransform | null;
}

export const fadeIn = ({ initialAlpha = 0, animationSpec }: WithSpec & { initialAlpha?: number } = {}): EnterTransition =>
  new EnterTransition({ fade: { alpha: initialAlpha, animationSpec } });
export const fadeOut = ({ targetAlpha = 0, animationSpec }: WithSpec & { targetAlpha?: number } = {}): ExitTransition =>
  new ExitTransition({ fade: { alpha: targetAlpha, animationSpec } });

/** Offsets are in px and get the full size of the content. */
export const slideIn = (initialOffset: (size: Dimensions) => Point, { animationSpec }: WithSpec = {}): EnterTransition =>
  new EnterTransition({ slide: { offset: initialOffset, animationSpec } });
export const slideOut = (targetOffset: (size: Dimensions) => Point, { animationSpec }: WithSpec = {}): ExitTransition =>
  new ExitTransition({ slide: { offset: targetOffset, animationSpec } });

const fromHalf = (full: number): number => -full / 2;
export const slideInHorizontally = (initialOffsetX: (fullWidth: number) => number = fromHalf, p: WithSpec = {}): EnterTransition =>
  slideIn(({ width }) => ({ x: initialOffsetX(width), y: 0 }), p);
export const slideInVertically = (initialOffsetY: (fullHeight: number) => number = fromHalf, p: WithSpec = {}): EnterTransition =>
  slideIn(({ height }) => ({ x: 0, y: initialOffsetY(height) }), p);
export const slideOutHorizontally = (targetOffsetX: (fullWidth: number) => number = fromHalf, p: WithSpec = {}): ExitTransition =>
  slideOut(({ width }) => ({ x: targetOffsetX(width), y: 0 }), p);
export const slideOutVertically = (targetOffsetY: (fullHeight: number) => number = fromHalf, p: WithSpec = {}): ExitTransition =>
  slideOut(({ height }) => ({ x: 0, y: targetOffsetY(height) }), p);

/** Any CSS transform-origin. */
interface WithOrigin extends WithSpec { transformOrigin?: string }
export const scaleIn = ({ initialScale = 0, transformOrigin = "center", animationSpec }: WithOrigin & { initialScale?: number } = {}): EnterTransition =>
  new EnterTransition({ scale: { scale: initialScale, origin: transformOrigin, animationSpec } });
export const scaleOut = ({ targetScale = 0, transformOrigin = "center", animationSpec }: WithOrigin & { targetScale?: number } = {}): ExitTransition =>
  new ExitTransition({ scale: { scale: targetScale, origin: transformOrigin, animationSpec } });

const ANCHOR = { Top: 0, Start: 0, Center: 0.5, Bottom: 1, End: 1 } as const;
type VerticalEdge = "Top" | "Center" | "Bottom";
type HorizontalEdge = "Start" | "Center" | "End";
interface WithClip extends WithSpec { clip?: boolean }
const sizeEffect = (away: ((full: number) => number) | undefined, edge: keyof typeof ANCHOR, { clip = true, animationSpec }: WithClip): SizeEffect =>
  ({ away: away ?? (() => 0), anchor: ANCHOR[edge], clip, animationSpec });

/** Grows from `initialHeight`, pushing what is below it. `expandFrom` is the edge of the content that shows first. */
export const expandVertically = (p: WithClip & { expandFrom?: VerticalEdge; initialHeight?: (fullHeight: number) => number } = {}): EnterTransition =>
  new EnterTransition({ height: sizeEffect(p.initialHeight, p.expandFrom ?? "Bottom", p) });
export const expandHorizontally = (p: WithClip & { expandFrom?: HorizontalEdge; initialWidth?: (fullWidth: number) => number } = {}): EnterTransition =>
  new EnterTransition({ width: sizeEffect(p.initialWidth, p.expandFrom ?? "End", p) });
/** Shrinks to `targetHeight`. `shrinkTowards` is the edge of the content that shows last. */
export const shrinkVertically = (p: WithClip & { shrinkTowards?: VerticalEdge; targetHeight?: (fullHeight: number) => number } = {}): ExitTransition =>
  new ExitTransition({ height: sizeEffect(p.targetHeight, p.shrinkTowards ?? "Bottom", p) });
export const shrinkHorizontally = (p: WithClip & { shrinkTowards?: HorizontalEdge; targetWidth?: (fullWidth: number) => number } = {}): ExitTransition =>
  new ExitTransition({ width: sizeEffect(p.targetWidth, p.shrinkTowards ?? "End", p) });
