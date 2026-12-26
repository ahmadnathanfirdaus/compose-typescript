/** Shapes for points. With one per series, people do not have to tell colors apart. */
export type ChartSymbol = "circle" | "square" | "diamond" | "triangle" | "cross" | "triangle-down" | "x" | "star";

/** The corners of a shape, one after the other. */
const corners = (points: readonly (readonly [number, number])[]): string => `M${points.map((point) => point.join(",")).join("L")}Z`;
/** A plus with arms of this width. */
const PLUS = [[-1, -3], [1, -3], [1, -1], [3, -1], [3, 1], [1, 1], [1, 3], [-1, 3], [-1, 1], [-3, 1], [-3, -1], [-1, -1]] as const;
const STAR = Array.from({ length: 10 }, (_, i) => { const [turn, far] = [(i * Math.PI) / 5, i % 2 ? 0.6 : 1.4]; return [Math.sin(turn) * far, -Math.cos(turn) * far] as const; });

/** The `d` of a shape around 0, 0. All look about as large as a circle with this radius. */
export const symbolPath = (symbol: ChartSymbol, radius: number): string => {
  const n = (part: number) => Math.round(radius * part * 100) / 100;
  if (symbol === "square") return `M${n(-0.89)},${n(-0.89)}h${n(1.78)}v${n(1.78)}h${n(-1.78)}Z`;
  if (symbol === "diamond") return `M0,${n(-1.25)}L${n(1.25)},0L0,${n(1.25)}L${n(-1.25)},0Z`;
  if (symbol === "triangle") return `M0,${n(-1.3)}L${n(1.25)},${n(0.87)}L${n(-1.25)},${n(0.87)}Z`;
  if (symbol === "triangle-down") return `M0,${n(1.3)}L${n(-1.25)},${n(-0.87)}L${n(1.25)},${n(-0.87)}Z`;
  if (symbol === "star") return corners(STAR.map(([x, y]) => [n(x), n(y)]));
  if (symbol === "cross") return corners(PLUS.map(([x, y]) => [n(x * 0.4), n(y * 0.4)]));
  if (symbol === "x") return corners(PLUS.map(([x, y]) => [n((x - y) * 0.29), n((x + y) * 0.29)]));
  return `M0,${n(-1)}A${n(1)},${n(1)} 0 1 1 0,${n(1)}A${n(1)},${n(1)} 0 1 1 0,${n(-1)}Z`;
};
