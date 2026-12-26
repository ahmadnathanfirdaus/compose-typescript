/**
 * How large the picture is that the library looks at, in turns: most codes show in the first one, small and distant ones in the
 * second, and blurred ones in the third. What one size misses, another often finds.
 */
const SIDES = [1280, 1920, 900];
/** A phone that needs longer than this for a size does not try it again. */
const TOO_SLOW_MILLIS = 150;

export class ScanSizes {
  private sides = SIDES;
  private turn = 0;

  next(): number { return this.sides[this.turn++ % this.sides.length]; }
  took(side: number, millis: number): void {
    if (millis > TOO_SLOW_MILLIS && this.sides.length > 1) this.sides = this.sides.filter((s) => s < side || s === Math.min(...this.sides));
  }
}
