import { SheetState } from "../../basic/overlay/sheet-state.ts";
import type { Content } from "../../runtime/composer.ts";
import { remember, rememberElementRef } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../element.ts";
import { SheetBody, SheetHandle, sheetLook } from "./sheet-parts.ts";

export interface BottomSheetScaffoldProps extends WithModifier {
  sheetContent: Content;
  /** Name of the sheet for screen readers. */
  sheetLabel: string;
  /** Name of the drag handle, e.g. "Show more". */
  dragHandleLabel: string;
  /** How much of the sheet always shows, in px, handle included. */
  sheetPeekHeight?: number;
  sheetModifier?: WithModifier["modifier"];
  state?: SheetState;
}

const TOP_ROOM = 56;
const frame = Modifier.position("relative").fillMaxWidth().height("100dvh").css({ overflow: "clip" });

/**
 * Content with a sheet that never leaves: a map with results, for example. The page stays usable, so the sheet does not
 * take the focus. It fills the height of the screen; set another one with Modifier.height().
 */
export const BottomSheetScaffold = (p: BottomSheetScaffoldProps, content: Content): void => {
  const ownState = remember(() => new SheetState());
  const { state = ownState, sheetPeekHeight: peek = 72 } = p;
  const sheet = rememberElementRef();
  const place = remember(state, peek, () => Modifier
    .position("absolute", { left: 0, right: 0, bottom: 0 }).css({ "margin-inline": "auto", "max-height": `calc(100% - ${TOP_ROOM}px)` }).widthIn({ max: 640 })
    .shadow("0 -4px 24px rgb(0 0 0 / 0.14)")
    // Exported HTML does not know its height yet, but CSS can already put it in the right place.
    .graphicsLayer(() => ({ translationY: state.isMeasured ? state.offset : `calc(100% - ${peek}px)` }))
    .attach({
      name: "measureSheet", key: state, value: null,
      setup: (element) => {
        const measure = () => state.measure({ full: element.offsetHeight, partial: peek, canHide: false });
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        measure();
        return () => observer.disconnect();
      },
    }));

  Element("div", { modifier: frame.then(p.modifier) }, () => {
    Element("div", { modifier: Modifier.fillMaxSize().verticalScroll().css({ "padding-bottom": `${peek}px` }) }, content);
    Element("section", {
      ref: sheet, modifier: sheetLook.then(place), attrs: { "aria-label": p.sheetLabel },
      on: {
        // Tab can reach what is still below the edge.
        focusin: (e) => {
          const box = e.currentTarget.parentElement!.getBoundingClientRect();
          if (state.currentValue === "partial" && (e.target as HTMLElement).getBoundingClientRect().bottom > box.bottom) void state.expand();
        },
      },
    }, () => {
      SheetHandle({
        state, label: p.dragHandleLabel,
        onClick: () => void (state.currentValue === "expanded" ? state.partialExpand() : state.expand()),
      });
      SheetBody({ state, draggable: () => true, look: Modifier.padding({ horizontal: 24, bottom: 24 }), modifier: p.sheetModifier }, p.sheetContent);
    });
  });
};
