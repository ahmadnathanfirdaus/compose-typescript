import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Animatable, CubicBezierEasing, FastOutSlowInEasing, LinearEasing, OffsetConverter, RepeatMode, Spring, colorConverter, createManualFrameClock,
  exponentialDecay, infiniteRepeatable, keyframes, repeatable, setFrameClock, snap, spring, tween, type AnimationSpec, type ManualFrameClock,
} from "../src/framework.ts";
import { cssTimingOf } from "../src/animation/css-timing.ts";

let clock: ManualFrameClock;
beforeEach(() => setFrameClock((clock = createManualFrameClock())));
afterEach(() => {
  setFrameClock(null);
  vi.unstubAllGlobals();
});
const at = (spec: AnimationSpec, time: number, from = 0, to = 1, velocity = 0) => spec.valueAt(time, from, to, velocity).value;
const reduceMotion = () => vi.stubGlobal("matchMedia", () => ({ matches: true }));

describe("spring", () => {
  // Integrates the same spring step by step, as an independent check of the closed formulas.
  const integrate = (stiffness: number, ratio: number, x: number, v: number, seconds: number) => {
    const steps = 200_000;
    const dt = seconds / steps;
    const damping = 2 * ratio * Math.sqrt(stiffness);
    for (let i = 0; i < steps; i++) {
      v += (-stiffness * x - damping * v) * dt;
      x += v * dt;
    }
    return { x, v };
  };
  it.each([0.2, 0.75, 1, 1.8])("matches the physics with damping ratio %s", (dampingRatio) => {
    const { value, velocity } = spring({ dampingRatio, stiffness: 200 }).valueAt(120, 0, 100, 300);
    const expected = integrate(200, dampingRatio, -100, 300, 0.12);
    expect(value).toBeCloseTo(100 + expected.x, 1);
    expect(Math.abs(velocity - expected.v)).toBeLessThan(1);
  });
  it.each([0.2, 0.5, 1, 1.5])("has arrived after its duration with damping ratio %s", (dampingRatio) => {
    for (const [from, velocity] of [[0, 0], [0, 4000], [0, -4000], [300, 50]]) {
      const spec = spring({ dampingRatio, visibilityThreshold: 0.5 });
      const duration = spec.durationOf(from, 100, velocity);
      expect(duration).toBeGreaterThan(0);
      for (const later of [2, 30, 200]) expect(Math.abs(at(spec, duration + later, from, 100, velocity) - 100)).toBeLessThan(0.51);
    }
  });
  it("only overshoots when it bounces", () => {
    const highest = (dampingRatio: number) => Math.max(...Array.from({ length: 100 }, (_, i) => at(spring({ dampingRatio }), i * 5)));
    expect(highest(Spring.DampingRatioNoBouncy)).toBeLessThanOrEqual(1);
    expect(highest(Spring.DampingRatioMediumBouncy)).toBeGreaterThan(1.1);
  });
  it("needs no time at rest, never ends without damping, and rejects impossible settings", () => {
    expect(spring().durationOf(5, 5, 0)).toBe(0);
    expect(spring({ dampingRatio: 0 }).durationOf(0, 1, 0)).toBe(Infinity);
    expect(() => spring({ stiffness: 0 })).toThrow(/stiffness/);
  });
});

describe("duration-based specs", () => {
  it("easing curves match cubic-bezier() in CSS", () => {
    expect(FastOutSlowInEasing(0.5)).toBeCloseTo(0.7756, 3);
    expect([FastOutSlowInEasing(0), FastOutSlowInEasing(1)]).toEqual([0, 1]);
    expect(CubicBezierEasing(0.25, 0.1, 0.25, 1)(0.5)).toBeCloseTo(0.8024, 3);
    expect(() => CubicBezierEasing(2, 0, 0, 1)).toThrow(/not valid/);
  });
  it("tween waits, moves, and stays", () => {
    const spec = tween(100, { delayMillis: 50, easing: LinearEasing });
    expect([0, 50, 100, 150, 500].map((t) => at(spec, t, 10, 20))).toEqual([10, 10, 15, 20, 20]);
    expect(spec.durationOf(0, 1, 0)).toBe(150);
    expect(spec.valueAt(100, 10, 20, 0).velocity).toBeCloseTo(100);
    expect(at(tween(0), 0)).toBe(1);
  });
  it("snap jumps after its delay", () => expect([0, 99, 100].map((t) => at(snap(100), t))).toEqual([0, 0, 1]));
  it("keyframes pass through fixed values and fractions", () => {
    const spec = keyframes({ durationMillis: 100, frames: [{ at: 50, value: 30 }, { at: 80, fraction: 0.5, easing: (f) => f * f }] });
    expect([0, 25, 50, 80, 90, 100].map((t) => at(spec, t, 0, 10))).toEqual([0, 15, 30, 5, 6.25, 10]);
    expect(() => keyframes({ durationMillis: 10, frames: [{ at: 20, value: 1 }] })).toThrow(/outside the duration/);
    expect(() => keyframes({ frames: [{ at: 20 }] })).toThrow(/needs either value or fraction/);
  });
  it("repeats from the start or back and forth", () => {
    const once = tween(100, { easing: LinearEasing });
    expect([50, 100, 150, 300].map((t) => at(repeatable(3, once), t))).toEqual([0.5, 0, 0.5, 1]);
    const back = repeatable(3, once, { repeatMode: RepeatMode.Reverse });
    expect([50, 100, 125, 200, 300].map((t) => at(back, t))).toEqual([0.5, 1, 0.75, 0, 1]);
    expect(back.valueAt(150, 0, 1, 0).velocity).toBeCloseTo(-10);
    expect(at(infiniteRepeatable(once, { initialStartOffset: 30 }), 1000)).toBeCloseTo(0.3);
    expect(at(infiniteRepeatable(once, { initialStartOffset: -30 }), 20)).toBe(0);
    expect(infiniteRepeatable(once).durationOf(0, 1, 0)).toBe(Infinity);
  });
  it("becomes CSS timing", () => {
    expect(cssTimingOf(tween(100, { delayMillis: 20 }))).toEqual({ duration: 100, delay: 20, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    const { easing, duration } = cssTimingOf(spring({ dampingRatio: 0.5 }));
    expect(easing).toMatch(/^linear\(0, .*, 1\)$/);
    expect(easing).toMatch(/1\.1\d*/);
    expect(duration).toBeLessThan(1000);
    expect(() => cssTimingOf(infiniteRepeatable(tween()))).toThrow(/infinite/);
    expect(() => cssTimingOf(keyframes({ frames: [{ at: 1, value: 3 }] }))).toThrow(/fraction/);
  });
});

describe("Animatable", () => {
  const linear = tween(160, { easing: LinearEasing });

  it("moves to its target and reports how it ended", async () => {
    const a = new Animatable(0);
    const done = a.animateTo(100, { animationSpec: linear });
    expect([a.value, a.targetValue, a.isRunning]).toEqual([0, 100, true]);
    clock.advanceBy(80);
    expect(a.value).toBeCloseTo(50);
    expect(a.velocity).toBeCloseTo(625);
    clock.advanceBy(80);
    expect(await done).toMatchObject({ endReason: "Finished", value: 100 });
    expect([a.value, a.velocity, a.isRunning, clock.isActive]).toEqual([100, 0, false, false]);
  });

  it("keeps its value and speed when a new target interrupts it", async () => {
    const a = new Animatable(0);
    const first = a.animateTo(100, { animationSpec: linear });
    clock.advanceBy(80);
    const second = a.animateTo(0, { animationSpec: spring({ stiffness: 200 }) });
    expect(a.velocity).toBeCloseTo(625);
    expect((await first).endReason).toBe("Interrupted");
    clock.advanceBy(16);
    expect(a.value).toBeGreaterThan(50); // still carried forward by its speed
    clock.advanceBy(2000);
    expect(await second).toMatchObject({ endReason: "Finished", value: 0 });
  });

  it("stops on an AbortSignal, stop(), and snapTo()", async () => {
    const a = new Animatable(0);
    const controller = new AbortController();
    const aborted = a.animateTo(100, { animationSpec: linear, signal: controller.signal });
    clock.advanceBy(80);
    controller.abort();
    expect((await aborted).endReason).toBe("Cancelled");
    clock.advanceBy(80);
    expect([a.value, a.isRunning]).toEqual([50, false]);
    expect((await a.animateTo(1, { signal: controller.signal })).endReason).toBe("Cancelled");
    const stopped = a.animateTo(100, { animationSpec: linear });
    a.stop();
    expect((await stopped).endReason).toBe("Interrupted");
    void a.animateTo(100, { animationSpec: linear });
    a.snapTo(7);
    expect([a.value, a.targetValue, a.isRunning, clock.isActive]).toEqual([7, 7, false, false]);
  });

  it("ends at a bound with the speed it arrived with", async () => {
    const a = new Animatable(0);
    a.updateBounds(-10, 30);
    const done = a.animateDecay(1000);
    clock.advanceBy(3000);
    const result = await done;
    expect(result).toMatchObject({ endReason: "BoundReached", value: 30 });
    expect(result.velocity).toBeGreaterThan(500);
    a.updateBounds(undefined, 20);
    expect(a.value).toBe(20);
    expect(() => a.updateBounds(5, 1)).toThrow(/lower bound/);
  });

  it("decays to where its speed leads", async () => {
    const a = new Animatable(10);
    const done = a.animateDecay(420, { animationSpec: exponentialDecay() });
    expect(a.targetValue).toBeCloseTo(110, 0);
    clock.advanceBy(5000);
    expect((await done).endReason).toBe("Finished");
    expect(a.value).toBeCloseTo(110, 0);
  });

  it("animates small vectors and refuses fixed keyframes for them", async () => {
    const a = new Animatable({ x: 0, y: 100 }, OffsetConverter);
    void a.animateTo({ x: 10, y: 0 }, { animationSpec: linear });
    clock.advanceBy(80);
    expect(a.value).toEqual({ x: 5, y: 50 });
    expect(() => a.animateTo({ x: 0, y: 0 }, { animationSpec: keyframes({ frames: [{ at: 1, value: 1 }] }) })).toThrow(/single number/);
    expect(() => new Animatable({ x: 1 })).toThrow(/converter/);
  });

  it("mixes any CSS color, also when interrupted, and ends on the exact color", () => {
    const a = new Animatable("var(--a)");
    void a.animateTo("light-dark(red, blue)", { animationSpec: linear });
    clock.advanceBy(40);
    expect(a.value).toBe("color-mix(in oklab, light-dark(red, blue) 25%, var(--a))");
    void a.animateTo("green", { animationSpec: linear });
    clock.advanceBy(80);
    // Halfway: 37.5% a, 12.5% of the interrupted color, 50% green.
    expect(a.value).toBe("color-mix(in oklab, green 50%, color-mix(in oklab, light-dark(red, blue) 25%, var(--a)))");
    clock.advanceBy(80);
    expect(a.value).toBe("green");
    void a.animateTo("var(--a)", { animationSpec: linear });
    clock.advanceBy(80);
    expect(a.value).toBe("color-mix(in oklab, var(--a) 50%, green)");
  });
  it("does not mix outside 0..100% when a spring bounces", () => {
    const c = colorConverter();
    c.convertToVector("red");
    c.convertToVector("blue");
    expect(c.convertFromVector([-0.2, 1.2])).toBe("blue");
  });

  it("jumps with reduced motion, but keeps the pace of a sequence", async () => {
    reduceMotion();
    const a = new Animatable(0);
    let ended = false;
    void a.animateTo(100, { animationSpec: linear }).then(() => { ended = true; });
    clock.advanceBy(16);
    await Promise.resolve();
    expect([a.value, ended]).toEqual([100, false]);
    clock.advanceBy(160);
    await Promise.resolve();
    expect([a.value, ended, a.isRunning]).toEqual([100, true, false]);
    void a.animateTo(0, { animationSpec: infiniteRepeatable(linear) });
    clock.advanceBy(100);
    expect(a.value).toBe(100);
    a.stop();
  });
});

describe("frame clock", () => {
  it("shares one request between all animations and asks for none when idle", () => {
    const requestFrame = vi.fn(clock.requestFrame);
    setFrameClock({ requestFrame });
    const [a, b] = [new Animatable(0), new Animatable(0)];
    void a.animateTo(1);
    void b.animateTo(1);
    expect(requestFrame).toHaveBeenCalledTimes(1);
    clock.advanceBy(3000);
    expect(clock.isActive).toBe(false);
  });

  it("finishes in a hidden tab, where the browser gives no frames", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal("requestAnimationFrame", () => 1);
      vi.stubGlobal("cancelAnimationFrame", () => {});
      setFrameClock(null);
      const a = new Animatable(0);
      const done = a.animateTo(1, { animationSpec: tween(300) });
      await vi.advanceTimersByTimeAsync(1000);
      expect((await done).endReason).toBe("Finished");
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
