import type { CookieOptions, Cookies } from "../router/page.ts";

const NAME = /^[\w!#$%&'*.^`|~+-]+$/;

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value; // set by someone else, in another way
  }
};

const parse = (header: string): Map<string, string> => {
  const cookies = new Map<string, string>();
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    const name = part.slice(0, at).trim();
    // The first one is the most specific, as browsers sort them by path.
    if (at > 0 && !cookies.has(name)) cookies.set(name, decode(part.slice(at + 1).trim().replace(/^"(.*)"$/, "$1")));
  }
  return cookies;
};

const serialize = (name: string, value: string, isHttps: boolean, options: CookieOptions): string => {
  if (!NAME.test(name)) throw new Error(`Invalid cookie name: ${name}`);
  const { maxAgeSeconds, path = "/", domain, httpOnly = true, secure = isHttps, sameSite = "lax" } = options;
  if (/[;\r\n]/.test(`${path}${domain ?? ""}`)) throw new Error(`Invalid path or domain for the cookie ${name}`);
  return [
    `${name}=${encodeURIComponent(value)}`, `Path=${path}`,
    domain && `Domain=${domain}`, maxAgeSeconds !== undefined && `Max-Age=${Math.floor(maxAgeSeconds)}`,
    httpOnly && "HttpOnly", secure && "Secure", `SameSite=${sameSite[0].toUpperCase()}${sameSite.slice(1)}`,
  ].filter(Boolean).join("; ");
};

/** Cookies of one request, and the ones to send back with it. */
export class RequestCookies implements Cookies {
  private readonly values: Map<string, string>;
  private readonly isHttps: boolean;
  private readonly changes = new Map<string, string>();
  private isSent = false;

  constructor(request: Request) {
    this.values = parse(request.headers.get("cookie") ?? "");
    this.isHttps = new URL(request.url).protocol === "https:";
  }

  get(name: string): string | null {
    return this.values.get(name) ?? null;
  }
  set(name: string, value: string, options: CookieOptions = {}): void {
    if (this.isSent) throw new Error(`The cookie ${name} is too late: a page with streaming has already sent its headers.`);
    this.changes.set(`${name};${options.path ?? "/"};${options.domain ?? ""}`, serialize(name, value, this.isHttps, options));
    this.values.set(name, value);
  }
  delete(name: string, options: Pick<CookieOptions, "path" | "domain"> = {}): void {
    this.set(name, "", { ...options, maxAgeSeconds: 0 });
    this.values.delete(name);
  }

  get hasChanges(): boolean {
    return this.changes.size > 0;
  }
  writeTo(headers: Headers): void {
    this.isSent = true;
    for (const cookie of this.changes.values()) headers.append("Set-Cookie", cookie);
  }
}
