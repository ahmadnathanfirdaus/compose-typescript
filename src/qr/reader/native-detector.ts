import type { CodeCorners, CodeFormat, DetectedCode } from "../types.ts";

interface NativeCode {
  rawValue: string;
  format: string;
  cornerPoints: readonly { x: number; y: number }[];
}
interface NativeDetector {
  detect(source: ImageBitmapSource): Promise<NativeCode[]>;
}
/** TypeScript does not know it, because it is not in every browser. */
interface NativeDetectorClass {
  new (options: { formats: readonly string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}
const detectorClass = () => (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;

/** The code for "OK". Every number is a row, with one bit for every square. */
const TEST_ROWS = [
  2086783, 1071937, 1530717, 1525341, 1531229, 1065793, 2086271, 2816, 1309079, 671061, 1898718, 786956, 250957, 7979, 2087408, 1073083, 1529709,
  1531676, 1526855, 1065174, 2086414,
];
const TEST_TEXT = "OK";
const SQUARE = 8;
const BORDER = 4;
/** Android may have to load its model first. Some versions never answer. */
const TEST_MILLIS = 2500;

const drawTest = (): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  const size = TEST_ROWS.length;
  canvas.width = canvas.height = (size + 2 * BORDER) * SQUARE;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  TEST_ROWS.forEach((row, y) => {
    for (let x = 0; x < size; x++) if ((row >> (size - 1 - x)) & 1) context.fillRect((x + BORDER) * SQUARE, (y + BORDER) * SQUARE, SQUARE, SQUARE);
  });
  return canvas;
};

const inTime = <T>(work: Promise<T>, millis: number): Promise<T> => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new DOMException("No answer", "TimeoutError")), millis);
  work.then(resolve, reject).finally(() => clearTimeout(timer));
});

/** Some browsers have BarcodeDetector and list the format, and then find nothing. So it has to read one code first. */
const canReadQr = async (Detector: NativeDetectorClass): Promise<boolean> => {
  try {
    const found = await inTime(new Detector({ formats: ["qr_code"] }).detect(drawTest()), TEST_MILLIS);
    return found.some(({ rawValue }) => rawValue === TEST_TEXT);
  } catch {
    return false;
  }
};

let known: Promise<CodeFormat[]> | null = null;
const findFormats = async (): Promise<CodeFormat[]> => {
  const Detector = detectorClass();
  if (!Detector) return [];
  const listed = await Detector.getSupportedFormats().catch(() => []) as CodeFormat[];
  return listed.includes("qr_code") && !(await canReadQr(Detector)) ? listed.filter((format) => format !== "qr_code") : listed;
};
/** What this browser reads by itself. Found out once for each visit. */
export const nativeFormats = (): Promise<CodeFormat[]> => (known ??= findFormats());
/** For tests, which change the browser. */
export const forgetNativeFormats = (): void => { known = null; };

export const createNativeDetector = (formats: readonly CodeFormat[]): ((source: ImageBitmapSource) => Promise<DetectedCode[]>) => {
  const detector = new (detectorClass()!)({ formats });
  return async (source) => (await detector.detect(source)).filter(({ rawValue }) => rawValue !== "").map(({ rawValue, format, cornerPoints }) => ({
    text: rawValue, format: format as CodeFormat, corners: cornerPoints.map(({ x, y }) => ({ x, y })) as unknown as CodeCorners,
  }));
};
