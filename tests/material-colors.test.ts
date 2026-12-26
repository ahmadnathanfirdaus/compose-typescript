import { describe, expect, it } from "vitest";
import { COLOR_NAMES } from "../src/material/theme/color-roles.ts";
import { overlayOf } from "../src/material/theme/shadows.ts";
import { tintOf } from "../src/material/theme/tones.ts";
import {
  Alert, Avatar, Chip, ListItemButton, ListItemText, materialTheme, SnackbarContent, TableCell, TimelineDot, Typography, type AlertProps, type ChipProps, type MaterialThemeChanges,
} from "../src/material/index.ts";
import { contrast, luminance, overlaid, variablesOf, written, type Rgb } from "./css-colors.ts";
import { render, stylesOf } from "./material-looks.ts";

const cssOf = (changes?: MaterialThemeChanges) => render(() => Typography("a"), materialTheme(changes)).css;
const SIDES = [0, 1] as const;

/** Everything that is hard to read, with its contrast, in all states and on paper of every height. */
const tooLow = (css: string, names: readonly string[] = COLOR_NAMES): string[] => {
  const variables = variablesOf(css, "material");
  return SIDES.flatMap((side) => {
    const found = new Map<string, number>();
    const over = (color: string, below: Rgb) => overlaid(written(color, variables), side, below);
    const token = (name: string) => `var(--material-colors-${name})`;
    const need = (pair: string, text: string, area: Rgb) => {
      const ratio = contrast(luminance(over(text, area)), luminance(area));
      if (ratio < 4.5) found.set(pair, Math.min(ratio, found.get(pair) ?? 99));
    };
    const page = over(token("backgroundDefault"), [1, 1, 1]);
    const highest = over(`light-dark(rgb(0 0 0/0),rgb(255 255 255/${overlayOf(24)}%))`, over(token("backgroundPaper"), [1, 1, 1]));
    for (const [where, area] of [["the page", page], ["the highest paper", highest]] as const) {
      for (const name of ["textPrimary", "textSecondary", "actionActive"]) need(`${name} on ${where}`, token(name), area);
      for (const name of names) {
        need(`${name} as text on ${where}`, token(`${name}Text`), area);
        need(`${name} as text on ${where}, below the pointer`, token(`${name}Text`), over(tintOf(token(name), "hover"), area));
      }
    }
    for (const name of names) for (const tone of ["", "Dark"]) need(`text on ${name}${tone}`, token(`${name}ContrastText`), over(token(`${name}${tone}`), page));
    return [...found].map(([pair, ratio]) => `${side ? "dark" : "light"}: ${pair} ${ratio.toFixed(2)}`);
  });
};

/** What Material UI has as its default, and we keep. */
const KNOWN = [
  "light: primary as text on the page, below the pointer 4.37",
  "light: warning as text on the page 3.11",
  "light: warning as text on the page, below the pointer 2.98",
  "light: info as text on the page 3.86",
  "light: info as text on the page, below the pointer 3.67",
  "light: primary as text on the highest paper, below the pointer 4.37",
  "light: warning as text on the highest paper 3.11",
  "light: warning as text on the highest paper, below the pointer 2.98",
  "light: info as text on the highest paper 3.86",
  "light: info as text on the highest paper, below the pointer 3.67",
  "light: text on warning 3.11",
  "light: text on warningDark 3.79",
  "light: text on info 3.86",
  "dark: secondary as text on the highest paper, below the pointer 4.22",
  "dark: error as text on the highest paper 3.13",
  "dark: error as text on the highest paper, below the pointer 2.94",
  "dark: info as text on the highest paper, below the pointer 4.41",
  "dark: success as text on the highest paper, below the pointer 4.27",
  "dark: text on secondaryDark 4.01",
  "dark: text on error 3.68",
];

const ACCENTS = [
  "#000", "#fff", "#ffe600", "#ffff00", "red", "lime", "blue", "#00ffff", "#ff00ff", "#0a2a6b", "#1f8a4c", "#d4145a", "#7f7f7f", "#00a0ff", "#1f5fd0", "#8db5ff",
  "teal", "gold", "crimson", "indigo", "hotpink", "chocolate", "olive", "navy", "maroon", "coral", "khaki", "lavender", "slategray", "#6200ee", "#03dac6", "#333", "#ccc", "#1976d2", "#c0ff33",
];

describe("colors that can be read", () => {
  it("without any option, except for the values of Material UI that are lower", () => expect(tooLow(cssOf())).toEqual(KNOWN));

  it.each(ACCENTS)("for an app that only sets primary to %s", (primary) => expect(tooLow(cssOf({ colors: { primary } }), ["primary"])).toEqual([]));

  it("for every other color, and one for each mode", () => {
    const own = Object.fromEntries(COLOR_NAMES.map((name, i) => [name, { light: ACCENTS[i * 5], dark: ACCENTS[i * 4 + 1] }]));
    expect(tooLow(cssOf({ colors: own }))).toEqual(tooLow(cssOf({ colors: own }), []));
  });

  it("the darker tone can be told apart from the color, but for black and for what is in the middle", () => {
    for (const primary of ["#1976d2", "teal", "gold", "crimson", "#fff"]) {
      const variables = variablesOf(cssOf({ colors: { primary } }), "material");
      const light = (name: string) => luminance(overlaid(written(`var(--material-colors-${name})`, variables), 0, [1, 1, 1]));
      expect(contrast(light("primary"), light("primaryDark")), primary).toBeGreaterThan(1.3);
      expect(light("primaryLight"), primary).toBeGreaterThanOrEqual(light("primary"));
    }
  });

  it("leaves alone what an app says itself, and the color as it was given", () => {
    const given = { primary: "gold", primaryContrastText: "#222", primaryDark: "orange" };
    const variables = variablesOf(cssOf({ colors: given }), "material");
    for (const [name, value] of Object.entries(given)) expect(variables.get(`--material-colors-${name}`)).toBe(value);
    expect(variables.get("--material-colors-secondary")).toBe("light-dark(#9c27b0,#ce93d8)");
  });

  it("with more contrast every quiet text is above 7:1", () => {
    const css = cssOf();
    const more = /@media \(prefers-contrast:more\)\{(:root\{[^{}]*\})/.exec(css)![1];
    const variables = new Map([...variablesOf(css, "material"), ...variablesOf(more, "material")]);
    for (const side of SIDES) {
      const page = overlaid(written("var(--material-colors-backgroundDefault)", variables), side, [1, 1, 1]);
      for (const name of ["textSecondary", "actionActive"]) expect(contrast(luminance(overlaid(written(`var(--material-colors-${name})`, variables), side, page)), luminance(page)), name).toBeGreaterThan(7);
    }
  });
});

const TEXTS = {
  "text of a filled field": "14.40 8.74", "label of a filled field": "5.51 5.27", "label of a filled field with the focus": "4.03 4.99", "error in a filled field": "4.36 2.37", placeholder: "2.56 4.20",
  "text of a chosen option": "14.76 8.19", "text of a toggle button that is on": "4.15 4.68", "value of a slider": "4.61 4.61",
};
/** The last two are shapes. */
const NAVIGATION = {
  "quiet tab in an app bar": "2.64 7.18", "number of a step that is open": "4.60 10.01", "number of a step to come": "2.68 5.33", "page that is open": "13.86 7.03", "page that is open, outlined and in the color": "3.93 3.94",
  "menu of a menubar": "5.59 8.52", "dots of shortened breadcrumbs": "5.68 5.68", "action of a speed dial": "5.74 9.43", "line between steps": "1.88 2.50", "dot of a mobile stepper": "1.88 2.48",
};
const SHAPES = {
  "box of a checkbox": "5.74 6.59", "line of an outlined field": "1.74 2.03", "line below a field": "3.04 6.59", "track of a switch that is off": "2.68 2.48", "line of a toggle button": "1.32 1.39", star: "1.88 6.15", "empty star": "1.88 2.48",
};
describe("colors of controls", () => {
  /** On the page and on the highest paper, light and dark, the lower of the two. */
  const ratios = (pairs: Record<string, [color: string, area?: string]>): Record<string, string> => {
    const variables = variablesOf(cssOf(), "material");
    const token = (name: string) => (/[(]/.test(name) ? name : `var(--material-colors-${name})`);
    return Object.fromEntries(Object.entries(pairs).map(([pair, [color, area]]) => [pair, SIDES.map((side) => {
      const over = (css: string, below: Rgb) => overlaid(written(token(css), variables), side, below);
      const page = over("backgroundDefault", [1, 1, 1]);
      const highest = overlaid(`light-dark(rgb(0 0 0/0),rgb(255 255 255/${overlayOf(24)}%))`, side, page);
      return Math.min(...[page, highest].map((below) => { const at = area ? over(area, below) : below; return contrast(luminance(over(color, at)), luminance(at)); })).toFixed(2);
    }).join(" ")]));
  };
  const both = (light: string, dark: string) => `light-dark(rgb(0 0 0/${light}),rgb(255 255 255/${dark}))`;
  const inEach = (light: string, dark: string) => `light-dark(${light},${dark})`;
  const fill = both(".06", ".09");
  /** The first number is light mode, the second one dark mode. What is below 4.5 for text and below 3 for a shape is so in Material UI, and we keep it. */
  it("have the contrast that we know of", () => {
    expect(ratios({
      "text of a filled field": ["textPrimary", fill], "label of a filled field": ["textSecondary", fill], "label of a filled field with the focus": ["primaryText", fill], "error in a filled field": ["errorText", fill],
      placeholder: [both(".3654", ".5")], "text of a chosen option": ["textPrimary", tintOf("var(--material-colors-primaryText)", "selected")], "text of a toggle button that is on": ["primaryText", tintOf("var(--material-colors-primaryText)", "selected")],
      "value of a slider": ["rgb(255 255 255/1)", "grey600"],
    })).toEqual(TEXTS);
    expect(ratios({
      "line of an outlined field": [both(".23", ".23")], "line below a field": [both(".42", ".7")], "track of a switch that is off": [both(".38", ".3")], "box of a checkbox": ["textSecondary"], "star": ["rating"], "empty star": ["actionDisabled"],
      "line of a toggle button": ["divider"],
    })).toEqual(SHAPES);
  });
  it("and so do bars, tabs, steps, and pages", () => {
    const v = (name: string) => `var(--material-colors-${name})`;
    expect(ratios({
      "quiet tab in an app bar": [inEach("rgb(255 255 255/.6)", "rgb(255 255 255/.6)"), inEach(v("primary"), v("backgroundPaper"))], "number of a step that is open": ["primaryContrastText", "primaryText"], "number of a step to come": ["primaryContrastText", "textDisabled"],
      "page that is open": ["textPrimary", "actionSelected"], "page that is open, outlined and in the color": ["primaryText", tintOf(v("primaryText"), "activated")], "menu of a menubar": ["textSecondary", inEach(v("grey100"), v("grey900"))],
      "dots of shortened breadcrumbs": [inEach(v("grey700"), v("grey100")), inEach(v("grey100"), v("grey700"))], "action of a speed dial": ["textSecondary", "backgroundPaper"],
      "line between steps": [inEach(v("grey400"), v("grey600"))], "dot of a mobile stepper": ["actionDisabled"],
    })).toEqual(NAVIGATION);
  });
});

/** What Material UI has below 4.5:1 for text, light and dark, and we keep. */
const SHOWN_LOW = {
  "Avatar without a color": "1.88 4.07", "TimelineDot without a color": "1.80 1.80", "Alert, filled info": "3.86 4.95", "Alert, filled warning": "3.11 6.84",
  "Chip, filled info": "3.86 7.89", "Chip, filled warning": "3.11 9.16", "Chip, filled error": "4.98 3.68", "Chip, outlined info": "3.86 8.13", "Chip, outlined warning": "3.11 9.64",
};
describe("colors of what shows something", () => {
  /** The text of an element on its own area, over the page: light and dark. */
  const ratioOf = (draw: () => void, tag: string, changes?: MaterialThemeChanges): [number, number] => {
    const variables = variablesOf(cssOf(changes), "material");
    const { color, "background-color": area = "rgb(0 0 0/0)" } = stylesOf(draw, tag, materialTheme(changes));
    return SIDES.map((side) => {
      const page = overlaid(written("var(--material-colors-backgroundDefault)", variables), side, [1, 1, 1]);
      const below = area === "transparent" ? page : overlaid(written(area, variables), side, page);
      return contrast(luminance(overlaid(written(color, variables), side, below)), luminance(below));
    }) as [number, number];
  };
  const text = () => Typography("a");
  const alerts = (severity: AlertProps["severity"]) => (["standard", "outlined", "filled"] as const).map((variant) => [`Alert, ${variant} ${severity}`, () => Alert({ variant, severity }, text), "div"] as const);
  const chips = (color: ChipProps["color"]) => (["filled", "outlined"] as const).map((variant) => [`Chip, ${variant} ${color}`, () => Chip({ label: "a", variant, color }), "span"] as const);

  it("can be read, except for the values of Material UI that are lower", () => {
    const all = [
      ...(["success", "info", "warning", "error"] as const).flatMap(alerts), ...(["default", ...COLOR_NAMES] as const).flatMap(chips),
      ["Avatar without a color", () => Avatar({ contentDescription: "a" }), "span"], ["TimelineDot without a color", () => TimelineDot(), "span"], ["SnackbarContent", () => SnackbarContent({ message: "a" }), "div"],
      ["TableCell", () => TableCell("a"), "td"],
    ] as const;
    const low = all.map(([name, draw, tag]) => [name, ratioOf(draw, tag)] as const).filter(([, ratios]) => Math.min(...ratios) < 4.5);
    expect(Object.fromEntries(low.map(([name, ratios]) => [name, ratios.map((ratio) => ratio.toFixed(2)).join(" ")]))).toEqual(SHOWN_LOW);
  });

  it.each(ACCENTS)("can be read in an app that makes everything %s", (accent) => {
    const colors = { info: accent, primary: accent };
    const low = [...alerts("info"), ...chips("info")].filter(([, draw, tag]) => Math.min(...ratioOf(draw, tag, { colors })) < 4.5).map(([name]) => name);
    expect(low).toEqual([]);
    const own = { container: accent };
    expect(Math.min(...ratioOf(() => Chip({ label: "a", colors: own }), "span"), ...ratioOf(() => Avatar({ contentDescription: "a", colors: own }), "span"), ...ratioOf(() => Alert({ colors: own }, text), "div"))).toBeGreaterThanOrEqual(4.5);
  });

  it("the quiet line of a chosen row can still be read", () => {
    const variables = variablesOf(cssOf(), "material");
    const row = stylesOf(() => ListItemButton({ selected: true }, () => ListItemText("a", { secondary: "b" })), "button")["background-color"];
    for (const side of SIDES) {
      const area = overlaid(written(row, variables), side, overlaid(written("var(--material-colors-backgroundDefault)", variables), side, [1, 1, 1]));
      expect(contrast(luminance(overlaid(written("var(--material-colors-textSecondary)", variables), side, area)), luminance(area))).toBeGreaterThan(4.5);
    }
  });
});

describe("browsers that cannot make a color out of another one", () => {
  const fallback = /@supports not \(color:color\(from red xyz x y z\)\)\{:root,\[data-k-mode\]\{([^{}]*)\}\}/;
  it("get tones for the colors of an app, and nothing where there are none", () => {
    expect(cssOf()).not.toMatch(fallback);
    const rule = fallback.exec(cssOf({ colors: { primary: { light: "teal", dark: (t) => t.colors.info } } }))![1];
    expect(rule).toContain("--material-colors-primary:var(--k-light,color-mix(in srgb,teal 50%,#000)) var(--k-dark,color-mix(in srgb,var(--material-colors-info) 50%,#fff))");
    expect(rule).toContain("--material-colors-primaryContrastText:var(--k-light,#fff) var(--k-dark,#000)");
  });
});

/** What dates, trees, and the data grid have besides, light and dark. All of it is above 4.5:1. */
const DATA = {
  "chosen day": "4.60 10.01", "day in a range": "14.12 8.93", "week number": "5.74 6.59", "chosen item of a tree": "14.76 8.19", "chosen row of a grid": "14.76 11.70", "that row below the pointer": "14.12 9.53",
  "number on the clock": "14.13 9.01", "inner number on the clock": "5.47 5.41",
};
describe("colors of dates, trees, and the data grid", () => {
  it("have the contrast that we know of, on the page and on the highest paper", () => {
    const variables = variablesOf(cssOf(), "material");
    const token = (name: string) => `var(--material-colors-${name})`;
    const [accent, paper] = [token("primaryText"), token("backgroundPaper")];
    const area = `light-dark(${paper}, color-mix(in srgb, ${paper} 95%, rgb(255 255 255/1)))`;
    const row = (light: number, dark: number) => `light-dark(color-mix(in srgb, ${accent} ${light}%, ${area}), color-mix(in srgb, ${accent} ${dark}%, ${area}))`;
    const pairs: Record<keyof typeof DATA, [text: string, below: string]> = {
      "chosen day": [token("primaryContrastText"), token("primary")], "day in a range": [token("textPrimary"), tintOf(accent, "focus")], "week number": [token("textSecondary"), "rgb(0 0 0/0)"],
      "chosen item of a tree": [token("textPrimary"), tintOf(accent, "selected")], "chosen row of a grid": [token("textPrimary"), row(8, 16)], "that row below the pointer": [token("textPrimary"), row(12, 24)],
      "number on the clock": [token("textPrimary"), "light-dark(rgb(0 0 0/.07), rgb(255 255 255/.08))"], "inner number on the clock": [token("textSecondary"), "light-dark(rgb(0 0 0/.07), rgb(255 255 255/.08))"],
    };
    expect(Object.fromEntries(Object.entries(pairs).map(([name, [text, below]]) => [name, SIDES.map((side) => {
      const page = overlaid(written(token("backgroundDefault"), variables), side, [1, 1, 1]);
      const highest = overlaid(`light-dark(rgb(0 0 0/0),rgb(255 255 255/${overlayOf(24)}%))`, side, page);
      return Math.min(...[page, highest].map((paperBelow) => {
        const at = overlaid(written(below, variables), side, paperBelow);
        return contrast(luminance(overlaid(written(text, variables), side, at)), luminance(at));
      })).toFixed(2);
    }).join(" ")]))).toEqual(DATA);
  });
});
