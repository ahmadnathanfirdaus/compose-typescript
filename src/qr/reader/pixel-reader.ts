import { _QRScanner as QrDecoder, type FinderPoints } from "qr/decode.js";
import type { CodeCorners, CodePoint, DetectedCode } from "../types.ts";
import { straighten } from "./straighten.ts";

/** Four numbers for every pixel, as in ImageData. */
export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
/** How often the decoder tries again with another guess, and how long at most. It runs in a worker, so a page does not feel it. */
const PATIENCE = { effort: 8, timeLimit: 30 };
/** From what is most likely right to what helps with blurred pictures. */
const TRUST = [1, 0.7, 1.4];

interface Sight {
  points: FinderPoints;
  text: string | null;
}

/** The decoder with its memory, which is kept for pictures of the same size. */
class Decoder {
  private decoder: QrDecoder | null = null;
  private room = { width: 0, height: 0 };
  private seen: Sight[] = [];

  read(pixels: Pixels): Sight[] {
    const { width, height } = pixels;
    if (!this.decoder || width > this.room.width || height > this.room.height) {
      this.room = { width: Math.max(width, this.room.width), height: Math.max(height, this.room.height) };
      this.decoder = new QrDecoder({
        maxSize: this.room, ...PATIENCE,
        pointsOnDetect: (points, result) => this.seen.push({ points, text: typeof result === "string" ? result : null }),
      });
    }
    this.seen = [];
    this.decoder.addImage(pixels, "RGBA");
    this.decoder.decode(true);
    return this.seen;
  }
}

/** Finds QR codes in pixels. Without anything of the browser, so it runs in a worker, on the page, and in tests. */
export class PixelReader {
  private readonly whole = new Decoder();
  private readonly straight = new Decoder();

  /** Every code in the picture. Empty when there is none. */
  read(pixels: Pixels): DetectedCode[] {
    const seen = this.whole.read(pixels);
    const found = seen.flatMap(({ points, text }) => (text === null ? [] : [codeOf(text, points.bounds)]));
    if (found.length) return found;
    // Three marks without a readable code between them: most likely it was held at an angle.
    const missed = seen.find(({ text }) => text === null);
    return missed ? this.readTilted(pixels, missed.points) : [];
  }

  private readTilted(pixels: Pixels, points: FinderPoints): DetectedCode[] {
    for (const trust of TRUST) {
      const { pixels: straight, toOriginal } = straighten(pixels, points, trust);
      const hit = this.straight.read(straight).find(({ text }) => text !== null);
      if (hit) return [codeOf(hit.text!, hit.points.bounds.map(toOriginal))];
    }
    return [];
  }
}

const codeOf = (text: string, corners: readonly CodePoint[]): DetectedCode =>
  ({ text, format: "qr_code", corners: corners.map(({ x, y }) => ({ x, y })) as unknown as CodeCorners });
