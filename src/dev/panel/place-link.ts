import { openInEditor } from "../error-details.ts";
import { button } from "./elements.ts";
import type { Place } from "./source-places.ts";

/** Short enough for a line: the name of the file, and what is around it for screen readers and as a tooltip. */
export const placeLink = (place: Place | null | undefined, { isWhole = false, id }: { isWhole?: boolean; id?: string } = {}): HTMLElement | null => {
  if (!place) return null;
  const [, file, line] = /([^/]+):(\d+):\d+$/.exec(place.name) ?? [];
  const short = file ? `${file}:${line}` : place.name;
  return button(short, () => openInEditor({ ...place, code: [], caret: 0 }), {
    class: "place", title: `Open ${place.name} in the editor`, "aria-label": `Open ${place.name} in the editor`, "data-id": id,
  }, isWhole ? place.name.replace(/:\d+$/, "") : short);
};
