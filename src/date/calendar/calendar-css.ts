import { widgetCss } from "../../style/css-registry.ts";

/** Nothing about its look, and without any weight, so whatever a design system says is stronger. */
export const useCalendarCss = widgetCss("date-calendar", [
  ":where([data-k-cal]) :where(table){table-layout:fixed}:where([data-k-cal]) :where(th,td){text-align:center}",
  ":where([data-k-cal]) :where(td){position:relative;height:var(--k-cal-day,auto)}",
  ":where([data-k-cal]) :where(td[data-date]){cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}",
  ":where([data-k-cal]) :where(td[aria-disabled=true]){cursor:not-allowed}",
  ":where([data-k-choices]) :where([role=option]){border:0;padding:0;background:none;cursor:pointer;touch-action:manipulation}:where([data-k-choices]) :where([aria-disabled=true]){cursor:not-allowed}",
]);
