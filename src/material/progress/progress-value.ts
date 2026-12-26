export interface ProgressValue {
  /** What is going on, for screen readers, e.g. "Loading orders". */
  contentDescription: string;
  /** How far it is. Leave it out for work of unknown length. */
  value?: number;
  /** Default: 0 */
  min?: number;
  /** Default: 100 */
  max?: number;
  /** Read instead of the number, e.g. "3 of 8 files". */
  valueText?: string;
}
/** Internal: 0 to 1. */
export const partOf = (value: number, { min = 0, max = 100 }: Pick<ProgressValue, "min" | "max">): number => (max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0);
/** Internal: what screen readers need. */
export const progressAttrs = ({ contentDescription, value, min = 0, max = 100, valueText }: ProgressValue, isKnown: boolean) => ({
  role: "progressbar", "aria-label": contentDescription, "aria-valuetext": valueText, ...(isKnown && value !== undefined && { "aria-valuenow": value, "aria-valuemin": min, "aria-valuemax": max }),
});
