export type PopupSide = "top" | "bottom" | "start" | "end";
export type PopupAlign = "start" | "center" | "end";

export interface PopupPlacement {
  /** Where it goes when there is room; otherwise the opposite side. "start" and "end" follow the reading direction. */
  side?: PopupSide;
  /** Which edges line up. */
  align?: PopupAlign;
  /** Space between the two, in px. */
  gap?: number;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface PositionInput extends Required<PopupPlacement> {
  anchor: Box;
  popup: { width: number; height: number };
  /** The part of the page that can be seen. */
  view: Box;
  rtl: boolean;
}
export type PhysicalSide = "top" | "bottom" | "left" | "right";
export interface PopupPosition {
  side: PhysicalSide;
  /** Along the edge of the anchor: how far the popup starts from the start of the anchor, in px. */
  shift: number;
  /** What fits on this side. */
  maxHeight: number;
}

const EDGE = 8;
const SMALLEST = 96;
const OPPOSITE: Record<PhysicalSide, PhysicalSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/** Room around the anchor, up to a margin along the edge of the screen. */
const roomAround = ({ anchor: a, view: v, gap }: PositionInput): Record<PhysicalSide, number> => ({
  top: a.top - v.top - gap - EDGE,
  bottom: v.top + v.height - a.top - a.height - gap - EDGE,
  left: a.left - v.left - gap - EDGE,
  right: v.left + v.width - a.left - a.width - gap - EDGE,
});

const chooseSide = (p: PositionInput, room: Record<PhysicalSide, number>): PhysicalSide => {
  const wanted = p.side === "start" ? (p.rtl ? "right" : "left") : p.side === "end" ? (p.rtl ? "left" : "right") : p.side;
  const needed = (side: PhysicalSide) => (side === "top" || side === "bottom" ? p.popup.height : p.popup.width);
  if (needed(wanted) <= room[wanted]) return wanted;
  const other = OPPOSITE[wanted];
  if (needed(other) <= room[other]) return other;
  // Content can scroll up and down but not sideways, so phones get a popup below instead of beside.
  if (wanted === "left" || wanted === "right") return room.bottom >= Math.min(p.popup.height, room.top) ? "bottom" : "top";
  return room[other] > room[wanted] ? other : wanted;
};

/** Picks a side with enough room and moves the popup along the anchor until it is on the screen. */
export const positionPopup = (p: PositionInput): PopupPosition => {
  const { anchor: a, view: v, popup } = p;
  const room = roomAround(p);
  const side = chooseSide(p, room);
  const vertical = side === "top" || side === "bottom";
  const [anchorStart, anchorSize, viewStart, viewSize] = vertical ? [a.left, a.width, v.left, v.width] : [a.top, a.height, v.top, v.height];
  const maxHeight = Math.max(SMALLEST, vertical ? room[side] : v.height - 2 * EDGE);
  const size = vertical ? popup.width : Math.min(popup.height, maxHeight);

  // Only a line of text has a reading direction; top to bottom is always the same.
  const atEnd = (p.align === "end") !== (vertical && p.rtl);
  const wanted = p.align === "center" ? (anchorSize - size) / 2 : atEnd ? anchorSize - size : 0;
  const lowest = viewStart + EDGE - anchorStart;
  const highest = viewStart + viewSize - EDGE - size - anchorStart;
  return { side, shift: Math.round(Math.max(lowest, Math.min(highest, wanted))), maxHeight };
};
