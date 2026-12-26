/** Widths of the screen from which the modifiers of the same name apply. */
export type Breakpoint = "sm" | "md" | "lg" | "xl";
/** A number means px. It is turned into rem, so a page follows the text size that people chose. */
export type Breakpoints = Partial<Record<Breakpoint, number | string>>;

const DEFAULT: Record<Breakpoint, number | string> = { sm: 640, md: 768, lg: 1024, xl: 1280 };
let widths = DEFAULT;

/** Called by createApp(), on the server and in the browser, before anything is composed. */
export const setBreakpoints = (own: Breakpoints = {}): void => {
  const next = { ...DEFAULT, ...own };
  const numbers = Object.values(next).filter((v) => typeof v === "number");
  if (numbers.some((v, i) => v < numbers[i - 1])) throw new Error(`breakpoints have to grow from sm to xl: ${JSON.stringify(next)}`);
  widths = next;
};

/**
 * The media query of a width, for code that has to know: `matchMedia(screenFrom("md")).matches`. To show or style something,
 * use Modifier.md() or visibleIn(): that is CSS, and right in exported HTML too.
 */
export const screenFrom = (name: Breakpoint): string => {
  const width = widths[name];
  return `(min-width:${typeof width === "number" ? `${width / 16}rem` : width})`;
};
