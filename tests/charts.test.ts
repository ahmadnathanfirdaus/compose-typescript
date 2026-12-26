import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicAreaChart, BasicBarChart, BasicChart, BasicGauge, BasicLineChart, BasicPieChart, BasicRadarChart, BasicScatterChart, BasicSparkline, ChartBars, ChartGrid, ChartLayer, ChartPlaceholder,
  ChartState, rememberChartPlaces, rememberChartState, type BasicBarChartProps, type ChartItem, type ChartTooltip,
} from "../src/charts/index.ts";
import {
  CompositionLocalProvider, createManualFrameClock, Element, flushSync, Modifier, mutableStateOf, renderComposable, renderToString, setFrameClock, type Composition, type ManualFrameClock,
} from "../src/framework.ts";
import { LocalLocale } from "../src/i18n/locale.ts";

let app: Composition | undefined;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  flushSync();
  return box;
};

interface Row { month: string; sold: number | null; back: number | null }
const ROWS: Row[] = [{ month: "January", sold: 1200, back: 100 }, { month: "February", sold: 3000, back: null }, { month: "March", sold: 1800, back: 300 }];
const SERIES = [{ name: "Sold", value: (r: Row) => r.sold }, { name: "Returned", value: (r: Row) => r.back }];
const bars = (more: Partial<BasicBarChartProps<Row>> = {}) => BasicBarChart<Row>({ contentDescription: "Sales", data: ROWS, x: (r) => r.month, series: SERIES, ...more });

const plotOf = (box: ParentNode) => box.querySelector<HTMLElement>("[data-k-plot]")!;
const press = (box: ParentNode, ...keys: string[]) => {
  for (const key of keys) plotOf(box).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  flushSync();
};
const spoken = () => { vi.advanceTimersByTime(60); return document.querySelector("body > [role=status]")?.textContent; };
const tooltipOf = (box: ParentNode) => box.querySelector("[data-k-tooltip]")?.textContent;
/** happy-dom has no layout. */
const giveSize = (element: Element | null, width = 300, height = 200) => vi.spyOn(element!, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, width, height));
const point = (box: ParentNode, x: number, y: number, type = "pointermove", pointerType = "mouse") => {
  plotOf(box).dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerType, bubbles: true }));
  flushSync();
};
const tableOf = (box: ParentNode) => [...box.querySelectorAll("table tr")].map((row) => [...row.children].map((cell) => cell.textContent));
const bySeries = (box: ParentNode, attribute: string) => [...box.querySelectorAll(`[data-k-layer] > [data-k-series]`)].map((g) => [...g.children].map((each) => each.getAttribute(attribute)));

const KINDS: Record<string, () => void> = {
  bars: () => bars({ barRadius: 4, maxBarSize: 24, barGap: 2, stacked: true, stackGap: 2, references: [{ y: 2000, label: "Goal" }, { x: ["January", "February"] }] }),
  "lying bars": () => bars({ orientation: "horizontal", stacked: "percent" }),
  lines: () => BasicLineChart({ contentDescription: "Sales", data: ROWS, x: (r) => r.month, series: SERIES, points: "all", curve: "monotone" }),
  areas: () => BasicAreaChart({ contentDescription: "Sales", data: ROWS, x: (r) => r.month, series: SERIES, stacked: true, legend: "bottom", table: "visible" }),
  points: () => BasicScatterChart({ contentDescription: "Cars", series: [{ name: "Petrol", data: [{ a: 1, b: 2 }, { a: 3, b: 5 }] }], x: (r) => r.a, y: (r) => r.b, size: (r) => r.b }),
  pie: () => BasicPieChart({ contentDescription: "Months", data: ROWS, label: (r) => r.month, value: (r) => r.sold ?? 0, innerRadius: 0.6, center: () => Element("b", { text: "6000" }), sliceLabel: ({ share }) => `${share}` }),
  radar: () => BasicRadarChart({ contentDescription: "Phones", data: ROWS, label: (r) => r.month, series: SERIES, ringLabelModifier: Modifier }),
  gauge: () => BasicGauge({ contentDescription: "Disk", value: 72, center: () => Element("b", { text: "72" }) }),
  sparkline: () => BasicSparkline({ contentDescription: "Week", data: [1, 4, null, 2], kind: "area", lastPointRadius: 3 }),
};

describe("exported HTML", () => {
  it.each(Object.keys(KINDS))("%s: is a drawing already, and the browser changes nothing", (name) => {
    const { html } = renderToString(KINDS[name]);
    const exported = document.createElement("div");
    exported.innerHTML = html;
    expect(exported.querySelector("svg :is(rect,path)")).not.toBe(null);
    expect(html).not.toMatch(/NaN|undefined|Infinity/);
    expect(renderToString(KINDS[name]).html).toBe(html);
    // The page is taken over as it is.
    const before = [...exported.querySelectorAll("*")];
    document.body.append(exported);
    app = renderComposable(exported, KINDS[name]);
    flushSync();
    expect([...exported.querySelectorAll("*")].every((element, i) => element === before[i])).toBe(true);
    const cleaned = (text: string) => text.replace(/ style="([^"]*)"/g, (_, style: string) => ` style="${style.replaceAll(/;$|\s/g, "")}"`);
    expect(cleaned(exported.innerHTML)).toBe(cleaned(html));
  });

  it("needs no width: places are percentages, or stretched with the plot", () => {
    const box = show(() => bars({ series: SERIES.slice(0, 1) }));
    const [january, february] = box.querySelectorAll("[data-k-series] > svg");
    expect([january.getAttribute("height"), january.getAttribute("y"), february.getAttribute("height")]).toEqual(["40%", "60%", "100%"]);
    const line = show(() => BasicLineChart({ contentDescription: "Sales", data: ROWS, x: (r) => r.month, series: SERIES.slice(0, 1) })).querySelector("path[data-k-line]")!;
    expect([line.getAttribute("vector-effect"), line.closest("svg")!.getAttribute("preserveAspectRatio")]).toEqual(["non-scaling-stroke", "none"]);
  });

  it("writes numbers and dates in the language of the page", () => {
    const { html } = renderToString(() => CompositionLocalProvider([LocalLocale.provides("id")], () => BasicLineChart({
      contentDescription: "Penjualan", data: [{ day: "2026-05-01", n: 12_500.5 }, { day: "2026-08-01", n: 30_000 }], x: (r) => r.day, series: [{ name: "Terjual", value: (r) => r.n }],
    })));
    for (const text of ["Mei", "1 Mei 2026", "12.500,5", "rb"]) expect(html).toContain(text);
  });
});

describe("data", () => {
  it("has a gap where a value is missing, and still shows a value alone", () => {
    const data = [1, 2, null, 5, null, 3, 4].map((n, i) => ({ i, n }));
    const box = show(() => BasicLineChart({ contentDescription: "Gaps", data, x: (r) => `d${r.i}`, series: [{ name: "n", value: (r) => r.n }] }));
    expect(box.querySelector("[data-k-line]")!.getAttribute("d")!.match(/M/g)).toHaveLength(3);
    expect(box.querySelectorAll("[data-k-point]")).toHaveLength(1);
  });

  it("copes with no data, one row, equal values, and nothing but gaps", () => {
    const tries: Record<string, Row[]> = { none: [], one: ROWS.slice(0, 1), equal: ROWS.map((r) => ({ ...r, sold: 5, back: 5 })), zero: ROWS.map((r) => ({ ...r, sold: 0, back: 0 })), gaps: ROWS.map((r) => ({ ...r, sold: null, back: null })) };
    for (const [name, data] of Object.entries(tries)) {
      for (const draw of [
        () => bars({ data }), () => bars({ data, stacked: "percent", orientation: "horizontal" }), () => BasicLineChart({ contentDescription: "x", data, x: (r) => r.month, series: SERIES, yAxis: { scale: "log" } }),
        () => BasicPieChart({ contentDescription: "x", data, label: (r) => r.month, value: (r) => r.sold ?? 0 }), () => BasicRadarChart({ contentDescription: "x", data, label: (r) => r.month, series: SERIES }),
        () => BasicScatterChart({ contentDescription: "x", series: [{ name: "a", data }], x: (r) => r.sold ?? 0, y: (r) => r.back }), () => BasicSparkline({ contentDescription: "x", data: data.map((r) => r.sold) }),
      ]) expect(renderToString(draw).html, `${name}: ${draw}`).not.toMatch(/NaN|Infinity/);
    }
  });

  it("says when there is nothing, and then there is nowhere to go", () => {
    const box = show(() => bars({ data: [], empty: () => Element("p", { text: "No sales yet" }) }));
    expect(box.querySelector("[data-k-empty]")!.textContent).toBe("No sales yet");
    expect([plotOf(box).getAttribute("role"), plotOf(box).hasAttribute("tabindex"), box.querySelector("table")]).toEqual(["group", false, null]);
  });

  it("stacks bars away from the zero line, and rounds only the ends", () => {
    const data = [{ m: "a", x: 2, y: 3 }, { m: "b", x: 2, y: -3 }];
    const box = show(() => BasicBarChart({ contentDescription: "s", data, x: (r) => r.m, stacked: true, barRadius: 4, yAxis: { min: -5, max: 5 }, series: [{ name: "x", value: (r) => r.x }, { name: "y", value: (r) => r.y }] }));
    expect(bySeries(box, "y")).toEqual([["30%", "30%"], ["0%", "50%"]]);
    expect([...box.querySelectorAll("[data-k-chart-bar]")].map((bar) => bar.getAttribute("rx"))).toEqual([null, "4", "4", "4"]);
  });

  it("begins bars at 0, and lines where their values are", () => {
    const labels = (box: ParentNode) => [...box.querySelectorAll("[data-k-axis=start] span")].map((span) => span.textContent);
    const data = [{ m: "a", n: 95 }, { m: "b", n: 105 }];
    const series = [{ name: "n", value: (r: { n: number }) => r.n }];
    expect(labels(show(() => BasicBarChart({ contentDescription: "s", data, x: (r) => r.m, series })))[0]).toBe("0");
    expect(labels(show(() => BasicLineChart({ contentDescription: "s", data, x: (r) => r.m, series })))[0]).not.toBe("0");
    expect(labels(show(() => BasicLineChart({ contentDescription: "s", data, x: (r) => r.m, series, yAxis: { includeZero: true } })))[0]).toBe("0");
  });

  it("measures a series on the axis at the end", () => {
    const box = show(() => bars({ series: [SERIES[0], { ...SERIES[1], kind: "line", axis: "end" }] }));
    expect(box.querySelectorAll("[data-k-axis]")).toHaveLength(3);
    expect(box.querySelector("[data-k-axis=end]")!.textContent).toContain("300");
  });

  it("keeps the peak of ten thousand points in a short path", () => {
    const data = Array.from({ length: 10_000 }, (_, i) => ({ i, n: i === 7123 ? 100 : i % 10 }));
    const box = show(() => BasicLineChart({ contentDescription: "Sensor", data, x: (r) => r.i, series: [{ name: "n", value: (r) => r.n }] }));
    const d = box.querySelector("[data-k-line]")!.getAttribute("d")!;
    expect(d).toMatch(/L712\.4,0L/);
    expect(d.match(/L/g)!.length).toBeLessThan(2000);
    const table = tableOf(box);
    expect(table.length).toBeLessThanOrEqual(102);
    expect(table).toContainEqual(["7123", "100"]);
  });

  it("shows a part of the data when the axis is shorter", () => {
    const data = Array.from({ length: 11 }, (_, i) => ({ i, n: i * i }));
    const box = show(() => BasicLineChart({ contentDescription: "Part", data, x: (r) => r.i, series: [{ name: "n", value: (r) => r.n }], xAxis: { min: 2, max: 8 }, yAxis: { max: 50 } }));
    expect(box.querySelector("[data-k-line]")!.closest("svg")!.hasAttribute("data-k-clip")).toBe(true);
    expect(tableOf(box).slice(1).map(([label]) => label)).toEqual(["2", "3", "4", "5", "6", "7", "8"]);
    press(box, "Home", "ArrowLeft");
    expect(tooltipOf(box)).toMatch(/^2/);
    // Above the axis there is no point, but the value can still be read.
    press(box, "End");
    expect([tooltipOf(box), box.querySelector("[data-k-point]")]).toEqual(["8n: 64", null]);
  });

  it("gives bubbles room on their axes", () => {
    const at = (size?: () => number) => show(() => BasicScatterChart({ contentDescription: "b", series: [{ name: "a", data: [{ x: 10, y: 10 }, { x: 20, y: 20 }] }], x: (r) => r.x, y: (r) => r.y, size })).querySelector("[data-k-series] > svg")!.getAttribute("x");
    expect(at()).toBe("0%");
    expect(parseFloat(at(() => 1)!)).toBeGreaterThan(4);
  });

  it("explains mistakes", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderToString(() => bars({ series: [SERIES[0], SERIES[0]] }))).toThrow('Two series of a chart are called "Sold"');
    expect(() => renderToString(() => bars({ orientation: "horizontal", series: [{ ...SERIES[0], kind: "line" }] }))).toThrow("Only bars can go from the start to the end");
    expect(() => renderToString(() => ChartGrid({}))).toThrow("inside a BasicChart");
  });
});

describe("what a design system needs", () => {
  it("writes numbers on bars: at their end, or on them in a stack, with room above the highest one", () => {
    const labels = (box: ParentNode) => [...box.querySelectorAll<HTMLElement>("[data-k-bar-label]")].map((label) => `${label.dataset.kBarLabel} ${label.textContent}`);
    expect(labels(show(() => bars({ barLabel: true })))).toEqual(["above 1,200", "above 3,000", "above 1,800", "above 100", "above 300"]);
    expect(labels(show(() => bars({ barLabel: ({ value }) => (value! > 1000 ? "many" : null), stacked: true })))).toEqual(["inside many", "inside many", "inside many"]);
    expect(labels(show(() => bars({ barLabel: true, orientation: "horizontal", data: [{ month: "May", sold: -5, back: 5 }] })))).toEqual(["start -5", "end 5"]);
    const highest = (more: Partial<BasicBarChartProps<Row>>) => Math.max(...[...show(() => bars(more)).querySelectorAll("[data-k-series] > svg")].map((bar) => parseFloat(bar.getAttribute("height")!)));
    expect([highest({}), highest({ barLabel: true })]).toEqual([100, 75]);
  });

  it("draws lines for its axes, with a mark on both sides of each category, and none without data", () => {
    const line = Modifier.attr("data-line", "");
    const box = show(() => bars({ axisLineModifier: line, tickSize: 6 }));
    // Two axes, a mark for each number, and one more than there are categories.
    expect(box.querySelectorAll("[data-line]")).toHaveLength(2 + box.querySelectorAll("[data-k-axis=start] span").length + ROWS.length + 1);
    expect(show(() => bars({ axisLineModifier: line, tickSize: 6, data: [] })).querySelector("[data-line]")).toBeNull();
  });

  it("stays as high without data, and while the data is on its way", () => {
    const box = show(() => bars({ data: [], placeholder: () => ChartPlaceholder({ kind: "line" }), empty: () => Element("p", { text: "None" }) }));
    expect([box.querySelector("[data-k-empty]")!.textContent, box.querySelector("[data-k-placeholder]") !== null, box.querySelector("[data-k-axis=bottom]")!.textContent]).toEqual(["", true, "\u00a0"]);
    // The names of slices are not known yet, but there will be some.
    const pie = show(() => BasicPieChart({ contentDescription: "Months", data: [], label: String, value: Number, placeholder: () => ChartPlaceholder({ kind: "ring" }) }));
    expect(pie.querySelector("[data-k-legend]")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("samples look like what is drawn", () => {
    const box = show(() => BasicChart({ contentDescription: "Sales", data: ROWS, x: (r) => r.month, series: [{ ...SERIES[0], kind: "bar" }, SERIES[1]] }));
    expect([...box.querySelectorAll("[data-k-swatch]")].map((swatch) => swatch.getAttribute("data-k-swatch"))).toEqual(["", "line"]);
  });
});

describe("the keyboard", () => {
  it("has one place for Tab, and the arrow keys go through values and series", () => {
    const box = show(() => bars());
    expect(box.querySelectorAll("[data-k-frame] [tabindex]")).toHaveLength(1);
    expect(plotOf(box).getAttribute("aria-label")).toBe("Sales. Sold, Returned. January – March");
    plotOf(box).focus();
    press(box, "ArrowRight");
    expect(spoken()).toBe("January, Sold: 1,200");
    press(box, "ArrowUp");
    expect(spoken()).toBe("January, Returned: 100");
    // Nothing was returned in February, so the other series says its value.
    press(box, "ArrowRight");
    expect(spoken()).toBe("February, Sold: 3,000");
    press(box, "End");
    expect(spoken()).toBe("March, Sold: 1,800");
    press(box, "ArrowRight");
    expect(tooltipOf(box)).toContain("March");
    press(box, "Escape");
    expect(tooltipOf(box)).toBe(undefined);
  });

  it("follows the direction of the page and of the bars", () => {
    const box = show(() => bars());
    plotOf(box).style.direction = "rtl";
    press(box, "ArrowLeft", "ArrowLeft");
    expect(tooltipOf(box)).toContain("February");
    const lying = show(() => bars({ orientation: "horizontal" }));
    press(lying, "ArrowDown", "ArrowDown", "ArrowDown");
    expect(tooltipOf(lying)).toContain("March");
    press(lying, "ArrowRight");
    expect(spoken()).toBe("March, Returned: 300");
  });

  it("chooses with Enter, and leaves other keys to the page", () => {
    const chosen: string[] = [];
    const box = show(() => bars({ onItemClick: (item) => chosen.push(`${item.row.month} ${item.series.id} ${item.value}`) }));
    press(box, "Enter", "ArrowRight", "Enter");
    expect(chosen).toEqual(["January Sold 1200"]);
    const tab = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
    plotOf(box).dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
  });

  it("goes round a pie and a radar chart, and along the points of a scatter chart", () => {
    const said = (kind: string, ...keys: string[]) => { const box = show(KINDS[kind]); press(box, ...keys); return spoken(); };
    expect(said("pie", "ArrowRight", "ArrowLeft")).toBe("March: 1,800");
    expect(said("radar", "ArrowRight", "ArrowLeft")).toBe("March, Sold: 1,800");
    expect(said("points", "End")).toBe("3: 5");
  });

  it("says what the caller wants it to", () => {
    const box = show(() => bars({ summary: "Best in February", texts: { item: ({ label, valueText }: ChartItem<Row>) => `${valueText} sold in ${label}`, roleDescription: "chart" } }));
    expect([plotOf(box).getAttribute("aria-label"), plotOf(box).getAttribute("aria-roledescription")]).toEqual(["Sales. Best in February", "chart"]);
    press(box, "ArrowRight");
    expect(spoken()).toBe("1,200 sold in January");
  });
});

describe("the pointer", () => {
  it("finds the category it is near, and the bar beside it", () => {
    const seen: ChartTooltip<Row>[] = [];
    const clicked = vi.fn();
    const box = show(() => bars({ tooltip: (tooltip) => { seen.push(tooltip); Element("b", { text: tooltip.label }); }, onItemClick: clicked }));
    giveSize(plotOf(box));
    point(box, 299, 5);
    expect(tooltipOf(box)).toBe("March");
    expect(seen.at(-1)!.items.map(({ valueText }) => valueText)).toEqual(["1,800", "300"]);
    expect(seen.at(-1)!.active!.series.id).toBe("Returned");
    plotOf(box).click();
    expect(clicked.mock.lastCall![0]).toMatchObject({ value: 300, index: 2 });
    point(box, 0, 0, "pointerleave");
    expect(tooltipOf(box)).toBe(undefined);
  });

  it("keeps what a finger chose until it touches something else", () => {
    const box = show(() => bars());
    giveSize(plotOf(box));
    point(box, 150, 100, "pointerdown", "touch");
    point(box, 150, 100, "pointerleave", "touch");
    expect(tooltipOf(box)).toContain("February");
    document.body.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
    flushSync();
    expect(tooltipOf(box)).toBe(undefined);
  });

  it("only has to be near a point, but not far from it", () => {
    const box = show(KINDS.points);
    giveSize(plotOf(box));
    point(box, 100, 100);
    expect(tooltipOf(box)).toBe(undefined);
    point(box, 290, 20);
    expect(tooltipOf(box)).toContain("5");
  });

  it("finds slices, and nothing in the hole", () => {
    const box = show(KINDS.pie);
    giveSize(box.querySelector("[data-k-round]"), 200, 200);
    point(box, 150, 40);
    expect(tooltipOf(box)).toBe("January: 1,200");
    point(box, 100, 100);
    expect(tooltipOf(box)).toBe(undefined);
  });

  it("does nothing on a chart that is only looked at", () => {
    const box = show(() => bars({ isInteractive: false }));
    expect([plotOf(box).getAttribute("role"), plotOf(box).hasAttribute("tabindex"), box.querySelector("button")]).toEqual(["img", false, null]);
    expect(tableOf(box)).toHaveLength(4);
  });
});

describe("state", () => {
  const legend = (box: ParentNode) => [...box.querySelectorAll<HTMLButtonElement>("[data-k-legend] button")];
  it("hides a series, and the axis fits what is left", () => {
    const state = new ChartState();
    const box = show(() => bars({ state }));
    expect(legend(box).map((button) => button.getAttribute("aria-checked"))).toEqual(["true", "true"]);
    legend(box)[0].click();
    flushSync();
    expect([state.hidden, legend(box)[0].getAttribute("aria-checked")]).toEqual([["Sold"], "false"]);
    expect(box.querySelector("[data-k-axis=start]")!.textContent).toContain("300");
    expect(tableOf(box)[0]).toEqual(["", "Returned"]);
    state.show("Sold");
    flushSync();
    expect(bySeries(box, "height")).toHaveLength(2);
    state.hide("Sold", "Returned");
    flushSync();
    vi.advanceTimersByTime(1000);
    flushSync();
    expect(box.querySelectorAll("[data-k-chart-bar]")).toHaveLength(0);
  });

  it("tells the parts what is highlighted and what is faded", () => {
    const state = new ChartState();
    const look = (highlight: "series" | "category" | "item") => {
      const box = show(() => bars({ state, highlight, barModifier: ({ isActive, isFaded }) => Modifier.attr("data-look", isActive ? "active" : isFaded ? "faded" : "plain") }));
      return [...box.querySelectorAll("[data-k-chart-bar]")].map((bar) => bar.getAttribute("data-look"));
    };
    expect(new Set(look("item"))).toEqual(new Set(["plain"]));
    state.highlight({ series: "Sold", index: 1 });
    expect(look("series")).toEqual(["plain", "active", "plain", "faded", "faded"]);
    expect(look("category")).toEqual(["faded", "active", "faded", "faded", "faded"]);
    state.highlight({ series: "Sold", index: null });
    expect(look("item")).toEqual(["active", "active", "active", "faded", "faded"]);
  });

  it("moves two charts together", () => {
    const box = show(() => {
      const state = rememberChartState({ initiallyHidden: ["Returned"] });
      bars({ state });
      BasicLineChart({ contentDescription: "Same", data: ROWS, x: (r) => r.month, series: SERIES, state });
    });
    expect(box.querySelectorAll("[data-k-line]")).toHaveLength(1);
    press(box, "ArrowRight");
    expect(box.querySelectorAll("[data-k-tooltip]")).toHaveLength(2);
  });
});

describe("the table", () => {
  it("has every value, for screen readers only or for everybody", () => {
    const box = show(() => bars({ xAxis: { title: "Month" }, texts: { noValue: "none" } }));
    expect(tableOf(box)).toEqual([["Month", "Sold", "Returned"], ["January", "1,200", "100"], ["February", "3,000", "none"], ["March", "1,800", "300"]]);
    expect(box.querySelector("caption")!.textContent).toBe("Sales");
    expect(getComputedStyle(box.querySelector("table")!.parentElement!).position).toBeDefined();
    // Everybody sees this one. It scrolls sideways when it is wider than the chart.
    expect(show(() => bars({ table: "visible" })).querySelector("figure > [data-k-chart-table] > table")).not.toBeNull();
    expect(show(() => bars({ table: "none" })).querySelector("table")).toBe(null);
  });
  it("says that it is shortened", () => {
    const data = Array.from({ length: 500 }, (_, i) => ({ month: `m${i}`, sold: i, back: null }));
    const box = show(() => bars({ data, mostTableRows: 20, texts: { shortened: (shown, all) => `${shown} of ${all} rows` } }));
    expect(box.querySelector("caption")!.textContent).toMatch(/^Sales\. \d+ of 500 rows$/);
  });
});

describe("a chart of one's own", () => {
  it("draws only the parts it is given, and shapes at places of values", () => {
    const Star = () => {
      const { positionOfX, positionOfY, bandwidth } = rememberChartPlaces();
      ChartLayer({}, () => Element("circle", { attrs: { id: "star", cx: positionOfX("February"), cy: positionOfY(1500), r: bandwidth } }));
    };
    const box = show(() => BasicChart({ contentDescription: "Own", data: ROWS, x: (r) => r.month, series: [{ ...SERIES[0], kind: "bar" }] }, () => { ChartBars({}); Star(); }));
    expect(box.querySelector("[data-k-rule]")).toBe(null);
    const star = box.querySelector("#star")!;
    expect([star.getAttribute("cx"), star.getAttribute("cy")]).toEqual(["0.5", "0.5"]);
  });
});

describe("one value", () => {
  it("is a meter", () => {
    const meter = show(() => BasicGauge({ contentDescription: "Disk", value: 130, max: 120, valueText: "full" })).querySelector("[role=meter]")!;
    expect(["aria-label", "aria-valuenow", "aria-valuemax", "aria-valuetext"].map((name) => meter.getAttribute(name))).toEqual(["Disk", "120", "120", "full"]);
  });
  it("is a picture with a name when it is a sparkline", () => {
    const box = show(() => BasicSparkline({ contentDescription: "Up", data: [1, -2, 3], kind: "bar" }));
    expect(box.firstElementChild!.getAttribute("role")).toBe("img");
    expect([...box.querySelectorAll("[data-k-layer] > svg")].map((bar) => bar.getAttribute("height"))).toEqual(["20%", "40%", "60%"]);
  });
});

describe("a change of the data", () => {
  let clock: ManualFrameClock;
  beforeEach(() => {
    setFrameClock((clock = createManualFrameClock()));
    // happy-dom has no animations, and without them nothing moves.
    globalThis.Element.prototype.animate ??= (() => {}) as never;
  });
  afterEach(() => setFrameClock(null));
  const heights = (box: ParentNode) => [...box.querySelectorAll("[data-k-series] > svg")].map((bar) => parseFloat(bar.getAttribute("height")!));

  it("moves shapes to their place, but not at first", () => {
    const rows = mutableStateOf(ROWS);
    const box = show(() => bars({ data: rows.value, series: SERIES.slice(0, 1), yAxis: { max: 3000 } }));
    expect([heights(box), clock.isActive]).toEqual([[40, 100, 60], false]);
    rows.value = [{ month: "January", sold: 3000, back: 0 }, ROWS[1], { month: "April", sold: 600, back: 0 }];
    flushSync();
    // From where it was, and something new from the zero line. What is gone shrinks.
    expect(heights(box)).toEqual([40, 100, 0, 60]);
    clock.advanceBy(100);
    expect(heights(box)[0]).toBeGreaterThan(40);
    expect(heights(box)[0]).toBeLessThan(100);
    clock.advanceBy(1000);
    flushSync();
    expect([heights(box), clock.isActive]).toEqual([[100, 100, 20], false]);
  });

  it("moves the labels and lines of its axes with the shapes, and a new one comes from where it would have been", () => {
    const rows = mutableStateOf(ROWS);
    const box = show(() => bars({ data: rows.value, series: SERIES.slice(0, 1), xAxis: { scale: "band" }, references: [{ y: 1000, label: "Goal" }] }));
    const labels = () => Object.fromEntries([...box.querySelectorAll<HTMLElement>("[data-k-axis=start] span")].map((label) => [label.textContent, parseFloat(label.style.top)]));
    const lines = () => [...box.querySelectorAll("[data-k-rule]:not([data-k-rule=mark])")].map((line) => parseFloat(line.getAttribute("y1")!));
    const goal = () => [parseFloat(box.querySelector("[data-k-rule=mark]")!.getAttribute("y1")!), 100 - parseFloat(box.querySelector<HTMLElement>("[data-k-mark-label]")!.style.bottom)];
    const march = () => parseFloat(box.querySelector<HTMLElement>("[data-k-axis=bottom] span:last-child")!.style.getPropertyValue("--k-at"));
    const before = { labels: labels(), march: march(), goal: goal()[0] };
    expect(before.labels["1,000"]).toBeCloseTo(66.667, 2);
    rows.value = [...ROWS.slice(1), { month: "April", sold: 6000, back: 0 }];
    flushSync();
    expect(labels()["2,000"]).toBeCloseTo(before.labels["2,000"], 2);
    // 6,000 would have been far above the axis, where the legend is, so nobody sees it yet.
    expect(labels()["6,000"]).toBeCloseTo(-100, 1);
    expect([...box.querySelectorAll<HTMLElement>("[data-k-axis=start] span")].at(-1)!.style.visibility).toBe("hidden");
    clock.advanceBy(100);
    expect(goal()[0]).toBeGreaterThan(before.goal);
    expect(goal()[1]).toBeCloseTo(goal()[0], 1);
    clock.advanceBy(1000);
    expect([labels()["6,000"], lines().at(-1), clock.isActive]).toEqual([0, 0, false]);
    expect([...box.querySelectorAll<HTMLElement>("[data-k-axis=start] span")].at(-1)!.style.visibility).toBe("");
  });

  it("lets a bar make room when the one next to it comes back, and forgets bars that are gone", () => {
    const state = new ChartState(["Returned"]);
    const box = show(() => bars({ state }));
    const width = () => box.querySelector<SVGElement>("[data-k-chart-bar]")!.style.getPropertyValue("width");
    expect(width()).toBe("calc(100% - 0px)");
    state.show("Returned");
    flushSync();
    clock.advanceBy(100);
    expect(parseFloat(width().slice(5))).toBeGreaterThan(50);
    expect(parseFloat(width().slice(5))).toBeLessThan(100);
    clock.advanceBy(1000);
    expect(width()).toBe("calc(50% - 0px)");
    state.hide("Returned");
    flushSync();
    // They shrink first. When they are there again in the meantime, they grow from where they are.
    expect(heights(box)).toHaveLength(5);
    clock.advanceBy(100);
    state.show("Returned");
    flushSync();
    clock.advanceBy(1000);
    flushSync();
    expect(heights(box)).toHaveLength(5);
    state.hide("Returned");
    flushSync();
    clock.advanceBy(1000);
    flushSync();
    expect(heights(box)).toHaveLength(3);
  });

  it("does not move when nobody wants it to", () => {
    const rows = mutableStateOf(ROWS);
    const box = show(() => bars({ data: rows.value, series: SERIES.slice(0, 1), animationSpec: null }));
    rows.value = ROWS.map((row) => ({ ...row, sold: 3000 }));
    flushSync();
    expect([heights(box), clock.isActive]).toEqual([[100, 100, 100], false]);
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    const calm = show(() => bars({ data: rows.value, series: SERIES.slice(0, 1) }));
    rows.value = ROWS;
    flushSync();
    expect([heights(calm), clock.isActive]).toEqual([[40, 100, 60], false]);
    vi.unstubAllGlobals();
  });
});
