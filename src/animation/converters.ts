/** Lets a value be animated as a few separate numbers. */
export interface TwoWayConverter<T> {
  convertToVector(value: T): number[];
  convertFromVector(vector: number[]): T;
  /** Called before an animation starts from rest, for converters that remember earlier values. */
  reset?(): void;
}

export const FloatConverter: TwoWayConverter<number> = {
  convertToVector: (value) => [value],
  convertFromVector: ([value]) => value,
};
/** Rounds while moving. */
export const IntConverter: TwoWayConverter<number> = {
  convertToVector: (value) => [value],
  convertFromVector: ([value]) => Math.round(value),
};
export const OffsetConverter: TwoWayConverter<{ x: number; y: number }> = {
  convertToVector: ({ x, y }) => [x, y],
  convertFromVector: ([x, y]) => ({ x, y }),
};
export const SizeConverter: TwoWayConverter<{ width: number; height: number }> = {
  convertToVector: ({ width, height }) => [width, height],
  convertFromVector: ([width, height]) => ({ width, height }),
};

const percent = (part: number): number => Math.round(part * 10_000) / 100;

/**
 * Animates any CSS color, including var() and light-dark(), without knowing what it looks like: the value is a mix of
 * the colors involved, written as color-mix(), so it also follows a theme change midway. Each number is the share of one
 * color. Make one per animation, because it remembers which colors take part.
 */
export const colorConverter = (): TwoWayConverter<string> => {
  let colors: string[] = [];
  return {
    reset: () => { colors = []; },
    convertToVector: (color) => {
      if (!colors.includes(color)) colors.push(color);
      return colors.map((c) => (c === color ? 1 : 0));
    },
    convertFromVector: (shares) => {
      let mixed = "";
      let total = 0;
      shares.forEach((share, i) => {
        // A bouncing spring overshoots, but a color cannot be mixed for more than 100%.
        if (percent(share) <= 0) return;
        total += share;
        mixed = mixed ? `color-mix(in oklab, ${colors[i]} ${percent(share / total)}%, ${mixed})` : colors[i];
      });
      return mixed;
    },
  };
};
