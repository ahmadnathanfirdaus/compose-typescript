import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf, type State } from "../runtime/state.ts";
import { plusDays, type LocalDate } from "./local-date.ts";
import { localDateTime } from "./local-date-time.ts";
import { systemTimeZone, todayIn, toInstant } from "./time-zone.ts";

/**
 * The date of today, also after midnight. null in exported HTML and in the first composition, because the page may
 * have been built on another day. Leave room for what depends on it.
 */
export const rememberToday = (timeZone?: string): State<LocalDate | null> => {
  const today = remember(() => mutableStateOf<LocalDate | null>(null));
  DisposableEffect(timeZone, () => {
    const zone = timeZone ?? systemTimeZone();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      clearTimeout(timer);
      const date = (today.value = todayIn(zone));
      const midnight = toInstant(localDateTime(plusDays(date, 1), "00:00"), zone).getTime();
      timer = setTimeout(update, Math.max(1000, midnight - Date.now()));
    };
    update();
    // Timers stand still while a computer sleeps.
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  });
  return today;
};

/** false in exported HTML and in the first composition, which have to be the same. */
export const rememberMounted = (): State<boolean> => {
  const mounted = remember(() => mutableStateOf(false));
  DisposableEffect(mounted, () => { mounted.value = true; });
  return mounted;
};
