import { type ErrorMoment, onErrorReport } from "../runtime/error-report.ts";
import { Log } from "./log.ts";

const WHERE: Readonly<Record<ErrorMoment, string>> = {
  compose: "while composing", effect: "in an effect", event: "in an event handler", load: "in load()",
};

/** The ones further out are the same for every error of the page. */
const MAX_NAMES = 6;

let stop: (() => void) | null = null;

/** Sends every error in composables, effects, event handlers, and load() to `Log.e`. Returns a function that ends it. */
export const logErrors = ({ tag = "App" }: { tag?: string } = {}): (() => void) => {
  stop?.(); // a second call must not double every line
  const own = onErrorReport(({ error, during, composables, isHandled }) => {
    const place = composables.length ? `, inside ${composables.slice(0, MAX_NAMES).join(" < ")}` : "";
    Log.e(tag, `Error ${WHERE[during]}${place}${isHandled ? " (something else is shown)" : ""}`, error);
  });
  stop = own;
  return own;
};
