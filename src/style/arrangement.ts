export class AlignValue {
  constructor(readonly block: string, readonly inline: string) {}
}
export type Alignment = AlignValue | string;

export const Alignment = {
  // One axis, for Column and Row
  Start: "flex-start",
  CenterHorizontally: "center",
  End: "flex-end",
  Top: "flex-start",
  CenterVertically: "center",
  Bottom: "flex-end",
  Stretch: "stretch",
  // Two axes, for Box
  TopStart: new AlignValue("start", "start"),
  TopCenter: new AlignValue("start", "center"),
  TopEnd: new AlignValue("start", "end"),
  CenterStart: new AlignValue("center", "start"),
  Center: new AlignValue("center", "center"),
  CenterEnd: new AlignValue("center", "end"),
  BottomStart: new AlignValue("end", "start"),
  BottomCenter: new AlignValue("end", "center"),
  BottomEnd: new AlignValue("end", "end"),
} as const;

export interface Arrangement {
  justify: string;
  gap?: number | string;
}
export const Arrangement = {
  Start: { justify: "flex-start" },
  Top: { justify: "flex-start" },
  Center: { justify: "center" },
  End: { justify: "flex-end" },
  Bottom: { justify: "flex-end" },
  SpaceBetween: { justify: "space-between" },
  SpaceAround: { justify: "space-around" },
  SpaceEvenly: { justify: "space-evenly" },
  spacedBy: (gap: number | string, alignment: Arrangement = { justify: "flex-start" }): Arrangement => ({
    justify: alignment.justify,
    gap,
  }),
};
