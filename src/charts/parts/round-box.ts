import type { Content } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import type { ShapeBounds } from "../shape/arc-path.ts";

export interface RoundBoxProps {
  bounds: ShapeBounds;
  /** Around the shape, for labels. */
  room?: { x: string; y: string };
}
/** Internal: a box in the shape of what is in it, as large as the plot has room for. Everything in it has places in percent. */
export const RoundBox = ({ bounds, room }: RoundBoxProps, content: Content): void => {
  const ratio = Math.round((bounds.width / bounds.height) * 10000) / 10000;
  Element("div", { modifier: Modifier.style({ "--k-ratio": String(ratio), ...(room && { "--k-room-x": room.x, "--k-room-y": room.y }) }), attrs: { "data-k-round": "" } }, content);
};
