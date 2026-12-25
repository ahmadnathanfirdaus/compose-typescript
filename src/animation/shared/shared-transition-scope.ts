import { flushSync } from "../../runtime/composer.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import { FastOutSlowInEasing } from "../easing.ts";
import { prefersReducedMotion } from "../reduced-motion.ts";
import { tween } from "../specs.ts";
import type { AnimationSpec } from "../types.ts";
import { intersects, type Bounds } from "./geometry.ts";
import { atRest, SharedFlight, snapshotOf, type FlightOptions, type Snapshot } from "./shared-flight.ts";
import { openTopLayer } from "./top-layer.ts";
import { hasViewTransitions, ViewTransitionRun } from "./view-transition.ts";

const defaultSpec = tween(320, { easing: FastOutSlowInEasing });

export type SharedKey = string | number;
type ElementOptions = Partial<FlightOptions>;
interface Member {
  element: HTMLElement;
  read: () => ElementOptions;
}

const screenBounds = (): Bounds => ({ x: 0, y: 0, width: document.documentElement.clientWidth, height: window.innerHeight });
const isOnScreen = ({ bounds }: Snapshot): boolean => bounds.width > 0 && bounds.height > 0 && intersects(bounds, screenBounds());

/**
 * Knows every shared element inside one SharedTransitionLayout. An element that leaves while another one with the same
 * key arrives makes a pair, and the pair is animated.
 */
export class SharedTransitionScope {
  private readonly members = new Map<SharedKey, Member>();
  private readonly departed = new Map<SharedKey, Snapshot>();
  private readonly arrived = new Map<SharedKey, Member>();
  private readonly flights = new Map<SharedKey, SharedFlight>();
  private readonly active = mutableStateOf(false);
  private layer: ReturnType<typeof openTopLayer> | null = null;
  private run: ViewTransitionRun<SharedKey> | null = null;
  private queued = false;

  constructor(private readonly options: State<{ animationSpec?: AnimationSpec }>) {}

  get isTransitionActive(): boolean { return this.active.value; }

  /**
   * Makes a change through the view transitions of the browser where it has them, so the rest of the page fades along
   * with the shared elements. The change runs a moment later. Without it, a change of state animates the shared
   * elements only.
   *
   *   Button({ onClick: () => shared.animate(() => { selected.value = photo.id; }) }, ...);
   */
  readonly animate = (change: () => void): void => {
    const apply = () => {
      change();
      flushSync();
    };
    const spec = this.options.value.animationSpec ?? defaultSpec;
    // One that is halfway cannot be turned around by the browser, so its place is handed to the copies made here.
    if (this.run) {
      const places = this.run.stop();
      this.run = null;
      apply();
      this.active.value = false;
      this.settle(places);
      return;
    }
    if (!hasViewTransitions() || prefersReducedMotion() || this.flights.size) return apply();
    const run = new ViewTransitionRun<SharedKey>(spec);
    this.run = run;
    this.active.value = true;
    const elements = () => [...this.members].filter(([, { element }]) => isOnScreen(snapshotOf(element))).map(([key, { element }]) => [key, element] as const);
    run.start(elements, () => {
      apply();
      this.forget();
    }, () => {
      if (this.run !== run) return;
      this.run = null;
      this.active.value = this.flights.size > 0;
    });
  };

  /** Internal: called when a shared element is on the page and visible. */
  arrive(key: SharedKey, member: Member): void {
    this.members.set(key, member);
    this.arrived.set(key, member);
    this.schedule();
  }

  /** Internal: called while the element is still where it was. */
  depart(key: SharedKey, member: Member): void {
    if (this.members.get(key) === member) this.members.delete(key);
    if (this.arrived.get(key) === member) this.arrived.delete(key);
    this.departed.set(key, snapshotOf(member.element));
    this.schedule();
  }

  /** Internal. */
  dispose(): void {
    this.run?.stop();
    for (const flight of [...this.flights.values()]) flight.end();
  }

  /** After the whole change is on the page and the router has scrolled, but before anything is painted. */
  private schedule(): void {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      this.settle();
    });
  }

  private forget(): void {
    this.departed.clear();
    this.arrived.clear();
  }

  private settle(places?: Map<SharedKey, Pick<Snapshot, "bounds" | "radius">>): void {
    const pairs = [...this.departed].flatMap(([key, from]) => {
      const member = this.arrived.get(key);
      return member ? [{ key, from: { ...from, ...places?.get(key) }, member }] : [];
    });
    // Its target went away, and nothing took its place.
    for (const [key, flight] of [...this.flights]) if (this.departed.get(key)?.element === flight.target && !this.arrived.has(key)) flight.end();
    this.forget();
    if (prefersReducedMotion() || typeof Element.prototype.animate !== "function") return;
    // Everything is measured before the first copy is added.
    const measured = pairs.map((pair) => ({ ...pair, to: atRest(pair.member.element, () => snapshotOf(pair.member.element)) }));
    for (const { key, from, to, member } of measured) this.fly(key, from, to, member.read());
  }

  private fly(key: SharedKey, from: Snapshot, to: Snapshot, options: ElementOptions): void {
    const running = this.flights.get(key);
    const now = running?.now();
    const start: Snapshot = now ? { ...from, bounds: now.bounds, radius: now.radius } : from;
    running?.end();
    if (!isOnScreen(start) || !isOnScreen(to)) return;
    this.layer ??= openTopLayer();
    const flight: SharedFlight = new SharedFlight(this.layer.element, start, to, {
      animationSpec: options.animationSpec ?? this.options.value.animationSpec ?? defaultSpec,
      content: options.content ?? "same", resize: options.resize ?? "scale", zIndex: options.zIndex ?? 0,
    }, now ? 1 - now.opacity : 0, () => {
      if (this.flights.get(key) === flight) this.flights.delete(key);
      if (this.flights.size) return;
      this.layer?.close();
      this.layer = null;
      this.active.value = this.run !== null;
    });
    this.flights.set(key, flight);
    this.active.value = true;
    // The page it belongs to can stay a little longer, and it must not be seen twice.
    if (from.element !== to.element) from.element.style.setProperty("visibility", "hidden");
  }
}
