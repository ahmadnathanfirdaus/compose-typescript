/** Splits "T:WPA;S:Caf\;e;;" at every `;` without a backslash before it. */
export const splitEscaped = (text: string, separator: string): string[] => {
  const parts = [""];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\" && i + 1 < text.length) parts[parts.length - 1] += text[i] + text[++i];
    else if (text[i] === separator) parts.push("");
    else parts[parts.length - 1] += text[i];
  }
  return parts;
};
export const unescaped = (text: string): string => text.replace(/\\(.)/gs, "$1");

/** The fields of WIFI: and MECARD: codes. A name may be there more than once. */
export const readFields = (text: string): Map<string, string[]> => {
  const fields = new Map<string, string[]>();
  for (const part of splitEscaped(text, ";")) {
    const at = part.indexOf(":");
    if (at < 1) continue;
    const name = part.slice(0, at).trim().toUpperCase();
    fields.set(name, [...(fields.get(name) ?? []), unescaped(part.slice(at + 1))]);
  }
  return fields;
};
