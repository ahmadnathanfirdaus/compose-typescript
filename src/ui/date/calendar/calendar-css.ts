import { widgetCss } from "../../../framework.ts";
import { Colors, Motion } from "../../theme/theme.ts";

const tint = (percent: number) => `color-mix(in srgb, currentColor ${percent}%, transparent)`;

/** Plain rules rather than classes on every one of the 42 days: the days then only carry what they are. */
export const useCalendarCss = widgetCss("calendar", [
  "[data-k-cal]{--k-cal-day:44px}",
  "[data-k-cal] table{table-layout:fixed;border-collapse:separate;border-spacing:0}",
  `[data-k-cal] th{height:36px;padding:0;font-size:.75rem;font-weight:500;text-align:center;color:${Colors.muted};overflow:hidden}`,
  "[data-k-cal] td{position:relative;height:var(--k-cal-day);padding:0;text-align:center}",
  "[data-k-cal] td[data-date]{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}",
  `[data-k-day]{position:relative;display:grid;place-items:center;width:min(40px,100%);height:40px;margin:0 auto;border-radius:999px;font-variant-numeric:tabular-nums;transition:background ${Motion.fast}}`,
  `@media (hover:hover){[data-k-cal] td:hover>[data-k-day]{background:${tint(10)}}}`,
  // The ring goes around the number, because the cells touch each other.
  `[data-k-cal] td:focus-visible{outline:none}[data-k-cal] td:focus-visible>[data-k-day]{outline:2px solid ${Colors.primary};outline-offset:1px}`,
  `[data-k-cal] td[aria-current=date]>[data-k-day]{box-shadow:inset 0 0 0 1px ${Colors.primary};color:${Colors.primary};font-weight:600}`,
  `[data-k-cal] td[data-outside]{color:${Colors.muted}}`,
  "[data-k-cal] td[aria-disabled=true]{cursor:not-allowed;opacity:.4}[data-k-cal] td[aria-disabled=true]>[data-k-day]{text-decoration:line-through;background:none}",
  // One band behind the days of a range. It begins and ends in the middle of the round days.
  "[data-k-look~=start]::before,[data-k-look~=between]::before,[data-k-look~=end]::before" +
  `{content:"";position:absolute;inset-block-start:2px;height:36px;inset-inline:0;background:${Colors.primaryContainer}}`,
  "[data-k-look~=start]::before{inset-inline-start:50%}[data-k-look~=end]::before{inset-inline-end:50%}",
  "[data-k-look~=between]:first-of-type::before,[data-k-look~=end]:first-of-type::before{border-start-start-radius:18px;border-end-start-radius:18px}",
  "[data-k-look~=between]:last-of-type::before,[data-k-look~=start]:last-of-type::before{border-start-end-radius:18px;border-end-end-radius:18px}",
  `[data-k-look~=preview]::before{background:${Colors.surfaceVariant}}`,
  `[data-k-look~=between]{color:${Colors.onPrimaryContainer}}[data-k-look~=preview]{color:inherit}`,
  `[data-k-cal] td[data-k-look~=selected]>[data-k-day]{background:${Colors.primary};color:${Colors.onPrimary};font-weight:600}`,
  // Colors are replaced in this mode, so the chosen day needs one that stays.
  "@media (forced-colors:active){[data-k-cal] td[data-k-look~=selected]>[data-k-day]{forced-color-adjust:none;background:Highlight;color:HighlightText}}",
  "[data-k-day-extra]{position:absolute;inset-inline:0;inset-block-end:4px;display:flex;justify-content:center;gap:2px;pointer-events:none}",
  "[data-k-look~=selected]>[data-k-day-extra]{color:var(--ui-colors-onPrimary)}",
  "[data-k-cal-arrow]:dir(rtl){scale:-1 1}",
  `[data-k-choices] [role=option]{min-height:44px;padding:0;border:0;border-radius:999px;background:none;cursor:pointer;touch-action:manipulation;font-variant-numeric:tabular-nums;transition:background ${Motion.fast}}`,
  `@media (hover:hover){[data-k-choices] [role=option]:hover{background:${tint(10)}}}`,
  `[data-k-choices] [aria-current]{box-shadow:inset 0 0 0 1px ${Colors.primary};color:${Colors.primary}}`,
  `[data-k-choices] [role=option][aria-selected=true]{background:${Colors.primary};color:${Colors.onPrimary};font-weight:600}`,
  "[data-k-choices] [role=option][aria-disabled=true]{cursor:not-allowed;opacity:.4;background:none}",
  "[data-k-choices] [role=option]:focus-visible{outline-offset:-3px}",
]);
