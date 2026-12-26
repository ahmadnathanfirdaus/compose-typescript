import { BasicButton, Element, Modifier, type ModifierChain } from "../../framework.ts";
import { BasicTimeInput, type TimePickerScope } from "../../date/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shape } from "../theme/theme.ts";
import { variantModifier } from "../typography/typography.ts";

/** What is above the calendar or the clock in a dialog: what it is for, and what is chosen, in large letters. `quiet` is for what is not worked on now. */
export interface PickersToolbarDefaults extends Look<"container" | "content" | "quiet" | "title", "title" | "content" | "digits" | "ampmButton"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { pickersToolbar: PickersToolbarDefaults }
}

/** Internal: the toolbar with its title. */
export const PickersToolbar = (title: string, own: PickersToolbarDefaults | undefined, content: (p: PickersToolbarDefaults) => void, side = 24): void => {
  const p = lookFor("pickersToolbar", own ?? {});
  const { colors = {}, parts = {} } = p;
  const m = Modifier.css({ display: "flex", "flex-direction": "column", "align-items": "flex-start", width: "100%", "box-sizing": "border-box", padding: `16px ${side}px`, ...(colors.container && { "background-color": colors.container }) }).color(colors.content ?? Colors.textPrimary);
  Element("div", { modifier: m.attr("data-m-picker-toolbar", "").overrideWith(lookModifier(p)) }, () => {
    Element("span", { modifier: variantModifier("overline").color(colors.title ?? Colors.textSecondary).overrideWith(parts.title), text: title });
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", "justify-content": "space-between", width: "100%", gap: "8px", "flex-wrap": "wrap" }).overrideWith(parts.content) }, () => content(p));
  });
};

/** Internal: a date in large letters, which is read aloud when it changes. */
export const ToolbarDate = (text: string): void => Element("span", { modifier: variantModifier("h4").attr("aria-live", "polite"), text });

/** Internal: the hours and the minutes, to type or to choose what the clock shows, with AM and PM next to them. For inside of a BasicTimePicker. */
export const ToolbarTime = (time: TimePickerScope, { colors = {}, parts = {} }: PickersToolbarDefaults, isShown = true): void => {
  const [loud, quiet] = [colors.content ?? Colors.textPrimary, colors.quiet ?? Colors.textSecondary];
  const digits = (part: "hour" | "minute") => {
    const m = variantModifier("h3").css({ width: "1.13em", height: "56px", "box-sizing": "border-box", border: "0", padding: "0", margin: "0", "text-align": "center", "background-color": "transparent", "border-radius": Shape.borderRadius, "font-variant-numeric": "tabular-nums" });
    BasicTimeInput({ part, modifier: m.color(isShown && time.part === part ? loud : quiet).overrideWith(parts.digits) });
  };
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", direction: "ltr" }) }, () => {
    digits("hour");
    Element("span", { modifier: variantModifier("h3").css({ margin: "0 4px 0 2px" }).color(quiet).attr("aria-hidden", "true"), text: ":" });
    digits("minute");
    if (!time.isHour12) return;
    Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", "margin-inline-start": "12px" }).attrs({ role: "group", "aria-label": time.labels.dayPeriod }) }, () => {
      for (const isPm of [false, true]) Period(time, isPm, time.isPm === isPm ? loud : quiet, parts.ampmButton);
    });
  });
};
const Period = (time: TimePickerScope, isPm: boolean, color: string, own: ModifierChain | undefined): void => {
  const look = variantModifier("subtitle2").css({ "font-size": "17px", padding: "0", "min-width": "16px", "background-color": "transparent", "border-radius": Shape.borderRadius, cursor: "pointer" }).color(color);
  BasicButton({ enabled: time.enabled, onClick: () => time.setPm(isPm), modifier: look.attr("aria-pressed", String(time.isPm === isPm)).overrideWith(own) }, () => Element("span", { text: time.dayPeriods[isPm ? 1 : 0] }));
};
