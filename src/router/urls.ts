/** The site can live in a subfolder through the Vite `base` option, e.g. "/repo-name/". */
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, "");

export const withBase = (path: string): string => `${BASE}${path}`;
export const stripBase = (pathname: string): string =>
  BASE && (pathname === BASE || pathname.startsWith(`${BASE}/`)) ? pathname.slice(BASE.length) || "/" : pathname;

/** Browsers skip spaces and control characters at the start of an address, and tabs and line breaks anywhere in it. */
export const isScriptAddress = (href: string): boolean => /^javascript:/i.test(href.replace(/[\u0000-\u0020]/g, ""));

/** URL of a file in the public folder, e.g. publicUrl("/images/logo.svg"). */
export const publicUrl = withBase;
