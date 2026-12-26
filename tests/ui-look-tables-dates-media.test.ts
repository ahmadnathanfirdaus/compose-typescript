import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, Modifier, renderComposable, DataTableState, type Composition, type ModifierChain, type DataTableLabels } from "../src/framework.ts";
import { STYLE_ID } from "../src/style/css-registry.ts";
import { ImageCropperState } from "../src/image/index.ts";
import { rememberAudioPlayerState, rememberPlaylistState } from "../src/audio/index.ts";
import type { UploadHandle, UploadManager } from "../src/files/index.ts";
import { Pager } from "../src/paging/index.ts";
import type { PermissionState } from "../src/permissions/index.ts";
import { ComposeUiTheme, DataTable, InfiniteList, Pagination, PermissionGate, Table, Text, type ComponentName } from "../src/ui/index.ts";
import { AudioPlayer, SeekBar, WaveformBar } from "../src/ui/audio/index.ts";
import { DatePicker, DatePickerDialog, DatePickerField, DateRangePicker, DateTimePickerField, TimePicker, TimePickerField } from "../src/ui/date/index.ts";
import { FileDropZone, FileThumbnail, UploadItem, UploadSummary } from "../src/ui/files/index.ts";
import { ImageCropper, ImageQualityPicker, ImageViewer } from "../src/ui/image/index.ts";
import { VideoPlayer } from "../src/ui/video/index.ts";
import { rememberPlayerState } from "../src/video/index.ts";
import { LABELS } from "./date-labels.ts";

const none = () => {};
let app: Composition | undefined;
let rules: string[] = [];

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    constructor(private readonly report: (entries: object[]) => void) {}
    observe() { this.report([{ borderBoxSize: [{ inlineSize: 400, blockSize: 300 }] }]); }
    disconnect() {}
  });
  URL.createObjectURL = () => "blob:x";
  URL.revokeObjectURL = none;
  vi.spyOn(CSSStyleSheet.prototype, "insertRule").mockImplementation((rule) => rules.push(rule));
});
const clear = () => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
};
afterEach(() => {
  clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** On a page of its own, so `rules` has every rule that the component needs. */
const show = (content: () => void): HTMLElement => {
  clear();
  document.getElementById(STYLE_ID)?.remove();
  rules = [];
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  flushSync();
  return box;
};
const ownRules = () => rules.filter((rule) => !rule.startsWith("@layer k.reset.theme"));

type Look = Record<string, unknown>;
interface Case {
  /** Its name in ComposeUiTheme({ components }). */
  name: ComponentName;
  draw: (look: Look) => void;
  colors: string[];
  parts: string[];
  /** Has corners, a text style, and distances, unless they are left out here. */
  without?: ("shape" | "textStyle" | "contentPadding")[];
  /** After it was drawn, for what only shows later. */
  prepare?: (box: HTMLElement) => void;
}

interface Row { id: number; name: string; price: number }
const ROWS: Row[] = [{ id: 1, name: "Tea", price: 3 }, { id: 2, name: "Coffee", price: 5 }];
const tableLabels: DataTableLabels = {
  loading: "Loading", retry: "Retry", search: "Search", results: (n) => `${n} rows`, noMatches: "Nothing", filters: "Filters", clearFilters: "Clear", minimum: "From", maximum: "To", any: "Any",
  yes: "Yes", no: "No", view: "View", columns: "Columns", density: "Density", comfortable: "Comfortable", compact: "Compact", export: "Download", sortBy: "Sort by",
  ascending: (c) => `${c}, up`, descending: (c) => `${c}, down`, selectRow: (r) => `Select ${r}`, selectPage: "Select page", selectAll: (n) => `Select all ${n}`, selected: (n) => `${n} selected`,
  clearSelection: "Clear selection", copy: "Copy", copied: "Copied", details: (r) => `Details of ${r}`, resize: (c) => `Width of ${c}`,
};
const pageLabels = {
  navigation: "Pages", first: "First", previous: "Previous", next: "Next", last: "Last", page: (n: number) => `Page ${n}`, position: (n: number, of: number) => `Page ${n} of ${of}`,
  pageSize: "Rows", range: (a: number, b: number, n: number) => `${a}-${b} of ${n}`,
};
const pages = { page: 2, pageSize: 5, totalItems: 40, labels: pageLabels, onPageChange: none, pageSizes: [5, 10], onPageSizeChange: none };
const selected = () => {
  const state = new DataTableState();
  state.selectRows([1]);
  return state;
};
const chosen = selected();
const uploadLabels = {
  waiting: "Waiting", paused: "Paused", done: "Done", cancelled: "Cancelled", failed: () => "Failed", pause: (n: string) => `Pause ${n}`, resume: (n: string) => `Resume ${n}`,
  retry: (n: string) => `Retry ${n}`, cancel: (n: string) => `Cancel ${n}`, remove: (n: string) => `Remove ${n}`,
};
const file = new File(["12345678"], "notes.txt", { type: "text/plain" });
const upload = { id: "1", file, status: "paused", progress: 0.5, sentBytes: 4, error: null, resume: none, cancel: none } as unknown as UploadHandle;
const permission = { isGranted: false, isReady: true, status: "prompt", error: new Error("Broken"), request: async () => {} } as unknown as PermissionState;
const cropper = () => {
  const state = new ImageCropperState();
  state.onPictureChanged("/a.jpg");
  state.onPictureLoaded("/a.jpg", { width: 800, height: 600 });
  return state;
};
const cropLabels = { area: "Area", zoom: "Zoom", rotateLeft: "Left", rotateRight: "Right", reset: "Reset", failed: "Failed", corners: { topLeft: "1", topRight: "2", bottomLeft: "3", bottomRight: "4" } };
const viewerLabels = { viewer: "Photos", close: "Close", previous: "Previous", next: "Next", position: (i: number, n: number) => `${i} of ${n}`, zoomIn: "In", zoomOut: "Out", loading: "Loading", failed: "Failed", download: "Download" };
const date = { labels: LABELS, locale: "en", today: "2026-12-26" as const, label: "Visit" };
const press = (selector: string) => () => { document.querySelector<HTMLElement>(selector)!.click(); flushSync(); };

const CALENDAR = { colors: ["container", "content", "label", "selected", "selectedContent", "edge", "range"], parts: ["title", "arrow", "weekday", "day"] };
const FIELD = { colors: ["container", "content", "border", "label", "message", "icon"], parts: ["field", "input", "label", "message", "icon"] };
const TABLE_COLORS = ["container", "content", "label", "headerContainer", "border"];

const CASES: Record<string, Case> = {
  Table: {
    name: "table", draw: (p) => Table({ caption: "Goods", rows: ROWS, rowKey: (r) => r.id, columns: [{ header: "Name", cell: (r) => r.name }, { header: "Price", align: "end", cell: (r) => r.price }], ...p }),
    colors: TABLE_COLORS, parts: ["frame", "caption", "head", "headCell", "row", "cell"],
  },
  DataTable: {
    name: "dataTable", draw: (p) => DataTable({
      caption: "Goods", rows: ROWS, rowKey: (r) => r.id, labels: tableLabels, selectable: true, searchable: true, state: chosen, pagination: { labels: pageLabels },
      columns: [{ id: "name", header: "Name", value: (r) => r.name, filter: { type: "text" } }, { id: "price", header: "Price", value: (r) => r.price, align: "end", footer: () => "8" }], ...p,
    }),
    colors: [...TABLE_COLORS, "selected", "indicator"], parts: ["frame", "caption", "head", "headCell", "sortButton", "row", "cell", "footer", "toolbar", "filters", "selectionBar", "pagination"],
    prepare: (box) => { [...box.querySelectorAll("button")].find((b) => b.textContent === "Filters")!.click(); flushSync(); },
  },
  Pagination: { name: "pagination", draw: (p) => Pagination({ ...pages, ...p }), colors: ["container", "content", "selected", "selectedContent", "edge", "label"], parts: ["tray", "item", "arrow", "range", "pageSize"] },
  InfiniteList: {
    name: "infiniteList", draw: (p) => InfiniteList({ pager: loadedPager, labels: { loadMore: "More", loading: "Loading", failed: "Failed", retry: "Retry", empty: "Empty" } as never, ...p }, (n) => Text(n)),
    colors: [], parts: ["list", "footer", "more"], without: ["shape", "textStyle", "contentPadding"],
  },
  PermissionGate: {
    name: "permissionGate", draw: (p) => PermissionGate({ state: permission, icon: () => Text("o"), title: "Camera", reason: "For a photo", askLabel: "Allow", deniedText: "", unsupportedText: "", ...p }, none),
    colors: ["container", "content", "label", "icon", "error"], parts: ["icon", "title", "text", "error", "button"],
  },
  DatePicker: { name: "calendar", draw: (p) => DatePicker({ ...date, value: "2026-12-15", ...p }), ...CALENDAR },
  "DatePicker with years": { name: "calendar", draw: (p) => DatePicker({ ...date, value: "2026-12-15", initialView: "years", ...p }), colors: CALENDAR.colors, parts: ["title", "choice"] },
  DateRangePicker: { name: "calendar", draw: (p) => DateRangePicker({ ...date, value: { start: "2026-12-10", end: "2026-12-15" }, ...p }), ...CALENDAR },
  DatePickerDialog: {
    name: "datePickerDialog", draw: (p) => DatePickerDialog({ ...date, open: true, onDismissRequest: none, onConfirm: none, value: "2026-12-15", ...p }),
    colors: CALENDAR.colors, parts: [...CALENDAR.parts, "scrim", "heading", "actions"],
  },
  DatePickerField: { name: "datePickerField", draw: (p) => DatePickerField({ ...date, value: "2026-12-15", supportingText: "Help", ...p }), ...FIELD },
  TimePickerField: { name: "timePickerField", draw: (p) => TimePickerField({ labels: LABELS, locale: "en", label: "Time", value: "09:30", supportingText: "Help", ...p }), ...FIELD },
  DateTimePickerField: { name: "dateTimePickerField", draw: (p) => DateTimePickerField({ ...date, value: "2026-12-15T09:30", supportingText: "Help", ...p }), colors: ["container", "content", "border", "label", "message", "icon"], parts: ["field", "input", "label", "message", "icon"] },
  TimePicker: {
    name: "timePicker", draw: (p) => TimePicker({ labels: LABELS, locale: "en", label: "Time", value: "09:30", dial: true, ...p }),
    colors: ["container", "content", "border", "selected", "selectedContent", "track", "handle"], parts: ["field", "separator", "dial", "handle", "number"],
  },
  FileDropZone: { name: "fileDropZone", draw: (p) => FileDropZone({ label: "Drop", hint: "PNG", onPick: none, ...p }), colors: ["container", "content", "border", "label", "icon"], parts: ["button", "icon", "title", "text"] },
  FileThumbnail: { name: "fileThumbnail", draw: (p) => FileThumbnail({ file, ...p }), colors: ["container", "icon"], parts: [], without: ["textStyle", "contentPadding"] },
  UploadItem: { name: "uploadItem", draw: (p) => UploadItem({ upload, labels: uploadLabels, ...p }), colors: ["container", "content", "label", "track", "indicator"], parts: ["title", "text", "progress", "button"] },
  UploadSummary: {
    name: "uploadSummary", draw: (p) => UploadSummary({ manager: { uploads: [upload], progress: 0.5, isOffline: false } as unknown as UploadManager, label: "All", text: () => "1 file", ...p }),
    colors: ["label", "track", "indicator"], parts: ["label", "progress"], without: ["shape", "contentPadding"],
  },
  ImageCropper: {
    name: "imageCropper", draw: (p) => ImageCropper({ state: cropper(), src: "/a.jpg", labels: cropLabels, ...p }),
    colors: ["container", "border", "scrim", "handle", "edge"], parts: ["area", "frame", "handle", "controls"], without: ["shape", "textStyle", "contentPadding"],
  },
  ImageViewer: {
    name: "imageViewer", draw: (p) => ImageViewer({
      open: true, index: 0, onIndexChange: none, onDismissRequest: none, labels: viewerLabels, thumbnails: true,
      items: [{ id: 1, src: "/1.jpg", contentDescription: "One", caption: "First" }, { id: 2, src: "/2.jpg", contentDescription: "Two" }], ...p,
    }),
    colors: ["container", "content", "indicator"], parts: ["bar", "button", "position", "caption", "thumbnails", "thumbnail"], without: ["shape", "textStyle", "contentPadding"],
  },
  ImageQualityPicker: {
    name: "imageQualityPicker", draw: (p) => ImageQualityPicker<"original" | "high">({ choices: { original: {}, high: {} }, files: [], value: "high", onValueChange: none, label: "Quality", labels: { original: "Original", high: "High" }, descriptions: { high: "Good" }, ...p }),
    colors: ["container", "content", "border", "selected", "label"], parts: ["heading", "option", "title", "text"],
  },
  VideoPlayer: {
    name: "videoPlayer", draw: (p) => VideoPlayer({ src: "/a.mp4", contentDescription: "Film", durationMs: 5000, ...p }),
    colors: ["container", "content", "controls", "track", "indicator", "thumb"], parts: ["controls", "button", "playButton", "seekBar", "time"], without: ["contentPadding"],
  },
  AudioPlayer: {
    name: "audioPlayer", draw: (p) => {
      const playlist = rememberPlaylistState([{ id: "1", src: "/a.mp3", title: "One", artist: "Ann", artwork: "/a.jpg", durationMs: 5000 }, { id: "2", src: "/b.mp3", title: "Two" }]);
      AudioPlayer({ playlist, contentDescription: "Music", ...p });
    },
    colors: ["container", "content", "label", "track", "indicator"], parts: ["button", "playButton", "seekBar", "time", "controls", "artwork", "title", "text"],
  },
  SeekBar: {
    name: "seekBar", draw: (p) => SeekBar({ player: rememberPlayerState(), durationMs: 5000, label: "Position", positionText: (a, b) => `${a} of ${b}`, ...p }),
    colors: ["track", "buffered", "fill", "thumb", "edge"], parts: ["track", "fill", "thumb"], without: ["textStyle", "contentPadding"],
  },
  WaveformBar: {
    name: "waveformBar", draw: (p) => WaveformBar({ player: rememberAudioPlayerState(), peaks: [0.2, 1], durationMs: 5000, label: "Position", positionText: (a, b) => `${a} of ${b}`, ...p }),
    colors: ["indicator", "track"], parts: [], without: ["shape", "textStyle", "contentPadding"],
  },
};

const loadedPager = new Pager<number>({ scope: new AbortController().signal, itemKey: (n) => n, source: async () => ({ items: [], nextCursor: null }), initialPage: { items: [1, 2], nextCursor: "b" } });

/** A color that no theme has, one for every name. */
const colorOf = (i: number) => `rgb(11 22 ${i + 100})`;
const marked = (name: string): ModifierChain => Modifier.attr("data-own", name).background("rgb(9 8 7)");
const lookOf = ({ colors, parts, without = [] }: Case): Look => ({
  ...(!without.includes("shape") && { shape: 3 }), ...(!without.includes("textStyle") && { textStyle: { fontFamily: "Own" } }), ...(!without.includes("contentPadding") && { contentPadding: 7 }),
  ...(colors.length && { colors: Object.fromEntries(colors.map((name, i) => [name, colorOf(i)])) }), ...(parts.length && { parts: Object.fromEntries(parts.map((name) => [name, Modifier.attr("data-own", name)])) }),
});
const drawn = (c: Case, look: Look = {}): HTMLElement => {
  const box = show(() => c.draw(look));
  c.prepare?.(box);
  return box;
};
const missing = (c: Case): string[] => {
  const css = rules.join("\n");
  const { without = [] } = c;
  return [
    ...c.colors.filter((_, i) => !css.includes(colorOf(i))).map((name) => `color ${name}`), ...c.parts.filter((name) => !document.querySelector(`[data-own="${name}"]`)).map((name) => `part ${name}`),
    ...(without.includes("shape") || css.includes("border-radius:3px") ? [] : ["shape"]), ...(without.includes("textStyle") || css.includes("font-family:Own") ? [] : ["textStyle"]),
    ...(without.includes("contentPadding") || /padding[\w-]*:7px/.test(css) ? [] : ["contentPadding"]),
  ];
};
/** Every declaration that the classes of an element stand for. */
const declarationsOf = (el: Element): string[] =>
  [...el.classList].flatMap((name) => rules.filter((rule) => rule.includes(`.${name}`)).map((rule) => /\{([\w-]+:[^{}]*)\}+$/.exec(rule)?.[1] ?? ""));
/** What people who cannot see the look get to know. */
const meaningOf = (box: HTMLElement): string[] => [...document.querySelectorAll("*")].filter((el) => box.contains(el) || el.closest("dialog")).map((el) =>
  [el.tagName, ...[...el.attributes].filter((a) => /^(role|type|tabindex|disabled|for|aria-(?!controls|labelledby|describedby).*)$/.test(a.name)).map((a) => `${a.name}=${a.value}`).sort()].join(" "));

describe.each(Object.entries(CASES))("%s", (_, c) => {
  it("takes corners, text, distances, colors, and parts", () => {
    drawn(c, lookOf(c));
    expect(missing(c)).toEqual([]);
  });

  it("takes them from ComposeUiTheme({ components }) as well, and what it is given itself wins", () => {
    show(() => ComposeUiTheme({ components: { [c.name]: lookOf(c) } }, () => c.draw({})));
    c.prepare?.(document.body);
    expect(missing(c)).toEqual([]);
    const [part] = c.parts;
    if (!part) return;
    show(() => ComposeUiTheme({ components: { [c.name]: { parts: { [part]: marked("theme") } } } }, () => c.draw({ parts: { [part]: Modifier.attr("data-own", "itself") } })));
    c.prepare?.(document.body);
    expect([document.querySelector("[data-own=theme]"), document.querySelector("[data-own=itself]") !== null]).toEqual([null, true]);
  });

  it("lets what is given win in every state", () => {
    drawn(c, { ...(c.parts.length && { parts: Object.fromEntries(c.parts.map((name) => [name, marked(name)])) }) });
    for (const el of document.querySelectorAll("[data-own]")) {
      const backgrounds = declarationsOf(el).filter((d) => /^background-color:/.test(d) || /^background:/.test(d));
      expect(backgrounds.filter((d) => d !== "background:rgb(9 8 7)"), el.getAttribute("data-own")!).toEqual([]);
    }
  });

  it("gives `modifier` to its outermost element, and keeps names, roles, and keys", () => {
    const before = meaningOf(drawn(c));
    const box = drawn(c, { ...lookOf(c), modifier: Modifier.id("outermost") });
    expect(document.getElementById("outermost")).toBeTruthy();
    expect(meaningOf(box)).toEqual(before);
  });

  it("has no color of its own", () => {
    drawn(c);
    // Black is behind pictures, whatever the theme is. What is replaced in contrast themes has colors of the system.
    const css = ownRules().filter((rule) => !/forced-colors/.test(rule)).join("\n").replace(/url\("[^"]*"\)/g, "").replace(/rgb\(0 0 0\s?\/\s?[\d.]+\)|#000\b/g, "");
    expect(css.match(/#[0-9a-f]{3,8}\b(?![^{]*\{)|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|(?<=[:, (])(white|black|red|orange|gr[ae]y|silver)(?=[;,) }])/gi) ?? []).toEqual([]);
  });

  it("has the durations and corners of the theme", () => {
    drawn(c);
    const css = ownRules().filter((rule) => !/@keyframes/.test(rule)).join("\n");
    const corners = [...css.matchAll(/border-radius:([^;}]+)/g)].map((m) => m[1]).filter((v) => !/var\(|^(0|0px|50%|inherit|1px|4px|none)$/.test(v));
    const times = [...css.matchAll(/transition(?:-duration)?:([^;}]+)/g)].map((m) => m[1]).filter((v) => /\b\d*\.?\d+m?s\b/.test(v));
    expect([corners, times]).toEqual([[], []]);
  });
});

describe("tables", () => {
  const columns = [{ header: "Name", cell: (r: Row) => r.name }, { header: "Price", cell: (r: Row) => r.price, cellModifier: (r: Row) => (r.price > 4 ? Modifier.attr("data-high", "") : undefined) }];

  it("give single rows and cells a look, by what is in them", () => {
    const box = show(() => Table({ caption: "Goods", rows: ROWS, rowKey: (r) => r.id, columns, parts: { row: Modifier.attr("data-row", "") }, rowModifier: (r) => (r.id === 2 ? Modifier.attr("data-second", "") : undefined) }));
    expect([box.querySelectorAll("[data-high]").length, box.querySelector("[data-high]")!.textContent]).toEqual([1, "5"]);
    expect([box.querySelectorAll("tr[data-row]").length, box.querySelector("[data-second]")!.textContent]).toEqual([2, "Coffee5"]);
  });

  it("tell a function for rows of a DataTable whether the row is chosen, and change it when that changes", () => {
    const state = selected();
    const box = show(() => DataTable({
      caption: "Goods", rows: ROWS, rowKey: (r) => r.id, labels: tableLabels, selectable: true, state, columns: [{ id: "name", header: "Name", value: (r) => r.name }],
      rowModifier: (r, { isSelected }) => Modifier.attr("data-state", `${r.name} ${isSelected}`),
    }));
    const states = () => [...box.querySelectorAll("[data-state]")].map((row) => row.getAttribute("data-state"));
    expect(states()).toEqual(["Tea true", "Coffee false"]);
    state.selectRows([2]);
    flushSync();
    expect(states()).toEqual(["Tea true", "Coffee true"]);
  });

  it("mark a chosen row without color too, and show which heads can sort before anybody tries", () => {
    const box = show(() => CASES.DataTable.draw({}));
    expect(rules.some((rule) => /\[data-k-selected\]>:first-child::after\{content:""/.test(rule) && /forced-colors:active/.test(rule))).toBe(true);
    expect(box.querySelectorAll("th [data-k-dt-arrow] svg")).toHaveLength(2);
  });

  it("find a text color for another container", () => {
    show(() => Table({ caption: "Goods", rows: ROWS, rowKey: (r) => r.id, columns, colors: { container: "navy" } }));
    expect(rules.some((rule) => rule.includes("--k-table-content:") && rule.includes("from navy"))).toBe(true);
  });
});

describe("calendars", () => {
  it("ask a function about every day, with what is known about it", () => {
    const seen = new Map<string, string>();
    show(() => DateRangePicker({
      ...date, value: { start: "2026-12-10", end: "2026-12-12" }, max: "2026-12-28",
      dayModifier: (day, state) => { seen.set(day, Object.entries(state).filter(([, on]) => on).map(([name]) => name).join(" ")); return undefined; },
    }));
    expect(["2026-12-10", "2026-12-11", "2026-12-26", "2026-12-30"].map((day) => seen.get(day))).toEqual(["isSelected isInRange isRangeStart isEnabled", "isInRange isEnabled", "isToday isEnabled", ""]);
  });

  it("another color for chosen days brings the text and the side that fit", () => {
    show(() => DatePicker({ ...date, colors: { selected: "teal" } }));
    for (const name of ["selectedContent", "edge"]) expect(rules.some((rule) => rule.includes(`--k-cal-${name}:`) && rule.includes("from teal")), name).toBe(true);
  });

  it("a field gives its look to itself, and `picker` to the calendar that opens", () => {
    show(() => DatePickerField({ ...date, colors: { container: "rgb(1 1 1)" }, picker: { parts: { day: Modifier.attr("data-day", "") } } }));
    press("[aria-haspopup=dialog]")();
    expect(document.querySelectorAll("[data-day]").length).toBe(31);
    expect(rules.some((rule) => rule.includes("--k-cal-container:rgb(1 1 1)"))).toBe(false);
  });
});

it("what lies on a picture has the dark colors of the theme, also on a light page", () => {
  const modeOf = (draw: Case["draw"], selector: string) => show(() => draw({})).ownerDocument.querySelector(selector)!.getAttribute("data-k-mode");
  expect([modeOf(CASES.VideoPlayer.draw, "[data-k-media-player]"), modeOf(CASES.ImageViewer.draw, "dialog")]).toEqual(["dark", "dark"]);
});
