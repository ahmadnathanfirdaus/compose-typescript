import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, Modifier, mutableStateOf, renderComposable, renderToString, type Composition } from "../src/framework.ts";
import { colorProblem } from "../src/qr/code/contrast-check.ts";
import { createQrMatrix } from "../src/qr/code/qr-matrix.ts";
import { qrPath } from "../src/qr/code/qr-path.ts";
import { createQrCodeFile, fitsQrCode, QrCode, QrTextTooLong, type QrCodeProps } from "../src/qr/index.ts";
import { PixelReader } from "../src/qr/reader/pixel-reader.ts";
import { drawPicture } from "./qr-pictures.ts";

let app: Composition | undefined;
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  flushSync();
  return box;
};
const TEXT = "https://example.com/menu";
const code = (props: Partial<QrCodeProps> = {}) => QrCode({ text: TEXT, contentDescription: "The menu", ...props });
const reader = new PixelReader();

/** Turns the squares of a path back into rows. */
const rowsOf = (path: string, side: number): boolean[][] => {
  const rows = Array.from({ length: side }, () => Array<boolean>(side).fill(false));
  for (const [, x, y, width] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) rows[+y].fill(true, +x, +x + +width);
  return rows;
};
const readBack = (rows: boolean[][], options: { scale?: number; degrees?: number; blur?: number } = {}): string | undefined => {
  const { scale = 5, degrees, blur } = options;
  const side = (rows.length + 8) * scale * (degrees ? 1.5 : 1);
  return reader.read(drawPicture([{ modules: rows, scale, degrees }], { width: Math.round(side), height: Math.round(side), blur, noise: 5, ground: 235 }))[0]?.text;
};

describe("QrCode", () => {
  it("is an SVG with a name, the same in exported HTML and in the browser", () => {
    const draw = () => code({ picture: { src: "/logo.svg" }, dots: "rounded" });
    const { html } = renderToString(draw);
    const box = document.createElement("div");
    box.innerHTML = html;
    const drawn = show(draw);
    expect(drawn.firstChild!.isEqualNode(box.firstChild)).toBe(true);
    const svg = drawn.querySelector("svg")!;
    expect([svg.getAttribute("role"), svg.getAttribute("aria-label")]).toEqual(["img", "The menu"]);
    expect(drawn.querySelector("image")!.getAttribute("href")).toBe("/logo.svg");
  });

  it("says what it was given: the path on the page reads back", () => {
    const svg = show(() => code()).querySelector("svg")!;
    const side = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
    const rows = rowsOf(svg.querySelector("path")!.getAttribute("d")!, side);
    expect(readBack(rows)).toBe(TEXT);
    // The border is empty.
    expect(rows.flatMap((row, y) => row.filter((isDark, x) => isDark && (x < 4 || y < 4 || x >= side - 4 || y >= side - 4)))).toEqual([]);
  });

  it("follows its text", () => {
    const text = mutableStateOf("one");
    const box = show(() => code({ text: text.value }));
    const before = box.querySelector("path")!.getAttribute("d");
    text.value = "two";
    flushSync();
    expect(box.querySelector("path")!.getAttribute("d")).not.toBe(before);
  });

  it("takes colors, a border, and a modifier", () => {
    const box = show(() => code({ color: "var(--brand)", backgroundColor: "ivory", quietZone: 1, modifier: Modifier.id("code") }));
    expect([box.querySelector("path")!.getAttribute("fill"), box.querySelector("rect")!.getAttribute("fill"), box.querySelector("svg")!.id]).toEqual(["var(--brand)", "ivory", "code"]);
    const { size } = createQrMatrix(TEXT, "medium");
    expect(box.querySelector("svg")!.getAttribute("viewBox")).toBe(`0 0 ${size + 2} ${size + 2}`);
  });

  it("reads back with a picture in the middle, for short and long text and every size of the picture", () => {
    for (const text of ["1", "OK", TEXT, "x".repeat(150), "x".repeat(1200)]) {
      for (const size of [0.1, 0.2, 0.3]) {
        const { size: side, isDark, hole } = createQrMatrix(text, "high", size);
        // At worst the picture is as dark as the squares.
        const rows = Array.from({ length: side }, (_, y) => Array.from({ length: side }, (__, x) => isDark(x, y) || (Math.abs(x - (side - 1) / 2) < hole / 2 && Math.abs(y - (side - 1) / 2) < hole / 2)));
        expect(hole % 2, `${text.length} ${size}`).toBe(1);
        expect(readBack(rows, { scale: 4, degrees: 7, blur: 1 }), `${text.length} characters, picture ${size}`).toBe(text);
      }
    }
  }, 20_000);

  it("rounds only corners without a neighbor, and closes every piece", () => {
    const matrix = createQrMatrix(TEXT, "medium");
    const [square, rounded] = [qrPath(matrix, "square", 0), qrPath(matrix, "rounded", 0)].map((path) => path.split("z").filter(Boolean));
    expect(rounded).toHaveLength(square.length);
    for (const piece of rounded) {
      let [x, y] = [0, 0];
      for (const [, command, numbers] of piece.replace(/^M\S+ \d+/, "").matchAll(/([hva])([^hva]+)/g)) {
        const values = numbers.trim().split(" ").map(Number);
        if (command === "h") x += values[0];
        else if (command === "v") y += values[0];
        else [x, y] = [x + values.at(-2)!, y + values.at(-1)!];
      }
      expect([Math.abs(x) < 0.001, Math.abs(y) < 0.001], piece).toEqual([true, true]);
    }
    // The outer corner of the large square is round, and the piece below it goes straight on.
    expect(rounded[0].startsWith("M.4 0h")).toBe(true);
  });

  it("explains text that is too long, and tells before", () => {
    const long = "x".repeat(3000);
    expect(() => createQrMatrix(long, "medium")).toThrow(QrTextTooLong);
    expect(() => createQrMatrix(long, "medium")).toThrow("3000 characters");
    expect([fitsQrCode(long), fitsQrCode("x".repeat(2300)), fitsQrCode("x".repeat(2300), "high"), fitsQrCode("")]).toEqual([false, true, false, true]);
  });

  it("knows which colors scanners cannot tell apart", () => {
    const [black, white, orange] = [[0, 0, 0], [255, 255, 255], [255, 122, 26]] as const;
    expect(colorProblem(black, white)).toBeNull();
    expect(colorProblem(orange, white)).toMatch(/contrast of 2\.6:1/);
    expect(colorProblem(white, black)).toMatch(/light on dark/);
  });

  it("warns about them on the page while developing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let color = "";
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      set fillStyle(value: string) { color = value; }, fillRect() {}, getImageData: () => ({ data: color === "#ff7a1a" || color === "rgb(255, 122, 26)" ? [255, 122, 26, 255] : [255, 255, 255, 255] }),
    } as never);
    vi.spyOn(window, "getComputedStyle").mockImplementation((el) => ({ fill: el.getAttribute("fill") }) as unknown as CSSStyleDeclaration);
    show(() => code({ color: "#ff7a1a" }));
    expect(warn.mock.calls[0]?.[0]).toMatch(/2\.6:1/);
  });
});

describe("createQrCodeFile", () => {
  it("gives an SVG with everything in it", async () => {
    const picture = { src: "data:image/png;base64,AAAA" };
    const file = await createQrCodeFile({ text: TEXT, type: "svg", size: 500, color: "#123456", picture });
    const svg = new DOMParser().parseFromString(await file.text(), "image/svg+xml").documentElement;
    expect([file.type, svg.getAttribute("width"), svg.querySelector("path")!.getAttribute("fill"), svg.querySelector("image")!.getAttribute("href")]).toEqual(["image/svg+xml", "500", "#123456", picture.src]);
    expect(svg.querySelector("path")!.getAttribute("d")).toBe(show(() => code({ picture })).querySelector("path")!.getAttribute("d"));
  });

  it("does not let a color out of its attribute", async () => {
    const file = await createQrCodeFile({ text: TEXT, type: "svg", color: '"/><script>alert(1)</script>' });
    expect(await file.text()).not.toContain("<script>");
  });
});
