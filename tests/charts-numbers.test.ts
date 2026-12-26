import { describe, expect, it } from "vitest";
import {
  arcPath, areaPath, bandScale, linearScale, linePath, logScale, pointScale, reducePoints, stackValues, symbolPath, timeScale, type ChartTime,
} from "../src/charts/index.ts";
import { levelOf } from "../src/charts/scale/chart-scale.ts";
import { domainOf, niceStep } from "../src/charts/scale/linear-scale.ts";
import { logDomainOf } from "../src/charts/scale/log-scale.ts";
import { placeTooltip } from "../src/charts/frame/place-tooltip.ts";
import { planLabels, reachOf, roomFor } from "../src/charts/parts/axis-labels.ts";
import { matchLine } from "../src/charts/parts/chart-lines.ts";
import { arcBounds } from "../src/charts/shape/arc-path.ts";
import { axisTexts, valueText } from "../src/charts/text/number-text.ts";
import { textWidth } from "../src/charts/text/text-width.ts";
import { timeTexts } from "../src/charts/text/time-text.ts";

const valuesOf = (min: number, max: number, count?: number) => linearScale({ domain: [min, max] }).ticks(count).map(({ value }) => value);

describe("a linear scale", () => {
  it("has round ticks inside of its domain, without the noise of fractions", () => {
    expect(valuesOf(0, 100)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(valuesOf(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(valuesOf(0, 0.7, 7)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]);
    expect(valuesOf(-3, 7)).toEqual([-2, 0, 2, 4, 6]);
    expect(Object.is(valuesOf(-3, 7)[1], 0)).toBe(true);
  });

  it("copes with very small and very large numbers", () => {
    expect(valuesOf(0, 3e-9, 3)).toEqual([0, 1e-9, 2e-9, 3e-9]);
    expect(valuesOf(0, 4e18, 4)).toEqual([0, 1e18, 2e18, 3e18, 4e18]);
    const huge = linearScale({ domain: [-1.7e308, 1.7e308] });
    expect(huge.positionOf(0)).toBeCloseTo(0.5);
    expect(huge.ticks().length).toBeLessThan(20);
  });

  it("goes from values to places and back", () => {
    const scale = linearScale({ domain: [10, 20] });
    expect([scale.positionOf(10), scale.positionOf(15), scale.positionOf(20), scale.valueAt(0.25)]).toEqual([0, 0.5, 1, 12.5]);
  });

  it("has steps of 1, 2, or 5 times a power of ten", () => {
    for (const span of [0.003, 0.7, 1, 9, 13, 42, 99, 101, 5000, 123456]) {
      for (const count of [1, 3, 5, 10]) {
        const step = niceStep(span, count);
        expect([1, 2, 5]).toContain(Number(step.toExponential()[0]));
        expect(span / step).toBeLessThanOrEqual(count * 1.001);
      }
    }
  });
});

describe("the domain of values", () => {
  it("always has a length", () => {
    expect(domainOf([])).toEqual([0, 1]);
    expect(domainOf([0, 0])).toEqual([0, 1]);
    expect(domainOf([8, 8])).toEqual([4, 12]);
    expect(domainOf([-8])).toEqual([-12, -4]);
    expect(domainOf([NaN, Infinity])).toEqual([0, 1]);
    // The next number after 1e15 is too close to have a tick of its own.
    const [low, high] = domainOf([1e15, 1e15 + 0.125]);
    expect(high - low).toBeGreaterThan(1e14);
  });
  it("is round, has 0 when it is asked to, and keeps the ends that are given", () => {
    expect(domainOf([3, 97], { niceFor: 5 })).toEqual([0, 100]);
    expect(domainOf([31, 38], { niceFor: 5 })).toEqual([30, 38]);
    expect(domainOf([31, 38], { includeZero: true })).toEqual([0, 38]);
    expect(domainOf([-31, -38], { includeZero: true })).toEqual([-38, 0]);
    expect(domainOf([3, 97], { niceFor: 5, max: 90 })).toEqual([0, 90]);
    expect(domainOf([3, 97], { niceFor: 5, min: 7, max: 90 })).toEqual([7, 90]);
  });
});

describe("a logarithmic scale", () => {
  it("has the powers of ten, and 2 and 5 when there are few", () => {
    const wide = logScale({ domain: [1, 1e6] });
    expect(wide.ticks(7).map(({ value }) => value)).toEqual([1, 10, 100, 1000, 10_000, 100_000, 1_000_000]);
    expect(logScale({ domain: [1, 10] }).ticks(5).map(({ value }) => value)).toEqual([1, 2, 5, 10]);
    expect(logScale({ domain: [0.001, 0.1] }).ticks(3).map(({ value }) => value)).toEqual([0.001, 0.01, 0.1]);
    expect(wide.positionOf(1000)).toBeCloseTo(0.5);
  });
  it("has no place for 0", () => {
    expect(logScale({ domain: [1, 10] }).positionOf(0)).toBeNaN();
    expect(() => logScale({ domain: [0, 10] })).toThrow("no place for 0");
    expect(logDomainOf([0, -4])).toEqual([1, 10]);
    expect(logDomainOf([0, 3, 420])).toEqual([1, 1000]);
    expect(logDomainOf([100])).toEqual([100, 1000]);
  });
});

describe("a time scale", () => {
  const ticks = (from: ChartTime, to: ChartTime, count?: number) => timeScale({ domain: [from, to] }).ticks(count).map(({ value }) => value);
  it("begins months, years, weeks, and hours where the calendar does", () => {
    expect(ticks("2026-01-15", "2026-06-02")).toEqual(["2026-02-01", "2026-03-01", "2026-04-01", "2026-05-01", "2026-06-01"]);
    expect(ticks("2019-05-01", "2026-05-01", 8)).toEqual(["2020-01-01", "2021-01-01", "2022-01-01", "2023-01-01", "2024-01-01", "2025-01-01", "2026-01-01"]);
    // Mondays.
    expect(ticks("2026-12-01", "2026-12-31")).toEqual(["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"]);
    expect(ticks("2026-12-26T09:10", "2026-12-26T12:10", 4)).toEqual(["2026-12-26T10:00", "2026-12-26T11:00", "2026-12-26T12:00"]);
  });
  it("puts days at their real distance", () => {
    const scale = timeScale({ domain: ["2026-01-01", "2026-01-11"] });
    expect(scale.positionOf("2026-01-03")).toBeCloseTo(0.2);
    expect(scale.valueAt(0.5)).toBe("2026-01-06");
  });
  it("does not make times of days, and copes with a single day", () => {
    expect(ticks("2026-12-26", "2026-12-27")).toEqual(["2026-12-26", "2026-12-27"]);
    expect(ticks("2026-12-26", "2026-12-26")).toEqual(["2026-12-26"]);
  });
  it("leaves out months until only quarters, half years, and years are left", () => {
    const months = timeScale({ domain: ["2026-01-01", "2027-01-01"] }).ticks(14);
    const left = (level: number) => months.filter((tick) => tick.level >= level).map(({ value }) => value.slice(2, 7));
    expect(months).toHaveLength(13);
    expect(left(1)).toEqual(["26-01", "26-04", "26-07", "26-10", "27-01"]);
    expect(left(2)).toEqual(["26-01", "26-07", "27-01"]);
    expect(left(3)).toEqual(["26-01", "27-01"]);
  });
  it("says only what changes, and the year where one begins", () => {
    expect(timeTexts(["2026-10-01", "2026-11-01", "2026-12-01", "2027-01-01"], "en")).toEqual(["Oct", "Nov", "Dec", "2027"]);
    expect(timeTexts(["2026-01-01", "2026-04-01", "2026-07-01"], "id")).toEqual(["Jan", "Apr", "Jul"]);
    expect(timeTexts(["2026-07-01", "2027-01-01"], "en")).toEqual(["Jul", "2027"]);
    expect(timeTexts(["2026-12-07", "2026-12-14"], "en")).toEqual(["Dec 7", "Dec 14"]);
    expect(timeTexts(["2026-12-26T18:00", "2026-12-27T00:00"], "id")).toEqual(["18.00", "27 Des"]);
  });
});

describe("scales of categories", () => {
  it("gives bands of the same width, with half of the room at both ends", () => {
    const scale = bandScale({ domain: ["a", "b", "c", "d"], paddingInner: 0.5 });
    expect(scale.bandwidth).toBeCloseTo(0.125);
    expect(["a", "b", "c", "d"].map((name) => scale.positionOf(name))).toEqual([0.125, 0.375, 0.625, 0.875]);
    expect(scale.valueAt(0.4)).toBe("b");
    expect(scale.positionOf("x")).toBeNaN();
  });
  it("puts points from one end to the other, and a single one in the middle", () => {
    expect(pointScale({ domain: ["a", "b", "c"] }).ticks().map(({ position }) => position)).toEqual([0, 0.5, 1]);
    expect(pointScale({ domain: ["a"] }).positionOf("a")).toBe(0.5);
    expect(pointScale({ domain: [] }).ticks()).toEqual([]);
  });
  it("tells categories with the same name apart by their number", () => {
    const scale = bandScale({ domain: ["Mon", "Mon"] });
    expect(scale.positionAt(0)).toBeLessThan(scale.positionAt(1));
  });
  it("does not make thousands of labels", () => {
    expect(bandScale({ domain: Array.from({ length: 5000 }, (_, i) => i) }).ticks().length).toBeLessThanOrEqual(64);
  });
});

describe("stacking", () => {
  it("puts what is below 0 under the line, and leaves gaps out", () => {
    expect(stackValues([[3, -2, null], [4, 5, 6], [-1, -3, NaN]])).toEqual([
      [[0, 3], [0, -2], null], [[3, 7], [0, 5], [0, 6]], [[0, -1], [-2, -5], null],
    ]);
  });
  it("takes negative values off the sum for lines", () => {
    expect(stackValues([[5], [-2], [4]], { splitSigns: false })).toEqual([[[0, 5]], [[5, 3]], [[3, 7]]]);
  });
  it("makes every category add up to 1, also with a sum of 0", () => {
    expect(stackValues([[1, 0], [3, 0]], { asPercent: true })).toEqual([[[0, 0.25], [0, 0]], [[0.25, 1], [0, 0]]]);
    expect(stackValues([[1], [-3]], { asPercent: true })).toEqual([[[0, 0.25]], [[0, -0.75]]]);
    expect(stackValues([])).toEqual([]);
  });
});

describe("fewer points", () => {
  const x = Array.from({ length: 10_000 }, (_, i) => i);
  it("keeps every peak, and both ends", () => {
    const y = x.map((i) => Math.sin(i / 300));
    y[1234] = 50;
    y[8765] = -50;
    const kept = reducePoints(x, y, 200);
    expect(kept.length).toBeLessThanOrEqual(800);
    expect(kept).toEqual(expect.arrayContaining([0, 1234, 8765, 9999]));
    expect(kept).toEqual(kept.toSorted((a, b) => a - b));
  });
  it("keeps gaps, and leaves short data alone", () => {
    const y = x.map((i) => (i >= 4000 && i < 6000 ? null : i));
    const kept = reducePoints(x, y, 100);
    expect(kept.some((i) => y[i] === null)).toBe(true);
    expect(kept).toEqual(expect.arrayContaining([3999, 6000]));
    expect(reducePoints([1, 2, 3], [4, null, 6], 100)).toEqual([0, 1, 2]);
    expect(reducePoints([], [], 100)).toEqual([]);
  });
});

describe("paths", () => {
  const points = [{ x: 0, y: 10 }, { x: 10, y: 0 }, { x: 20, y: 10 }];
  it("draws lines, steps, and gaps", () => {
    expect(linePath(points)).toBe("M0,10L10,0L20,10");
    expect(linePath(points.slice(0, 2), "step")).toBe("M0,10L5,10L5,0L10,0");
    expect(linePath(points.slice(0, 2), "step-after")).toBe("M0,10L10,10L10,0L10,0");
    expect(linePath([points[0], null, points[1], points[2]])).toBe("M0,10h0M10,0L20,10");
    expect(linePath([])).toBe("");
  });
  it("has a smooth curve that never leaves the range of the points", () => {
    const y = [0, 100, 100, 3, 0, 0, 80];
    const d = linePath(y.map((value, i) => ({ x: i * (i + 1), y: value })), "monotone");
    const all = [...d.matchAll(/,(-?[\d.]+)/g)].map(([, n]) => Number(n));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThanOrEqual(100);
    // Flat between two equal values, so there is no bump.
    expect(d).toMatch(/C[\d.]+,100 [\d.]+,100 6,100/);
    expect(linePath([{ x: 1, y: 1 }, { x: 1, y: 5 }, { x: 2, y: 3 }], "monotone")).not.toContain("NaN");
  });
  it("goes back along the other edge of an area", () => {
    expect(areaPath(points.map((p) => ({ ...p, y0: 20 })))).toBe("M0,10L10,0L20,10L20,20L10,20L0,20Z");
    expect(areaPath([{ x: 0, y: 1, y0: 5 }, { x: 4, y: 3, y0: 7 }], "step-after")).toBe("M0,1L4,1L4,3L4,3L4,7L4,7L4,5L0,5Z");
  });
  it("draws arcs, rings, and rounded corners", () => {
    expect(arcPath({ startAngle: 0, endAngle: 90, innerRadius: 0, outerRadius: 10 })).toBe("M0,-10A10,10 0 0 1 10,0L0,0Z");
    expect(arcPath({ startAngle: 0, endAngle: 270, innerRadius: 5, outerRadius: 10 })).toBe("M0,-10A10,10 0 1 1 -10,0L-5,0A5,5 0 1 0 0,-5Z");
    // One arc cannot go all the way round.
    expect(arcPath({ startAngle: 0, endAngle: 360, innerRadius: 5, outerRadius: 10 }).match(/A/g)).toHaveLength(4);
    expect(arcPath({ startAngle: 90, endAngle: 90, innerRadius: 0, outerRadius: 10 })).toBe("");
    for (const sweep of [0.5, 5, 90, 200, 350]) {
      const d = arcPath({ startAngle: 10, endAngle: 10 + sweep, innerRadius: 60, outerRadius: 100, cornerRadius: 30, padAngle: 2 });
      expect(d).not.toMatch(/NaN|Infinity/);
      for (const [, px, py] of d.matchAll(/(-?[\d.]+),(-?[\d.]+)(?=[ALZ]|$)/g)) expect(Math.hypot(+px, +py)).toBeLessThan(100.1);
    }
  });
  it("knows how much room half a circle needs", () => {
    expect(arcBounds(-90, 90, 100)).toEqual({ left: -100, top: -100, width: 200, height: 100 });
    expect(arcBounds(0, 360, 100)).toEqual({ left: -100, top: -100, width: 200, height: 200 });
  });
  it("has shapes for points", () => {
    expect(new Set((["circle", "square", "diamond", "triangle"] as const).map((symbol) => symbolPath(symbol, 4))).size).toBe(4);
  });
  it("starts a line with other points from where the old one was", () => {
    expect(matchLine([0, 100, 0, 100, 100, 50], [0, 0, 9, 50, 0, 9, NaN, NaN, NaN, 200, 0, 9])).toEqual([0, 100, 0, 50, 100, 25, NaN, NaN, NaN, 200, 100, 50]);
  });
});

describe("numbers as text", () => {
  it("has as many digits as an axis needs", () => {
    expect(axisTexts([0, 0.5, 1], "en")).toEqual(["0.0", "0.5", "1.0"]);
    expect(axisTexts([0, 0.5, 1], "id")).toEqual(["0,0", "0,5", "1,0"]);
    expect(axisTexts([0, 5000, 10_000, 15_000], "en")).toEqual(["0", "5K", "10K", "15K"]);
    expect(axisTexts([10_000, 12_500, 15_000], "en")).toEqual(["10K", "12.5K", "15K"]);
    expect(axisTexts([0, 1_000_000, 2_000_000], "id")).toEqual(["0", "1 jt", "2 jt"]);
    expect(axisTexts([0, 0.2, 0.4], "en", { style: "percent" })).toEqual(["0%", "20%", "40%"]);
    expect(axisTexts([0, 20, 40], "en", { style: "currency", currency: "USD" })).toEqual(["$0", "$20", "$40"]);
    expect(axisTexts([1, 2], "en", (n, place) => `${n} ${place}`)).toEqual(["1 axis", "2 axis"]);
    expect(axisTexts([], "en")).toEqual([]);
    expect(axisTexts([0], "en")).toEqual(["0"]);
  });
  it("tells close, tiny, and huge numbers apart", () => {
    for (const values of [[1_000_000, 1_000_001, 1_000_002], [1e-9, 2e-9, 3e-9], [1e18, 2e18], [-20_000, 0, 20_000]]) expect(new Set(axisTexts(values, "en")).size).toBe(values.length);
  });
  it("writes a single value whole", () => {
    expect([valueText(1234.5, "en"), valueText(1234.5, "id"), valueText(0.00001234, "en"), valueText(0, "en")]).toEqual(["1,234.5", "1.234,5", "0.0000123", "0"]);
    expect(valueText(2.5e-9, "en")).toBe("2.5E-9");
  });
});

describe("labels that never touch", () => {
  const tick = (position: number, n: number, label = "2026") => ({ value: label, label, position, level: levelOf(n) });
  it("leaves out every other one first, and keeps one always", () => {
    const ticks = [0, 1, 2, 3, 4].map((rank) => tick(rank / 4, rank));
    const room = roomFor(ticks, ticks.map(() => 2), 1);
    expect(room).toEqual([0, 12, 6, 12, 3]);
    // No 0 among them: the roundest number stays.
    expect(roomFor([tick(0, 5), tick(0.5, 6), tick(1, 7)], [2, 2, 2], 1)).toEqual([6, 0, 6]);
  });
  it("turns names of bars before it leaves any out", () => {
    const ticks = Array.from({ length: 12 }, (_, i) => tick((i + 0.5) / 12, i, "September"));
    const { flat, from } = planLabels(ticks, true);
    expect(flat).toBeGreaterThan(Math.max(...from.map(Number)));
    expect(planLabels(ticks, false).flat).toBe(null);
  });
  it("gives turned names the room that they need, but not more than the shapes can spare", () => {
    expect(reachOf([tick(0, 0, "May")])).toBeLessThan(3);
    expect(reachOf([tick(0, 0, "May"), tick(1, 1, "September")])).toBeGreaterThan(4);
    expect(reachOf([tick(0, 0, "Yogyakarta and surroundings")])).toBe(reachOf([tick(0, 0, "Yogyakarta and everything around it")]));
  });
  it("guesses widths of all kinds of letters", () => {
    expect(textWidth("東京都")).toBeGreaterThan(3);
    expect(textWidth("ill")).toBeLessThan(textWidth("WWW"));
    expect(textWidth("e\u0301")).toBe(textWidth("e"));
  });
});

describe("the place of a tooltip", () => {
  const chart = { width: 300, height: 200 };
  const tooltip = { width: 100, height: 60 };
  it("is beside a point, on the side with room", () => {
    expect(placeTooltip({ anchor: { x: 50, y: 100 }, tooltip, chart })).toEqual({ x: 62, y: 70 });
    expect(placeTooltip({ anchor: { x: 280, y: 100 }, tooltip, chart })).toEqual({ x: 168, y: 70 });
    expect(placeTooltip({ anchor: { x: 150, y: 100 }, tooltip, chart, isMirrored: true })).toEqual({ x: 38, y: 70 });
  });
  it("is never outside", () => {
    for (const x of [0, 40, 150, 260, 300]) {
      for (const y of [0, 100, 200]) {
        for (const width of [100, 200, 290]) {
          const at = placeTooltip({ anchor: { x, y }, tooltip: { width, height: 60 }, chart });
          expect(at.x >= 0 && at.x + width <= 300 && at.y >= 0 && at.y + 60 <= 200, `${x} ${y} ${width}`).toBe(true);
        }
      }
    }
  });
});
