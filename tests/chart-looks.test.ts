import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { ChartState, type BasicBarChartProps } from "../src/charts/index.ts";
import { Element, flushSync, Modifier, renderComposable, renderToString, type Composition, type ModifierChain } from "../src/framework.ts";
import * as material from "../src/material/charts/index.ts";
import { MaterialTheme, materialTheme, Colors as MaterialColors } from "../src/material/index.ts";
import * as ui from "../src/ui/charts/index.ts";
import { ComposeUiTheme, composeUiTheme, Colors as UiColors } from "../src/ui/index.ts";
import { colorOf, contrast, luminance, variablesOf, written } from "./css-colors.ts";

/**
 * Both design systems have the same charts with the same options, so one table has to do for both: every kind is drawn with the same data and the same
 * options, and only the import differs.
 */
type Charts = typeof ui;
type Look = Record<string, unknown>;
interface System {
  charts: Charts;
  around: (components: Look, content: () => void) => void;
  forApp: (components: Look) => object;
}
const SYSTEMS: Record<string, System> = {
  "Compose UI": { charts: ui, around: (components, content) => ComposeUiTheme({ components }, content), forApp: (components) => composeUiTheme({ components }) },
  // The compiler checks here that the options are the same: what fits one also fits the other.
  "Compose Material": { charts: material satisfies Charts, around: (components, content) => MaterialTheme({ components }, content), forApp: (components) => materialTheme({ components }) },
};

interface Row { month: string; sold: number | null; back: number }
const ROWS: Row[] = [{ month: "January", sold: 1200, back: 400 }, { month: "February", sold: 3000, back: 700 }, { month: "March", sold: null, back: 900 }];
const SERIES = [{ name: "Sold", value: (r: Row) => r.sold }, { name: "Returned", value: (r: Row) => r.back }];
const AXES = { title: "Sales", description: "In pieces", data: ROWS, x: (r: Row) => r.month, series: SERIES, xAxis: { title: "Month" }, table: "visible", references: [{ y: 2000, label: "Goal" }] } as const;
const DATA_COLORS = ["container", "content", "label", "tooltip", "tooltipContent", "legend", "legendContent"];
const AXES_COLORS = [...DATA_COLORS, "grid", "axis", "cursor", "reference"];
const DATA_PARTS = ["title", "description", "plot", "legend", "legendItem", "tooltip", "table", "cell"];
const AXES_PARTS = [...DATA_PARTS, "axis", "axisTitle", "grid", "cursor", "reference", "referenceLabel"];

interface Kind {
  /** Its name in `components` of a theme. */
  name: keyof Charts & string;
  draw: (charts: Charts, more?: Look) => void;
  /** The same without anything to show. */
  drawEmpty?: (charts: Charts, more?: Look) => void;
  colors: string[];
  parts: string[];
}
const KINDS: Record<string, Kind> = {
  BarChart: {
    name: "BarChart", colors: AXES_COLORS, parts: [...AXES_PARTS, "bar", "valueLabel"],
    draw: ({ BarChart }, p) => BarChart<Row>({ ...AXES, valueLabels: true, grid: "y", ...p }), drawEmpty: ({ BarChart }, p) => BarChart<Row>({ ...AXES, data: [], ...p }),
  },
  LineChart: {
    name: "LineChart", colors: AXES_COLORS, parts: [...AXES_PARTS, "line", "point"],
    draw: ({ LineChart }, p) => LineChart<Row>({ ...AXES, points: "all", grid: "y", ...p }), drawEmpty: ({ LineChart }, p) => LineChart<Row>({ ...AXES, data: [], ...p }),
  },
  AreaChart: {
    name: "AreaChart", colors: AXES_COLORS, parts: [...AXES_PARTS, "line", "area", "point"],
    draw: ({ AreaChart }, p) => AreaChart<Row>({ ...AXES, stacked: true, points: "all", grid: "y", ...p }), drawEmpty: ({ AreaChart }, p) => AreaChart<Row>({ ...AXES, data: [], ...p }),
  },
  ComboChart: {
    name: "ComboChart", colors: AXES_COLORS, parts: [...AXES_PARTS, "bar", "valueLabel", "line", "area", "point"],
    draw: ({ ComboChart }, p) => ComboChart<Row>({ ...AXES, series: [{ ...SERIES[0], kind: "bar" }, { ...SERIES[1], kind: "area" }], valueLabels: true, points: "all", grid: "y", ...p }),
    drawEmpty: ({ ComboChart }, p) => ComboChart<Row>({ ...AXES, data: [], ...p }),
  },
  ScatterChart: {
    name: "ScatterChart", colors: AXES_COLORS, parts: [...AXES_PARTS, "point"],
    draw: ({ ScatterChart }, p) => ScatterChart<Row>({ ...AXES, series: [{ name: "One", data: ROWS }, { name: "Two", data: ROWS }], x: (r) => r.back, y: (r) => r.sold, yAxis: { min: 0 }, hasCursor: true, grid: "y", ...p }),
    drawEmpty: ({ ScatterChart }, p) => ScatterChart<Row>({ ...AXES, series: [{ name: "One", data: [] }, { name: "Two", data: [] }], y: (r) => r.sold, ...p }),
  },
  PieChart: {
    name: "PieChart", colors: DATA_COLORS, parts: [...DATA_PARTS, "slice", "valueLabel", "center"],
    draw: ({ PieChart }, p) => PieChart<Row>({ title: "Sales", description: "In pieces", data: ROWS, label: (r) => r.month, value: (r) => r.back, innerRadius: 0.6, center: () => Element("b", { text: "2000" }), valueLabels: true, table: "visible", ...p }),
    drawEmpty: ({ PieChart }, p) => PieChart<Row>({ title: "Sales", data: [], label: (r) => r.month, value: (r) => r.back, ...p }),
  },
  RadarChart: {
    name: "RadarChart", colors: [...DATA_COLORS, "grid"], parts: [...DATA_PARTS, "axis", "grid", "line", "area", "point"],
    draw: ({ RadarChart }, p) => RadarChart<Row>({ title: "Sales", description: "In pieces", data: ROWS, label: (r) => r.month, series: SERIES, points: "all", table: "visible", ...p }),
    drawEmpty: ({ RadarChart }, p) => RadarChart<Row>({ title: "Sales", data: [], label: (r) => r.month, series: SERIES, ...p }),
  },
  Gauge: { name: "Gauge", colors: ["container", "content", "label", "indicator", "track"], parts: ["title", "description", "indicator", "track", "center"], draw: ({ Gauge }, p) => Gauge({ title: "Disk", description: "Of 100 GB", value: 72, ...p }) },
  Sparkline: {
    name: "Sparkline", colors: ["container", "indicator"], parts: ["line", "area", "point"],
    draw: ({ Sparkline }, p) => Sparkline({ contentDescription: "Week", data: [1, 4, null, 2], kind: "area", lastPointRadius: 3, ...p }), drawEmpty: ({ Sparkline }, p) => Sparkline({ contentDescription: "Week", data: [], ...p }),
  },
};
const lookName = ({ name }: Kind) => name[0].toLowerCase() + name.slice(1);

let app: Composition | undefined;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
});
const show = (content: () => void, box: HTMLElement = document.createElement("div")): HTMLElement => {
  app?.dispose();
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  flushSync();
  return box;
};
const cssOf = (content: () => void, theme?: object) => renderToString(content, theme as never).css;
/** Without the rules of the page, the theme, and those for old browsers and contrast themes. */
const rulesOf = (content: () => void, theme?: object) => cssOf(content, theme).split(/(?=@layer k\.)/).filter((rule) => rule.includes("{") && !/^@layer k\.reset/.test(rule));
/** A chart with everything that only shows for a moment. */
const withTooltip = (kind: Kind, charts: Charts, more: Look = {}) => () => {
  const state = new ChartState();
  state.highlight({ series: { ScatterChart: "One", PieChart: "January" }[kind.name as string] ?? "Sold", index: 0 });
  kind.draw(charts, { state, ...more });
};
const colorAt = (i: number) => `rgb(${i + 1} 2 3)`;
const looksFor = (kind: Kind): Look => ({ shape: 3, contentPadding: 5, ...(kind.name !== "Sparkline" && { textStyle: { fontFamily: "Own" } }), colors: Object.fromEntries(kind.colors.map((name, i) => [name, colorAt(i)])) });
const missing = (kind: Kind, rules: string[]): string[] => {
  const css = rules.join("");
  return [
    ...kind.colors.filter((_, i) => !css.includes(colorAt(i))), ...(css.includes("border-radius:3px") ? [] : ["shape"]), ...(css.includes("padding-top:5px") ? [] : ["contentPadding"]),
    ...(kind.name === "Sparkline" || css.includes("font-family:Own") ? [] : ["textStyle"]),
  ];
};

describe("both design systems", () => {
  it("have the same names", () => expect(Object.keys(material).sort()).toEqual(Object.keys(ui).sort()));

  it("have the same options, colors, and parts, so changing the import changes the look", () => {
    // tsc checks these. A chart that only one of them has would not get this far.
    expectTypeOf<keyof material.BarChartProps<Row>>().toEqualTypeOf<keyof ui.BarChartProps<Row>>();
    expectTypeOf<keyof material.LineChartProps<Row>>().toEqualTypeOf<keyof ui.LineChartProps<Row>>();
    expectTypeOf<keyof material.AreaChartProps<Row>>().toEqualTypeOf<keyof ui.AreaChartProps<Row>>();
    expectTypeOf<keyof material.ComboChartProps<Row>>().toEqualTypeOf<keyof ui.ComboChartProps<Row>>();
    expectTypeOf<keyof material.ScatterChartProps<Row>>().toEqualTypeOf<keyof ui.ScatterChartProps<Row>>();
    expectTypeOf<keyof material.PieChartProps<Row>>().toEqualTypeOf<keyof ui.PieChartProps<Row>>();
    expectTypeOf<keyof material.RadarChartProps<Row>>().toEqualTypeOf<keyof ui.RadarChartProps<Row>>();
    expectTypeOf<keyof material.GaugeProps>().toEqualTypeOf<keyof ui.GaugeProps>();
    expectTypeOf<keyof material.SparklineProps>().toEqualTypeOf<keyof ui.SparklineProps>();
    expectTypeOf<[material.ChartColors, material.AxesParts, material.GaugeColors, material.GaugeParts]>().toEqualTypeOf<[ui.ChartColors, ui.AxesParts, ui.GaugeColors, ui.GaugeParts]>();
    expectTypeOf<[material.PieChartParts, material.RadarChartParts, material.ComboChartParts, material.SparklineParts]>().toEqualTypeOf<[ui.PieChartParts, ui.RadarChartParts, ui.ComboChartParts, ui.SparklineParts]>();
    // What a Basic chart takes for its data is taken here too.
    expectTypeOf<Pick<BasicBarChartProps<Row>, "data" | "x" | "series" | "stacked" | "orientation" | "xAxis" | "yAxis" | "references" | "state" | "onItemClick">>().toEqualTypeOf<Pick<ui.BarChartProps<Row>, "data" | "x" | "series" | "stacked" | "orientation" | "xAxis" | "yAxis" | "references" | "state" | "onItemClick">>();
  });

  it("say the same to people who cannot see them", () => {
    const words = (charts: Charts, kind: Kind) => [...show(() => kind.draw(charts)).querySelectorAll("*")].filter((el) => !el.closest("svg")).map((el) => [el.tagName, ...[...el.attributes].filter(({ name }) => /^(role|tabindex|aria-(?!hidden).*)$/.test(name)).map(({ value }) => value)].join(" ")).join("\n");
    for (const kind of Object.values(KINDS)) expect(words(material, kind), kind.name).toBe(words(ui, kind));
  });
});

const CASES = Object.entries(SYSTEMS).flatMap(([system, given]) => Object.values(KINDS).map((kind) => ({ title: `${kind.name} of ${system}`, kind, ...given })));
describe.each(CASES)("$title", ({ kind, charts, around, forApp }) => {
  it("takes its look from its options, a theme around it, and the theme of the app, also from what a theme says about all charts", () => {
    const own = looksFor(kind);
    expect(missing(kind, rulesOf(withTooltip(kind, charts, own)))).toEqual([]);
    for (const name of [lookName(kind), "chart"]) {
      expect(missing(kind, rulesOf(() => around({ [name]: own }, withTooltip(kind, charts)))), name).toEqual([]);
      expect(missing(kind, rulesOf(withTooltip(kind, charts), forApp({ [name]: own }))), name).toEqual([]);
    }
  });

  it("listens to its own options first, then to what is said about its kind, then to what is said about all charts", () => {
    const containerIn = (own: Look, components: Look) => rulesOf(() => around(components, () => kind.draw(charts, own))).join("").match(/rgb\(\d+ 9 9\)/g);
    const say = (n: number) => ({ colors: { container: `rgb(${n} 9 9)` } });
    expect(new Set(containerIn({}, { chart: say(3) }))).toEqual(new Set(["rgb(3 9 9)"]));
    expect(new Set(containerIn({}, { chart: say(3), [lookName(kind)]: say(2) }))).toEqual(new Set(["rgb(2 9 9)"]));
    expect(new Set(containerIn(say(1), { chart: say(3), [lookName(kind)]: say(2) }))).toEqual(new Set(["rgb(1 9 9)"]));
  });

  it("lets people reach its parts, and its outermost element with `modifier`, in every state", () => {
    const own = (id: string): ModifierChain => Modifier.attr("data-own", id).background("rgb(7 7 7)").color("rgb(6 6 6)");
    const content = withTooltip(kind, charts, { parts: Object.fromEntries(kind.parts.map((part) => [part, own(part)])), modifier: own("outermost") });
    const rules = rulesOf(content);
    const box = show(content);
    expect(box.firstElementChild!.getAttribute("data-own")).toBe("outermost");
    for (const part of [...kind.parts, "outermost"]) {
      const element = box.querySelector(`[data-own="${part}"]`);
      expect(element, part).not.toBeNull();
      const mine = [...element!.classList].flatMap((name) => rules.filter((rule) => rule.includes(`.${name}{`) || rule.includes(`.${name}:`) || rule.includes(`.${name}.`)));
      expect(mine.filter((rule) => !rule.startsWith("@layer k.base") && /[{;](background|background-color|color):/.test(rule)), part).toEqual([]);
    }
  });

  it("is a whole drawing in exported HTML, and the browser takes it over as it is", () => {
    const { html } = renderToString(() => kind.draw(charts));
    expect(html).not.toMatch(/NaN|undefined|Infinity|\[object/);
    expect(renderToString(() => kind.draw(charts)).html).toBe(html);
    const exported = document.createElement("div");
    exported.innerHTML = html;
    expect(exported.querySelector("svg :is(rect,path,line)")).not.toBeNull();
    const elements = [...exported.querySelectorAll("*")];
    show(() => kind.draw(charts), exported);
    expect([...exported.querySelectorAll("*")].every((element, i) => element === elements[i])).toBe(true);
  });

  it("has every color and duration from the theme", () => {
    // Black and white that let something through are part of Material.
    const css = rulesOf(withTooltip(kind, charts)).filter((rule) => !/@supports not/.test(rule)).map((rule) => rule.replace(/rgb\((0 0 0|255 255 255)\/[^)]*\)/g, "")).join("\n");
    expect(css.match(/#[\da-f]{3,8}\b(?=[;} ,)])|\brgba?\(|[:( ](white|black|red|gr[ae]y)\b/gi) ?? []).toEqual([]);
    expect(css.match(/transition[^}]*[\s:]\.?\d+m?s/g) ?? []).toEqual([]);
  });

  it("keeps its place while the data is on the way, and says when there is none", () => {
    if (!kind.drawEmpty) return;
    const box = show(() => kind.drawEmpty!(charts, { loading: true }));
    expect(box.querySelector("[aria-busy=true] [data-k-placeholder]")).not.toBeNull();
    if (kind.name === "Sparkline") return;
    expect(box.querySelector("[data-k-plot]")!.getAttribute("role")).toBe("img");
    const empty = show(() => kind.drawEmpty!(charts, { empty: "Nothing was sold." }));
    expect([empty.querySelector("[data-k-empty]")!.textContent, empty.querySelector("[aria-busy]"), empty.querySelector("[data-k-placeholder]")]).toEqual(["Nothing was sold.", null, null]);
    // In a picture nobody could hear the words.
    expect(empty.querySelector("[data-k-plot]")!.getAttribute("role")).toBe("group");
  });
});

describe.each(Object.entries(SYSTEMS))("charts of %s", (system, { charts, around }) => {
  const bars = (more: Look = {}) => KINDS.BarChart.draw(charts, more);
  const plot = (box: ParentNode) => box.querySelector<HTMLElement>("[data-k-plot]")!;

  it("have a name: the title, or another one for screen readers", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const box = show(() => bars({ titleAs: "h3" }));
    expect([box.querySelector("figure > figcaption > h3")!.textContent, plot(box).getAttribute("aria-label")]).toEqual(["Sales", "Sales. Sold, Returned. January – March"]);
    expect(plot(show(() => bars({ contentDescription: "Sales of 2026" }))).getAttribute("aria-label")).toMatch(/^Sales of 2026\./);
    expect(() => renderToString(() => bars({ title: undefined }))).toThrow("A chart needs a name");
  });

  it("hide a series with a button of the legend, and let the others step back while one is pointed at", () => {
    const box = show(() => bars());
    const [first] = box.querySelectorAll<HTMLButtonElement>("[data-k-legend] button");
    expect([first.getAttribute("role"), first.getAttribute("aria-checked")]).toEqual(["switch", "true"]);
    const look = first.className;
    first.click();
    flushSync();
    vi.advanceTimersByTime(1000);
    flushSync();
    expect([first.getAttribute("aria-checked"), first.querySelector("s")!.textContent, first.className === look]).toEqual(["false", "Sold", false]);
    expect(box.querySelectorAll("[data-k-chart-bar]")).toHaveLength(3);
    const state = new ChartState();
    const looks = () => [...show(() => bars({ state })).querySelectorAll("[data-k-chart-bar]")].map((bar) => bar.getAttribute("class"));
    expect(new Set(looks()).size).toBe(1);
    state.highlight({ series: "Sold", index: null });
    const [a, b, , , last] = looks();
    expect([a === b, a === last]).toEqual([true, false]);
  });

  it("show values and shares next to the pointer, unless nobody wants a box", () => {
    const tooltip = (more: Look, kind = KINDS.BarChart) => show(withTooltip(kind, charts, more)).querySelector("[data-k-tooltip]")?.textContent;
    expect(tooltip({})).toBe("JanuarySold1,200Returned400");
    expect(tooltip({ stacked: "percent" })).toBe("JanuarySold1,200 (75%)Returned400 (25%)");
    // The name of a slice is said once.
    expect(tooltip({}, KINDS.PieChart)).toBe("January400 (20%)");
    expect(tooltip({ tooltip: null })).toBe(undefined);
    expect(tooltip({ tooltip: ({ label }: { label: string }) => Element("i", { text: `In ${label}` }) })).toBe("In January");
  });

  it("begin their colors again after the eighth, and then a pattern tells two series apart", () => {
    const names = Array.from({ length: 10 }, (_, i) => `Series ${i}`);
    const box = show(() => bars({ series: names.map((name) => ({ name, value: (r: Row) => r.back })) }));
    const swatches = [...box.querySelectorAll("[data-k-legend] [data-k-series]")];
    expect(swatches.map((swatch) => swatch.getAttribute("data-k-patterned"))).toEqual([...Array(8).fill("contrast"), "always", "always"]);
    const patternOf = (i: number) => (swatches[i] as HTMLElement).style.getPropertyValue("--k-pattern");
    for (const i of [1, 8, 9]) expect(box.querySelector(patternOf(i).slice("url(".length, -1))!.tagName.toLowerCase()).toBe("pattern");
    const d = (i: number) => box.querySelector(`${patternOf(i).slice(4, -1)} path`)?.getAttribute("d");
    expect(patternOf(0)).toBe("currentColor");
    expect(d(9)).not.toBe(d(1));
    // A single series has nobody to be mixed up with.
    expect(show(() => bars({ series: SERIES.slice(0, 1) })).querySelector("[data-k-patterned], pattern")).toBeNull();
    expect(show(() => bars({ patterns: "none" })).querySelector("[data-k-patterned], pattern")).toBeNull();
  });

  it("take other colors: a palette for all, or one for a series that means something", () => {
    const colorsIn = (more: Look) => rulesOf(() => bars(more)).join("").match(/(?<=\{color:)(teal|navy|gold)/g)?.sort();
    expect(colorsIn({ palette: ["teal", "navy"] })).toEqual(["navy", "teal"]);
    expect(colorsIn({ palette: ["teal", "navy"], seriesColor: ({ id }: { id: string }) => (id === "Sold" ? "gold" : undefined) })).toEqual(["gold", "navy"]);
    expect(rulesOf(() => around({ chart: { palette: ["teal"] } }, () => KINDS.PieChart.draw(charts))).join("")).toContain("{color:teal}");
  });

  it("write numbers on bars and slices, and only where they can be", () => {
    const labels = (more: Look, kind = KINDS.BarChart) => [...show(() => kind.draw(charts, more)).querySelectorAll("[data-k-bar-label], [data-k-round-label]")].map((label) => label.textContent);
    expect(labels({})).toEqual(["1,200", "3,000", "400", "700", "900"]);
    expect(labels({ valueLabels: false })).toEqual([]);
    expect(labels({ valueLabels: ({ value }: { value: number }) => (value > 1000 ? `${value / 1000}K` : null) })).toEqual(["1.2K", "3K"]);
    expect(labels({}, KINDS.PieChart)).toEqual(["20%", "35%", "45%"]);
  });

  it("have text that can be read on every color, for numbers on bars", () => {
    const isUi = system === "Compose UI";
    const css = cssOf(() => Element("p", { modifier: Modifier.color(isUi ? UiColors.primary : MaterialColors.primary) }));
    const variables = variablesOf(css, isUi ? "ui" : "material");
    const [, onBar] = /\{color:(color\(from currentColor[^}]*)\}/i.exec(rulesOf(() => bars({ stacked: true })).join(""))!;
    for (const side of [0, 1] as const) for (const color of charts.chartColors) {
      const own = written(color, variables);
      expect(contrast(luminance(colorOf(own, side)), luminance(colorOf(onBar.replace(/currentColor/g, () => own), side)))).toBeGreaterThan(4.5);
    }
  });
});
