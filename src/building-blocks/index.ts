/**
 * What packages of components need besides compose-typescript itself: the parts that Basic components are made of. Compose UI is
 * built on them too. Most apps never need this entry: a Basic component with a look of its own is shorter.
 */

/** For components that take their options and their content, or only their content. */
export { splitArgs, type ContainerWidget } from "../foundation/element.ts";
export { textCss } from "../basic/text/text-css.ts";
export { TextInput, type TextElement, type TextInputProps } from "../basic/text/text-input.ts";
/** Sends the value of something that is not a field itself along with the form around it. */
export { FormValue } from "../basic/text/form-value.ts";
/** Reads something aloud, also while a dialog is open. */
export { announce, prepareLiveRegion } from "../basic/text/live-region.ts";
export { isTextEntry } from "../style/modifier/text-entry.ts";
export { selectedAttribute } from "../style/modifier/semantics.ts";
export { VelocityTracker } from "../style/modifier/velocity-tracker.ts";
/** For contrast themes, where browsers take away every background. */
export { forcedShape, useForcedColors } from "../style/forced-colors.ts";

/** For a design system of one's own: `colors`, `parts`, and `components` in its theme, and a `modifier` that always wins. */
export { defineLooks, lookModifier, type Look, type Looks } from "../basic/look/define-looks.ts";
/** The durations of its theme for the animations of overlays, which need numbers. */
export { tweenFromTheme } from "../basic/look/tween-from-theme.ts";

/** Buttons and choices. */
export { emitButton, emitLoadingLabel, type PressProps } from "../basic/choice/button.ts";
export { pressReset } from "../basic/choice/press-reset.ts";
export { pressedState } from "../basic/choice/toggle-button.ts";
export { ENDS as SLIDER_ENDS, rememberRangeControl, type RangeBehavior } from "../basic/choice/range-slider.ts";
export { turnedArrows } from "../basic/choice/slider-layout.ts";
export { fractionOf, type Scale } from "../basic/choice/slider-math.ts";

/** Things above the page: what closes them, what keeps the focus, and where they are. */
export { rememberPresence } from "../basic/overlay/presence.ts";
export { addBackEntry } from "../basic/overlay/back-entry.ts";
export { isTopLayer, pushLayer } from "../basic/overlay/layers.ts";
export { lockPageScroll } from "../basic/overlay/page-scroll.ts";
export { scrollStop } from "../basic/overlay/scroll-stop.ts";
export { closeWhenLeft, holdFocus } from "../basic/overlay/hold-focus.ts";
export type { ModalParts, ModalProps } from "../basic/overlay/modal-controller.ts";
export { ModalSurface } from "../basic/overlay/modal-surface.ts";
export { PopupSurface } from "../basic/overlay/popup-surface.ts";
export { MenuSurface } from "../basic/overlay/menu-surface.ts";
export { rememberSubMenu } from "../basic/overlay/remember-submenu.ts";
export { TooltipSurface } from "../basic/overlay/tooltip-surface.ts";
export { DismissWhenHidden, measureSheet } from "../basic/overlay/draggable-sheet.ts";
export { dragsSheet, SheetScroll } from "../basic/overlay/sheet-drag.ts";
export { ComboboxState, LocalCombobox } from "../basic/overlay/combobox-state.ts";
export { rememberCombobox, type ComboboxBehavior } from "../basic/overlay/remember-combobox.ts";

/** Long lists and tables, of which only the rows in view are on the page. */
export { collectItems } from "../lazy/lazy-items.ts";
export type { LazyConfig, LazyLayout } from "../lazy/lazy-layout.ts";
export { lazyAttachment } from "../lazy/lazy-list.ts";
export { flowPlacer, rowPlacer } from "../lazy/lazy-placer.ts";
export { LazyRows } from "../lazy/lazy-rows.ts";

/** For tables for data: the words given to one, and those of the app. It says which ones are missing. */
export { rememberDataTableLabels } from "../basic/data-table/data-table-labels.ts";

/** Something that comes and goes, for elements that are not made by AnimatedVisibility. */
export { PresenceAnimator } from "../animation/presence-animator.ts";
/** What an `animationSpec` says for one element, and whether anything may move at all: not when it is null, or for people who asked for less motion. */
export { canMove, specFor } from "../animation/element-spec.ts";

/** false in exported HTML and in the first composition, which have to be the same. */
export { rememberMounted } from "../foundation/mounted.ts";
/** For a class with state that rememberSaveable() keeps: `[ADOPT](saved)` takes over what was saved, without a new object. */
export { ADOPT } from "../saveable/saver.ts";
