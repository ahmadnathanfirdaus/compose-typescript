/** Numbers mean px. Strings pass through unchanged: "50%", "2rem", "auto". */
export type Size = number | string;
/** A number as px, a string as it is. */
export const px = (v: Size) => (typeof v === "number" ? `${v}px` : v);

export interface Sides {
  horizontal?: Size;
  vertical?: Size;
  top?: Size;
  right?: Size;
  bottom?: Size;
  left?: Size;
}

/** Per-side declarations, e.g. padding-left. */
export const sides = (prop: string, v: Size | Sides): Record<string, string> => {
  const s: Sides = typeof v === "object" ? v : { horizontal: v, vertical: v };
  const out: Record<string, string> = {};
  const set = (side: string, value?: Size) => {
    if (value != null) out[`${prop}-${side}`] = px(value);
  };
  set("top", s.top ?? s.vertical);
  set("right", s.right ?? s.horizontal);
  set("bottom", s.bottom ?? s.vertical);
  set("left", s.left ?? s.horizontal);
  return out;
};
