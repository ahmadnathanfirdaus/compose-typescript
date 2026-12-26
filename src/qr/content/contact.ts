import { readFields, splitEscaped, unescaped } from "./escaped-fields.ts";

export interface QrContact {
  type: "contact";
  name: string;
  organization: string | null;
  phones: string[];
  emails: string[];
  /** As written, without a check. Give it to readQrContent() before making a link of it. */
  websites: string[];
  address: string | null;
}
const orNull = (text: string | undefined): string | null => text?.trim() || null;
const filled = (texts: string[]): string[] => texts.map((text) => text.trim()).filter(Boolean);
/** The parts of a name or an address, in the order people write them. */
const joined = (text: string, separator: string, order?: number[]): string => {
  const parts = splitEscaped(text, separator).map(unescaped);
  return filled(order ? order.map((i) => parts[i] ?? "") : parts).join(" ");
};

const readVCard = (text: string): QrContact => {
  const values = new Map<string, string[]>();
  // A line that starts with a space goes on where the last one ended.
  for (const line of text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/)) {
    const [, name, value] = /^(?:[\w-]+\.)?([\w-]+)(?:;[^:]*)?:(.*)$/.exec(line) ?? [];
    if (name) values.set(name.toUpperCase(), [...(values.get(name.toUpperCase()) ?? []), value]);
  }
  const all = (name: string) => filled((values.get(name) ?? []).map((value) => unescaped(value.replace(/\\n/gi, " "))));
  const [structured, address] = [values.get("N")?.[0] ?? "", values.get("ADR")?.[0]];
  return {
    // Family name, first name, more names, title, and what comes after.
    type: "contact", name: all("FN")[0] ?? joined(structured, ";", [3, 1, 2, 0, 4]), organization: orNull(joined(values.get("ORG")?.[0] ?? "", ";")),
    phones: all("TEL").map((phone) => phone.replace(/^tel:/i, "")), emails: all("EMAIL"), websites: all("URL"), address: address === undefined ? null : orNull(joined(address, ";")),
  };
};

const readMeCard = (text: string): QrContact => {
  const fields = readFields(text);
  const all = (name: string) => filled(fields.get(name) ?? []);
  return {
    // "Lovelace,Ada"
    type: "contact", name: (all("N")[0] ?? "").split(",").reverse().map((part) => part.trim()).filter(Boolean).join(" "),
    organization: orNull(all("ORG")[0]), phones: all("TEL"), emails: all("EMAIL"), websites: all("URL"), address: orNull(all("ADR")[0]),
  };
};

export const readContact = (text: string): QrContact | null => {
  if (/^BEGIN:VCARD\b/i.test(text)) return readVCard(text);
  return /^MECARD:/i.test(text) ? readMeCard(text.slice("MECARD:".length)) : null;
};
