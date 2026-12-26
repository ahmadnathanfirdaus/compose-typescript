import { mix, widgetCss } from "../../../framework.ts";
import { KEY_DOWN, KEY_TRANSITION, keyRule } from "../../table/key-rule.ts";
import { textRule } from "../../table/table-css.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../../theme/theme.ts";

const color = (name: string) => `var(--k-cal-${name})`;
/** The colors as variables of the calendar, so a day needs no class of its own. */
export const calendarColors = (colors: object = {}): Record<string, string> =>
  Object.fromEntries(Object.entries(colors as Record<string, string | undefined>).flatMap(([name, value]) => (value === undefined ? [] : [[`--k-cal-${name}`, value]])));
const DEFAULTS = calendarColors({
  container: Colors.surface, content: Colors.onSurface, label: Colors.muted, selected: Colors.primary, selectedContent: Colors.onPrimary, edge: Colors.primaryEdge,
  range: Colors.primaryContainer,
});

const hover = mix("currentColor", 9, "transparent");
const CHOSEN = keyRule({ color: color("selected"), contentColor: color("selectedContent"), edge: color("edge") });
/** Today is a key as well, but none in the color of the accent. */
const TODAY = `${keyRule({ color: Colors.key, contentColor: Colors.onSurface, edge: Colors.keyEdge })};border-color:${Colors.outline}`;
/** Where the number is: a little smaller than the area that can be pressed. */
const BOX = "calc(var(--k-cal-key) - 4px)";
const BAND = "[data-k-cal] [data-k-look~=between]";
const [DAY, CHOICE] = ["[data-k-cal] td[data-date]", "[data-k-choices] [role=option]"];
/** A bar below the number. It also says without color which day is today, and stays when that day is chosen. */
const mark = (selector: string) =>
  `${selector}::after{content:"";position:absolute;inset-block-end:calc((var(--k-cal-key) - 34px) / 5 + 2px);inset-inline:0;margin-inline:auto;width:14px;height:2px;border-radius:1px;background:currentColor;forced-color-adjust:none}`;

/** Plain rules rather than classes on every one of the 42 days: the days then only carry what they are. */
export const useCalendarCss = widgetCss("calendar", [
  // Eight keys wide: seven days, and some air around them.
  `[data-k-cal]{${Object.entries(DEFAULTS).map((d) => d.join(":")).join(";")};--k-cal-key:${Sizes.control};--k-cal-day:var(--k-cal-key);color:${color("content")};max-width:calc(8 * var(--k-cal-key) * var(--k-cal-months,1))}`,
  `[data-k-cal=plate]{background:${color("container")};border-radius:${Shapes.medium};padding:${Spacing.small};max-width:calc(8 * var(--k-cal-key) * var(--k-cal-months,1) + 2 * ${Spacing.small})}`,
  "@media (pointer:coarse){[data-k-cal]{--k-cal-key:44px}}",
  "[data-k-cal] table{table-layout:fixed;border-collapse:separate;border-spacing:0}",
  `[data-k-cal] th{height:36px;padding:0;${textRule(Typography.labelSmall)};font-size:min(.8125rem,var(--k-cal-key) * .42);text-align:center;color:${color("label")};overflow:hidden}[data-k-cal] tbody th{vertical-align:top;line-height:var(--k-cal-key)}`,
  // The numbers stay at the top when days are higher, so what is below them has all the room.
  "[data-k-cal] td{position:relative;height:var(--k-cal-day);padding:2px 0 0;text-align:center;vertical-align:top}",
  `${DAY}{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}`,
  // Seven columns leave little room for large text, so it grows with the page, but not into the next day.
  // Days lie flat: forty raised ones would be all that people see. Only today and what is chosen stand out.
  `[data-k-day]{position:relative;display:grid;place-items:center;width:min(${BOX},100%);height:${BOX};margin:0 auto;border:1px solid transparent;background-clip:border-box;border-radius:${Shapes.small};font-size:min(1em,var(--k-cal-key) * .5);font-variant-numeric:tabular-nums;transition:${KEY_TRANSITION}}`,
  `@media (hover:hover){${DAY}:hover>[data-k-day]{background:${hover}}}${DAY}:active>[data-k-day]{background:${mix("currentColor", 16, "transparent")}}`,
  // The ring goes around the number, because the cells touch each other.
  `${DAY}:focus-visible{outline:none}${DAY}:focus-visible>[data-k-day]{outline:2px solid var(--k-ring,CanvasText);outline-offset:2px;z-index:1}`,
  `[data-k-cal] td[data-outside]{color:${color("label")}}`,
  `${DAY}[aria-current=date]>[data-k-day]{${TODAY};font-weight:600}${mark(`${DAY}[aria-current=date]>[data-k-day]`)}`,
  // One band behind the days of a range. It begins and ends in the middle of the chosen ones, and its line is for contrast themes.
  "[data-k-look~=start]::before,[data-k-look~=between]::before,[data-k-look~=end]::before" +
  `{content:"";position:absolute;box-sizing:border-box;inset-block-start:4px;height:calc(${BOX} - 4px);inset-inline:0;background:${color("range")};border-block:2px solid transparent;background-clip:border-box}`,
  "[data-k-look~=start]::before{inset-inline-start:50%}[data-k-look~=end]::before{inset-inline-end:50%}",
  `[data-k-look~=between]:first-of-type::before,[data-k-look~=end]:first-of-type::before{border-start-start-radius:${Shapes.small};border-end-start-radius:${Shapes.small}}`,
  `[data-k-look~=between]:last-of-type::before,[data-k-look~=start]:last-of-type::before{border-start-end-radius:${Shapes.small};border-end-end-radius:${Shapes.small}}`,
  // Not chosen yet, so it is lighter than a range that is.
  `[data-k-look~=preview]::before{background:color-mix(in oklab,${color("range")} 45%,transparent)}`,
  `${BAND}{color:${Colors.onPrimaryContainer}}`,
  `${DAY}[data-k-look~=selected]>[data-k-day]{${CHOSEN};border-color:transparent;font-weight:600}`,
  `${DAY}:is([data-k-look~=selected],[aria-current=date]):active>[data-k-day]{${KEY_DOWN}}`,
  `${DAY}[aria-disabled=true]{cursor:not-allowed}${DAY}[aria-disabled=true]>[data-k-day]{opacity:.45;text-decoration:line-through}` +
    `${DAY}[aria-disabled=true]:not([data-k-look~=selected])>[data-k-day]{background:none;box-shadow:none;translate:none}`,
  // Colors are replaced in this mode, so the chosen day needs one that stays. The days between have lines above and below.
  `@media (forced-colors:active){${DAY}[aria-selected=true]{forced-color-adjust:auto;background:none!important;color:CanvasText!important}` +
    `${DAY}[data-k-look~=selected]>[data-k-day]{forced-color-adjust:none;background:Highlight!important;color:HighlightText!important}${DAY}[aria-current=date]:not([data-k-look~=selected])>[data-k-day]::after{background:CanvasText}}`,
  "[data-k-day-extra]{position:absolute;inset-inline:0;inset-block-end:4px;display:flex;justify-content:center;gap:2px;pointer-events:none}",
  `[data-k-look~=selected]>[data-k-day-extra]{color:${color("selectedContent")}}`,
  // With room below the number, it lies there and not on the key.
  `[data-k-cal][data-k-cal-tall] [data-k-day-extra]{color:inherit}`,
  "[data-k-cal-arrow]:dir(rtl){scale:-1 1}",
  `${CHOICE}{position:relative;min-height:var(--k-cal-key);padding:0;border:1px solid transparent;background:none;background-clip:border-box;border-radius:${Shapes.small};cursor:pointer;touch-action:manipulation;font-variant-numeric:tabular-nums;transition:${KEY_TRANSITION}}`,
  `@media (hover:hover){${CHOICE}:hover{background:${hover}}}${CHOICE}:active{background:${mix("currentColor", 16, "transparent")}}`,
  `${CHOICE}[aria-current]{${TODAY};font-weight:600}${mark(`${CHOICE}[aria-current]`)}`,
  `${CHOICE}[aria-selected=true]{${CHOSEN};border-color:transparent;font-weight:600}${CHOICE}:is([aria-selected=true],[aria-current]):active{${KEY_DOWN}}`,
  `${CHOICE}[aria-disabled=true]{cursor:not-allowed;opacity:.45;background:none;box-shadow:none;translate:none}`,
  `${CHOICE}:focus-visible{outline-offset:1px}`,
]);
