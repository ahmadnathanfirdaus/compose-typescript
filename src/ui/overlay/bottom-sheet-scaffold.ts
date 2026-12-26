import { SheetState, remember, rememberElementRef, Modifier, Element, type Content, type WithModifier } from "../../framework.ts";
import { scrollStop } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Elevation } from "../theme/theme.ts";
import { handleDrag, SheetBody, SheetHandle, sheetLook, sheetPadding, type SheetColors } from "./sheet-parts.ts";

/** The look is for the sheet. `modifier` is for the frame around the content and the sheet. */
export interface BottomSheetScaffoldLook extends Look<SheetColors, "sheet" | "handle"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { bottomSheetScaffold: BottomSheetScaffoldLook }
}

export interface BottomSheetScaffoldProps extends WithModifier, BottomSheetScaffoldLook {
  sheetContent: Content;
  /** Name of the sheet for screen readers. */
  sheetLabel: string;
  /** Name of the drag handle, e.g. "Show more". */
  dragHandleLabel: string;
  /** How much of the sheet always shows, in px, handle included. */
  sheetPeekHeight?: number;
  /** For the content of the sheet. */
  sheetModifier?: WithModifier["modifier"];
  state?: SheetState;
}

const TOP_ROOM = 56;
const frame = Modifier.position("relative").fillMaxWidth().height("100dvh").css({ overflow: "clip" });

/**
 * Content with a sheet that never leaves: a map with results, for example. The page stays usable, so the sheet does not
 * take the focus. It fills the height of the screen; set another one with Modifier.height().
 */
export const BottomSheetScaffold = (props: BottomSheetScaffoldProps, content: Content): void => {
  const p = { ...props, ...lookFor("bottomSheetScaffold", props) };
  const ownState = remember(() => new SheetState());
  const { state = ownState, sheetPeekHeight: peek = 72 } = p;
  const sheet = rememberElementRef();
  const place = remember(state, peek, () => Modifier
    .position("absolute", { left: 0, right: 0, bottom: 0 }).css({ "margin-inline": "auto", "max-height": `calc(100% - ${TOP_ROOM}px)`, "min-height": "0" }).widthIn({ max: 640 })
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

  Element("div", { modifier: frame.overrideWith(p.modifier) }, () => {
    Element("div", { modifier: Modifier.fillMaxSize().verticalScroll().css({ "padding-bottom": `${peek}px` }).then(scrollStop()) }, content);
    Element("section", {
      // Its side is below the edge of the screen, so only the shadow lifts it off the page.
      ref: sheet, modifier: sheetLook(p).shadow(Elevation.level5).then(place).overrideWith(p.parts?.sheet), attrs: { "aria-label": p.sheetLabel },
      on: {
        // Tab can reach what is still below the edge.
        focusin: (e) => {
          const box = e.currentTarget.parentElement!.getBoundingClientRect();
          if (state.currentValue === "partial" && (e.target as HTMLElement).getBoundingClientRect().bottom > box.bottom) void state.expand();
        },
      },
    }, () => {
      SheetHandle({
        drag: handleDrag(state), label: p.dragHandleLabel, isExpanded: state.currentValue === "expanded", color: p.colors?.handle, look: p.parts?.handle,
        onClick: () => void (state.currentValue === "expanded" ? state.partialExpand() : state.expand()),
      });
      SheetBody({ state, modifier: sheetPadding(p).overrideWith(p.sheetModifier) }, p.sheetContent);
    });
  });
};
