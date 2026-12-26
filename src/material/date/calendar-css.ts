import { widgetCss, type TextStyle } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { Colors, FontWeights, TextStyles, Transitions } from "../theme/theme.ts";
import { darkToneOf, contrastTextOn, tintOf } from "../theme/tones.ts";
import type { DateCalendarDefaults } from "./calendar.ts";

const rule = (css: Record<string, string>): string => Object.entries(css).map((declaration) => declaration.join(":")).join(";");
const text = (style: TextStyle): string => rule(textCss({ style }));
const own = (name: string): string => `var(--m-cal-${name})`;

/** The colors as variables of the calendar, so its 42 days need no classes of their own. */
export const calendarColors = ({ container, content, weekDay, selected, selectedContent, today }: NonNullable<DateCalendarDefaults["colors"]> = {}): Record<string, string> => {
  const variables = {
    content, label: weekDay, today, ...(selected && { on: selected, onText: contrastTextOn(selected), onOver: darkToneOf(selected), over: tintOf(selected, "hover"), band: tintOf(selected, "focus") }),
    ...(selectedContent && { onText: selectedContent }),
  };
  return { ...(container && { "background-color": container }), ...Object.fromEntries(Object.entries(variables).flatMap(([name, value]) => (value === undefined ? [] : [[`--m-cal-${name}`, value]]))) };
};
const DEFAULTS: Record<string, string> = {
  content: Colors.textPrimary, label: Colors.textSecondary, today: Colors.textSecondary, on: Colors.primary, onText: Colors.primaryContrastText, onOver: Colors.primaryDark,
  over: tintOf(Colors.primaryText, "hover"), band: tintOf(Colors.primaryText, "focus"),
};

const CALENDAR = "[data-m-cal]";
const [DAY, CHOICE] = [`${CALENDAR} td[data-date]`, `${CALENDAR} [role=option]`];
const CHOSEN = `${DAY}[data-k-look~=selected]`;
const NUMBER = ">[data-k-day]";
const BAND = [`[data-k-look~=start]`, `[data-k-look~=between]`, `[data-k-look~=end]`].map((look) => `${DAY}${look}::before`).join(",");
/** Days of these kinds at the edge of a week, and next to an empty cell, where the month begins or ends. */
const edges = (looks: readonly string[], place: string, before: string, after = ""): string =>
  looks.flatMap((look) => [`${DAY}[data-k-look~=${look}]${place}::before`, `${CALENDAR} ${before}td[data-date][data-k-look~=${look}]${after}::before`]).join(",");

/** Plain rules rather than classes on every day. All of them are in the lowest layer, so a modifier for a part always wins. */
export const useCalendarCss = widgetCss("material-calendar", [
  `${CALENDAR}{${Object.entries(DEFAULTS).map(([name, value]) => `--m-cal-${name}:${value}`).join(";")};color:${own("content")}}`,
  // Seven columns of 40px. A column with week numbers comes on top of that.
  `${CALENDAR} table{width:280px;max-width:100%;margin:0 auto;border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums;${text(TextStyles.caption)}}${CALENDAR} table:has(>tbody th){width:312px}`,
  `${CALENDAR} th{height:41px;padding:0;font-weight:inherit;color:${own("label")}}${CALENDAR} tbody th{height:auto;color:${Colors.textSecondary}}`,
  `${CALENDAR} td{height:var(--k-cal-day,38px);padding:1px 0}${CALENDAR}[data-k-cal-tall] :is(td,tbody th){vertical-align:top}${CALENDAR}[data-k-cal-tall] tbody th{line-height:38px}`,
  `[data-m-cal] [data-k-day]{position:relative;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:min(36px,100%);height:36px;margin:0 auto;border-radius:18px;line-height:1;transition:background-color ${Transitions.short} ${Transitions.easeInOut}}`,
  `@media (hover:hover){${DAY}:not([aria-disabled=true]):hover${NUMBER}{background-color:${own("over")}}}`,
  // The ring goes around the number, because the cells touch each other.
  `${DAY}:focus-visible{outline:none}${DAY}:focus-visible${NUMBER}{background-color:${own("band")};outline:2px solid var(--k-ring,CanvasText);outline-offset:1px;z-index:1}`,
  `${CALENDAR} td[data-outside]{color:${Colors.textSecondary}}${DAY}[aria-disabled=true]{color:${Colors.textDisabled};cursor:default}`,
  `${DAY}[aria-current=date]${NUMBER}{border:1px solid ${own("today")}}`,
  `${CHOSEN}${NUMBER}{background-color:${own("on")};color:${own("onText")};border:0;font-weight:${FontWeights.medium}}`,
  `@media (hover:hover){${CHOSEN}:not([aria-disabled=true]):hover${NUMBER}{background-color:${own("onOver")}}}${CHOSEN}:focus-visible${NUMBER}{background-color:${own("onOver")}}${CHOSEN}[aria-disabled=true]${NUMBER}{opacity:.6}`,
  // One band behind the days of a range. It begins and ends in the middle of the chosen ones, and is round where a week ends.
  `${BAND}{content:"";position:absolute;inset:1px 0 auto;height:36px;background-color:${own("band")}}`,
  `${DAY}[data-k-look~=start]::before{inset-inline-start:50%}${DAY}[data-k-look~=end]::before{inset-inline-end:50%}`,
  `${edges(["between", "end"], ":first-of-type", "td:not([data-date])+")}{border-start-start-radius:18px;border-end-start-radius:18px}`,
  `${edges(["between", "start"], ":last-of-type", "", ":has(+td:not([data-date]))")}{border-start-end-radius:18px;border-end-end-radius:18px}`,
  // Not chosen yet.
  `${DAY}[data-k-look~=preview]::before{background-color:transparent;border-block:1px dashed ${Colors.textSecondary}}`,
  "[data-m-cal] [data-k-day-extra]{position:absolute;inset-inline:0;inset-block-end:5px;display:flex;justify-content:center;gap:2px;line-height:.5;pointer-events:none}",
  `[data-m-cal]:not([data-k-cal-tall]) [data-k-look~=selected]>[data-k-day-extra]{color:${own("onText")}}`,
  // The weeks of another month come in from the side where that month is.
  "@keyframes m-cal-weeks{from{transform:translateX(calc(var(--m-cal-from)*100%))}}",
  `[data-m-cal=moves][data-k-came-from] tbody{--m-cal-from:1;animation:m-cal-weeks ${Transitions.complex} cubic-bezier(.35,.8,.4,1)}[data-m-cal=moves][data-k-came-from=previous] tbody,[data-m-cal=moves][data-k-came-from=next]:dir(rtl) tbody{--m-cal-from:-1}`,
  "[data-m-cal=moves][data-k-came-from=previous]:dir(rtl) tbody{--m-cal-from:1}[data-m-cal-arrow]:dir(rtl){scale:-1 1}",
  `[data-m-cal-switch]{background-color:transparent}@media (hover:hover){:enabled:hover>[data-m-cal-switch]{background-color:${Colors.actionHover}}}`,
  `${CALENDAR} [data-k-choices]{gap:12px 0;padding:6px 0;scrollbar-width:thin;box-sizing:border-box}`,
  `${CHOICE}{justify-self:center;width:72px;max-width:100%;height:36px;border-radius:18px;color:inherit;font:inherit;letter-spacing:inherit;font-variant-numeric:tabular-nums}`,
  `@media (hover:hover){${CHOICE}:not([aria-disabled=true]):hover{background-color:${Colors.actionHover}}}${CHOICE}:focus-visible{background-color:${Colors.actionFocus}}${CHOICE}[aria-disabled=true]{color:${Colors.textDisabled};cursor:default}`,
  `${CHOICE}[aria-selected=true]{background-color:${own("on")};color:${own("onText")}}${CHOICE}[aria-selected=true]:is(:hover,:focus-visible){background-color:${own("onOver")}}`,
  // Contrast themes replace every background, so what is chosen needs one that stays, and the days between have lines above and below.
  `@media (forced-colors:active){${DAY}[aria-selected=true]{forced-color-adjust:auto;background:none!important;color:CanvasText!important}${CHOSEN}${NUMBER},${CHOICE}[aria-selected=true]{forced-color-adjust:none;background:Highlight!important;color:HighlightText!important}` +
    `${DAY}[data-k-look~=between]::before{border-block:1px solid CanvasText}}`,
]);

