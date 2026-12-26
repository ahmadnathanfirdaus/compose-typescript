export interface TooltipRoom {
  /** What it belongs to, in px from the top left corner of the chart. */
  anchor: { x: number; y: number };
  tooltip: { width: number; height: number };
  chart: { width: number; height: number };
  gap?: number;
  isMirrored?: boolean;
}
/** Next to a point, on the side with room. When neither side has any, above or below it. It never leaves the chart to the left or the right. */
export const placeTooltip = ({ anchor, tooltip, chart, gap = 12, isMirrored }: TooltipRoom): { x: number; y: number } => {
  const inside = (n: number, most: number) => Math.round(Math.max(0, Math.min(n, most)));
  const [right, left] = [anchor.x + gap, anchor.x - gap - tooltip.width];
  const [fitsRight, fitsLeft] = [right + tooltip.width <= chart.width, left >= 0];
  if (fitsRight || fitsLeft) {
    const x = fitsRight && (!isMirrored || !fitsLeft) ? right : left;
    return { x: Math.round(x), y: inside(anchor.y - tooltip.height / 2, chart.height - tooltip.height) };
  }
  const above = anchor.y - gap - tooltip.height;
  return { x: inside(anchor.x - tooltip.width / 2, chart.width - tooltip.width), y: above >= 0 ? Math.round(above) : inside(anchor.y + gap, chart.height - tooltip.height) };
};
