import { afterEach, describe, expect, it } from "vitest";
import { rememberClipboard, rememberShare, type ClipboardState, type ShareState } from "../src/device/index.ts";
import { createFakeClipboard, createFakeShare } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, show } from "./device-screen.ts";

afterEach(cleanUp);

describe("rememberClipboard", () => {
  let clipboard!: ClipboardState;
  const open = () => show(() => { clipboard = rememberClipboard(); });
  const png = new Blob(["x"], { type: "image/png" });

  it("writes and reads text and pictures", async () => {
    const fake = createFakeClipboard();
    await open();
    expect([await clipboard.writeText("hello"), fake.text, await clipboard.readText()]).toEqual([true, "hello", "hello"]);
    expect([await clipboard.readImage(), clipboard.error]).toEqual([null, null]);
    expect(await clipboard.writeImage(Promise.resolve(png))).toBe(true);
    expect(await clipboard.readImage()).toBe(png);
  });

  it("still copies text on http, but cannot read there", async () => {
    const fake = createFakeClipboard({ legacy: true });
    const box = await open();
    const button = box.appendChild(document.createElement("button"));
    button.focus();
    expect([clipboard.isSupported, await clipboard.writeText("link"), fake.text]).toEqual([true, true, "link"]);
    expect([document.querySelector("textarea"), document.activeElement === button]).toEqual([null, true]);
    expect([await clipboard.readText(), clipboard.error?.kind]).toEqual([null, "unsupported"]);
    expect([await clipboard.writeImage(png), clipboard.error?.kind]).toEqual([false, "unsupported"]);
  });

  it("reports a refusal to read", async () => {
    createFakeClipboard({ permissions: createFakePermissions({ "clipboard-read": "denied" }) });
    await open();
    expect([await clipboard.readText(), clipboard.error?.kind]).toEqual([null, "denied"]);
    expect([await clipboard.readImage(), clipboard.error?.kind]).toEqual([null, "denied"]);
  });
});

describe("rememberShare", () => {
  let sheet!: ShareState;
  const open = () => show(() => { sheet = rememberShare(); });
  const file = new File(["x"], "a.png", { type: "image/png" });

  it("opens the share sheet, and closing it is not an error", async () => {
    const fake = createFakeShare();
    await open();
    expect([sheet.isSupported, sheet.canShare({ files: [file] })]).toEqual([true, true]);
    expect(await sheet.share({ title: "Photo", files: [file] })).toBe("shared");
    fake.cancelNext();
    expect([await sheet.share({ url: "/x" }), sheet.error, fake.shared.length]).toEqual(["cancelled", null, 1]);
  });

  it("copies the full link where there is no share sheet, or where it does not take files", async () => {
    const clipboard = createFakeClipboard();
    createFakeShare({ supported: false });
    await open();
    expect([sheet.isSupported, await sheet.share({ title: "Post", url: "/post/1" })]).toEqual([false, "copied"]);
    expect(clipboard.text).toBe(new URL("/post/1", location.href).href);
    expect(await sheet.share({ text: "only text" })).toBe("copied");
    expect(clipboard.text).toBe("only text");
    createFakeShare({ files: false });
    expect(sheet.canShare({ files: [file] })).toBe(false);
    expect(await sheet.share({ files: [file], url: "https://a.test/" })).toBe("copied");
    expect([await sheet.share({ files: [file] }), sheet.error?.kind]).toEqual(["failed", "unsupported"]);
  });
});
