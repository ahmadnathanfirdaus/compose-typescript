import { readContact, type QrContact } from "./contact.ts";
import { readFields } from "./escaped-fields.ts";

/**
 * - not-encrypted: http, so others on the way can read and change the page
 * - has-login:     something before an @, as in https://bank.example@other.example, which goes to other.example
 * - other-letters: letters of other alphabets that may look like those of a known name. `host` shows them as xn--...
 */
export type AddressWarning = "not-encrypted" | "has-login" | "other-letters";

export interface QrAddress {
  type: "url";
  /** Written out in full, and always http or https. */
  url: string;
  /** Where it really goes. Show this before opening it. */
  host: string;
  /** Empty for an ordinary https address. That says nothing about who is behind it. */
  warnings: AddressWarning[];
}
export interface QrWifi {
  type: "wifi";
  name: string;
  /** null for an open network. */
  password: string | null;
  security: "open" | "wep" | "wpa";
  isHidden: boolean;
}
export interface QrEmail {
  type: "email";
  address: string;
  subject: string | null;
  body: string | null;
}
export interface QrPhone {
  type: "phone";
  number: string;
}
export interface QrText {
  type: "text";
}
export type QrContent = (QrAddress | QrWifi | QrContact | QrEmail | QrPhone | QrText) & {
  /** What the code says, unchanged. */
  text: string;
};

const readAddress = (text: string): QrAddress | null => {
  // Only these two. What else a browser would open, such as javascript: and data:, stays text.
  const written = /^www\.[^\s/]+\.[^\s]+$/i.test(text) ? `https://${text}` : text;
  if (!/^https?:\/\/\S+$/i.test(written)) return null;
  let url: URL;
  try {
    url = new URL(written);
  } catch {
    return null;
  }
  const warnings: AddressWarning[] = [];
  if (url.protocol !== "https:") warnings.push("not-encrypted");
  if (url.username || url.password) warnings.push("has-login");
  if (/(^|\.)xn--/.test(url.hostname)) warnings.push("other-letters");
  return { type: "url", url: url.href, host: url.host, warnings };
};

const readWifi = (text: string): QrWifi | null => {
  if (!/^WIFI:/i.test(text)) return null;
  const fields = readFields(text.slice("WIFI:".length));
  // A name in quotes is one that would look like a hexadecimal number otherwise.
  const first = (name: string) => fields.get(name)?.[0].replace(/^"(.*)"$/s, "$1") ?? "";
  const name = first("S");
  if (!name) return null;
  const kind = first("T").toUpperCase();
  const password = first("P") || null;
  const security = kind === "WEP" ? "wep" : (kind && kind !== "NOPASS") || (!kind && password) ? "wpa" : "open";
  return { type: "wifi", name, password: security === "open" ? null : password, security, isHidden: first("H").toLowerCase() === "true" };
};

const readEmail = (text: string): QrEmail | null => {
  if (/^MATMSG:/i.test(text)) {
    const fields = readFields(text.slice("MATMSG:".length));
    const address = fields.get("TO")?.[0];
    return address ? { type: "email", address, subject: fields.get("SUB")?.[0] || null, body: fields.get("BODY")?.[0] || null } : null;
  }
  if (!/^mailto:[^\s@]+@[^\s@]+$/i.test(text)) return null;
  try {
    const { pathname, searchParams } = new URL(text);
    return { type: "email", address: decodeURIComponent(pathname), subject: searchParams.get("subject"), body: searchParams.get("body") };
  } catch {
    return null;
  }
};

const readPhone = (text: string): QrPhone | null => {
  const number = /^tel:([+\d][\d\s().-]{2,})$/i.exec(text)?.[1];
  return number === undefined ? null : { type: "phone", number };
};

/**
 * Says what is in a code, so an app can show it and ask before doing something with it. It never opens or loads anything. Whatever is
 * not one of the known kinds is text.
 */
export const readQrContent = (text: string): QrContent => {
  const trimmed = text.trim();
  return { ...(readAddress(trimmed) ?? readWifi(trimmed) ?? readContact(trimmed) ?? readEmail(trimmed) ?? readPhone(trimmed) ?? { type: "text" }), text };
};
