/** From where to where something reaches. null where there is no value. */
export type StackedValue = readonly [from: number, to: number] | null;

export interface StackOptions {
  /** Every category adds up to 1, whatever its sum is. */
  asPercent?: boolean;
  /**
   * What is below 0 goes down from 0, as bars need it. Without it, a negative value takes something away from the sum, as lines on
   * top of each other need it.
   */
  splitSigns?: boolean;
}

const isValue = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);

/** Puts series on top of each other: `values[series][category]` becomes from where to where each reaches. A gap takes no room. */
export const stackValues = (values: readonly (readonly (number | null | undefined)[])[], { asPercent, splitSigns = true }: StackOptions = {}): StackedValue[][] => {
  const length = Math.max(0, ...values.map((series) => series.length));
  const stacked: StackedValue[][] = values.map(() => []);
  for (let i = 0; i < length; i++) {
    const sum = asPercent ? values.reduce((all, series) => all + (isValue(series[i]) ? Math.abs(series[i]!) : 0), 0) || 1 : 1;
    let [up, down] = [0, 0];
    values.forEach((series, s) => {
      const value = series[i];
      if (!isValue(value)) return void (stacked[s][i] = null);
      const part = value / sum;
      if (splitSigns && part < 0) stacked[s][i] = [down, (down += part)];
      else stacked[s][i] = [up, (up += part)];
    });
  }
  return stacked;
};
