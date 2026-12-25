const UNITS = ["B", "KB", "MB", "GB", "TB"];
const STEP = 1024;

/**
 * "1,5 MB" for "id", "1.5 MB" for "en". One MB is 1024 KB, so a limit of `25 * 1024 * 1024` reads as "25 MB".
 * The unit is not taken from Intl, because its spelling differs between browsers and the server. The space
 * does not break, so the number and unit stay on one line.
 */
export const formatBytes = (bytes: number, locale: string): string => {
  let value = Math.max(0, bytes);
  let unit = 0;
  // Rounded as shown below, so 1023.99 KB becomes "1 MB" and not "1,024 KB".
  const rounded = () => (unit === 0 || value >= 100 ? Math.round(value) : Math.round(value * 10) / 10);
  while (rounded() >= STEP && unit < UNITS.length - 1) {
    value /= STEP;
    unit++;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(rounded())}\u00a0${UNITS[unit]}`;
};
