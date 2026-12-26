import { createQrMatrix, type ErrorCorrection } from "./qr-matrix.ts";
import { qrPath, type QrDots } from "./qr-path.ts";

export interface QrPicture {
  /** The address of a picture, best a square one. */
  src: string;
  /** Its width, as a part of the width of the code: 0.1 to 0.3. Default: 0.2 */
  size?: number;
}
export interface QrLook {
  /** How much may be dirty or torn off: about 7, 15, 25, or 30%. More makes more and smaller squares. Default: "medium", and always "high" with a picture. */
  errorCorrection?: ErrorCorrection;
  /** The empty border, in squares. Default: 4, which scanners need. Take less only where the page around it has the same color. */
  quietZone?: number;
  /** Of the squares, darker than the background. Default: black. */
  color?: string;
  /** Default: white. */
  backgroundColor?: string;
  /** "rounded" takes the corners off, where squares have no neighbor. Default: "square" */
  dots?: QrDots;
  /** In the middle, for example a logo. The squares below it are left out, and the code gets larger where that is needed to make up for them. */
  picture?: QrPicture;
}

export interface QrLayout {
  /** Width of everything, in squares. */
  side: number;
  path: string;
  hole: number;
  /** Of the picture. */
  place: { x: number; y: number; width: number; height: number };
  colors: { dark: string; light: string };
}
const PICTURE = { default: 0.2, min: 0.1, max: 0.3 };
/** Between the picture and the squares around it. */
const GAP = 0.5;

export const layOut = (text: string, look: QrLook): QrLayout => {
  const { picture, errorCorrection = "medium", quietZone = 4, dots = "square", color = "#000", backgroundColor = "#fff" } = look;
  const share = picture ? Math.min(PICTURE.max, Math.max(PICTURE.min, picture.size ?? PICTURE.default)) : 0;
  const matrix = createQrMatrix(text, picture ? "high" : errorCorrection, share);
  const side = matrix.size + 2 * quietZone;
  const inside = Math.max(0, matrix.hole - 2 * GAP);
  const at = (side - inside) / 2;
  return {
    side, path: qrPath(matrix, dots, quietZone), hole: matrix.hole, place: { x: at, y: at, width: inside, height: inside }, colors: { dark: color, light: backgroundColor },
  };
};
