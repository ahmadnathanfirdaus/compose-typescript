import { describe, expect, it } from "vitest";
import { readQrContent } from "../src/qr/index.ts";

const kindOf = (text: string) => readQrContent(text).type;

describe("readQrContent", () => {
  it("shows where an address really goes", () => {
    expect(readQrContent("https://Example.com:8443/menu?a=1#top")).toEqual({
      type: "url", url: "https://example.com:8443/menu?a=1#top", host: "example.com:8443", warnings: [], text: "https://Example.com:8443/menu?a=1#top",
    });
    expect(readQrContent("http://example.com")).toMatchObject({ host: "example.com", warnings: ["not-encrypted"] });
    expect(readQrContent("https://bank.example@other.example/login")).toMatchObject({ host: "other.example", warnings: ["has-login"] });
    // The first letter is Cyrillic.
    expect(readQrContent("https://аpple.com/")).toMatchObject({ host: "xn--pple-43d.com", warnings: ["other-letters"] });
    expect(readQrContent("  www.example.com/a ")).toMatchObject({ type: "url", url: "https://www.example.com/a" });
  });

  it.each(["javascript:alert(1)", "JAVASCRIPT://example.com/%0aalert(1)", "data:text/html,<b>x</b>", "file:///etc/passwd", "intent://x#Intent;end", "https://", "https://exa mple.com", "see https://example.com", "", "12345"])(
    "takes %j as text, never as an address", (text) => expect(readQrContent(text)).toEqual({ type: "text", text }));

  it("reads wifi, with everything that may be in a name or a password", () => {
    expect(readQrContent("WIFI:T:WPA;S:Caf\\;e \\\"Nord\\\";P:a\\:b\\\\c\\,d;H:true;;")).toMatchObject({ type: "wifi", name: 'Caf;e "Nord"', password: "a:b\\c,d", security: "wpa", isHidden: true });
    expect(readQrContent('WIFI:S:"ABCD";T:nopass;;')).toMatchObject({ name: "ABCD", password: null, security: "open", isHidden: false });
    expect(readQrContent("WIFI:S:Home;P:secret;;")).toMatchObject({ security: "wpa", password: "secret" });
    expect(readQrContent("WIFI:T:WEP;S:Old;P:12345;;")).toMatchObject({ security: "wep" });
    expect(kindOf("WIFI:T:WPA;P:secret;;")).toBe("text");
  });

  it("reads contacts of both kinds", () => {
    const card = ["BEGIN:VCARD", "VERSION:3.0", "N:Lovelace;Ada;;Countess;", "FN:Ada Lovelace", "ORG:Analytical\\, Ltd;Research", "item1.TEL;TYPE=CELL:+44 20 1234", "TEL:tel:+44 1", "EMAIL;TYPE=INTERNET:ada@exam", " ple.com", "URL:https://example.com", "ADR;TYPE=WORK:;;1 Main St;London;;N1;UK", "END:VCARD"].join("\r\n");
    expect(readQrContent(card)).toMatchObject({
      type: "contact", name: "Ada Lovelace", organization: "Analytical, Ltd Research", phones: ["+44 20 1234", "+44 1"], emails: ["ada@example.com"], websites: ["https://example.com"], address: "1 Main St London N1 UK",
    });
    expect(readQrContent("BEGIN:VCARD\nN:Lovelace;Ada;;Countess;\nEND:VCARD")).toMatchObject({ name: "Countess Ada Lovelace", organization: null, phones: [], address: null });
    expect(readQrContent("MECARD:N:Lovelace,Ada;TEL:+4420;EMAIL:ada@example.com;;")).toMatchObject({ type: "contact", name: "Ada Lovelace", phones: ["+4420"], emails: ["ada@example.com"] });
  });

  it("reads mail and phone numbers", () => {
    expect(readQrContent("mailto:ada@example.com?subject=Hello%20you&body=Hi")).toMatchObject({ type: "email", address: "ada@example.com", subject: "Hello you", body: "Hi" });
    expect(readQrContent("MATMSG:TO:ada@example.com;SUB:Hello;BODY:Hi\\; you;;")).toMatchObject({ address: "ada@example.com", subject: "Hello", body: "Hi; you" });
    expect(readQrContent("tel:+62 21 555-0100")).toMatchObject({ type: "phone", number: "+62 21 555-0100" });
    expect([kindOf("tel:*21*123#"), kindOf("mailto:nobody")]).toEqual(["text", "text"]);
  });

  it("does not hang on long text", () => {
    const before = performance.now();
    for (const text of ["MECARD:" + "\\".repeat(2900), "BEGIN:VCARD\n" + "a;".repeat(1400), "https://" + "a.".repeat(1400), "www." + ".a".repeat(1400), "tel:" + "1 ".repeat(1400) + "x", "mailto:" + "a@".repeat(1400)]) readQrContent(text);
    expect(performance.now() - before).toBeLessThan(200);
  });
});
