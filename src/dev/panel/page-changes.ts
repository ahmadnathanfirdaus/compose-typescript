import { setColorMode, type ColorMode } from "../../style/color-mode.ts";
import { themeChoices } from "../../style/theme/theme-choices.ts";
import { readSaved, save, type PageChanges } from "./saved.ts";

export const colorMode = (): ColorMode => {
  const { theme } = document.documentElement.dataset;
  return theme === "light" || theme === "dark" ? theme : "system";
};
/** The same as a switch of the app does, so the app follows and remembers it. */
export const changeColorMode: (mode: ColorMode) => void = setColorMode;

/** What was there before, so it can come back. */
const before = new Map<string, string>();
const setStyle = (name: string, value: string | null): void => {
  const { style } = document.documentElement;
  if (value !== null) {
    if (!before.has(name)) before.set(name, style.getPropertyValue(name));
    if (style.getPropertyValue(name) !== value) style.setProperty(name, value);
  } else if (before.has(name)) {
    style.setProperty(name, before.get(name)!);
    before.delete(name);
  }
};
let directionBefore: string | null | undefined;
const setDirection = (isRightToLeft: boolean): void => {
  const root = document.documentElement;
  if (isRightToLeft) {
    if (directionBefore === undefined) directionBefore = root.getAttribute("dir");
    if (root.dir !== "rtl") root.dir = "rtl";
  } else if (directionBefore !== undefined) {
    if (directionBefore === null) root.removeAttribute("dir");
    else root.setAttribute("dir", directionBefore);
    directionBefore = undefined;
  }
};

/** Puts the choices of the panel onto the page. Kept for this tab, so they are still there after a reload. */
export const applyPageChanges = (): void => {
  const { text, isRightToLeft = false, choices = {} } = readSaved().page;
  setStyle("font-size", text ? `${text}%` : null);
  setDirection(isRightToLeft);
  const wanted = new Map<string, string>();
  for (const { theme, name, options } of themeChoices()) {
    for (const [variable, value] of options[choices[`${theme}:${name}`]]?.() ?? []) wanted.set(variable, value);
  }
  for (const variable of [...before.keys()]) if (variable.startsWith("--") && !wanted.has(variable)) setStyle(variable, null);
  for (const [variable, value] of wanted) setStyle(variable, value);
};
export const changePage = (changes: PageChanges): void => {
  const page = { ...readSaved().page, ...changes };
  for (const name of Object.keys(page) as (keyof PageChanges)[]) if (!page[name]) delete page[name];
  save({ page });
  applyPageChanges();
};
