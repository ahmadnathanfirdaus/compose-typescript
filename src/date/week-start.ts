import type { Weekday } from "./local-date.ts";

interface WeekInfo {
  firstDay: number;
}
interface LocaleWithWeek extends Intl.Locale {
  getWeekInfo?: () => WeekInfo;
  weekInfo?: WeekInfo;
}

// Regions, for browsers that do not tell. It is Monday in all the others.
const SUNDAY = "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const SATURDAY = "AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";

export const fallbackFirstDay = (region: string | undefined): Weekday =>
  region && SUNDAY.includes(region) ? 7 : region && SATURDAY.includes(region) ? 6 : region === "MV" ? 5 : 1;

const known = new Map<string, Weekday>();
/** The day a week starts with where that language is spoken: 7 (Sunday) for "en-US", 1 (Monday) for "de". */
export const firstDayOfWeek = (locale: string): Weekday => {
  let first = known.get(locale);
  if (!first) {
    const info = new Intl.Locale(locale) as LocaleWithWeek;
    first = ((info.getWeekInfo?.() ?? info.weekInfo)?.firstDay as Weekday | undefined) ?? fallbackFirstDay(info.maximize().region);
    known.set(locale, first);
  }
  return first;
};
