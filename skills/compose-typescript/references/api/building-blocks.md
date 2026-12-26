# compose-typescript/building-blocks

## Composables

```text
DismissWhenHidden(state: SheetState, isOpen: () => boolean, dismiss: () => void)
FormValue(name: string | undefined, value: string | null)
LazyRows(p)
LazyRows p: layout: LazyLayout; config: LazyConfig; holder: SaveableStateHolder; itemModifier?: ModifierChain; modifierAt?: (place: number) => ModifierChain | undefined; setSize?: number | null
MenuSurface(p, content: Content)
MenuSurface p: expanded: boolean; onDismissRequest: () => void; label: string; presence: Presence; takesFocus: () => boolean; anchor?: () => HTMLElement | null | undefined; point?: Point; maxHeight?: number; focusable?: boolean; onKey?: (e: KeyboardEvent) => boolean; modifier?
MenuSurface p: side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
ModalSurface(p, parts, content: Content)
ModalSurface p: open: boolean; onDismissRequest: () => void; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?
ModalSurface parts: aria: Record<string, string | null | undefined>; frame: ModifierChain; panel: ModifierChain; dialog?: ModifierChain; surface?: ModifierChain; scrim?: ModifierChain; enter?: (panel: HTMLElement) => EnterTransition | undefined
ModalSurface parts: exit?: (panel: HTMLElement) => ExitTransition | undefined; scrimEnter?: EnterTransition; scrimExit?: ExitTransition; animationSpec?; floats?: boolean; takesFocus?: boolean; initialFocus?: () => HTMLElement | null | undefined; dismissible?: boolean
ModalSurface parts: onKeyEvent?: (event: KeyboardEvent) => boolean | void; onShown?: (panel: HTMLElement) => (() => void) | void
PopupSurface(p, content: Content)
PopupSurface p: open: boolean; presence: Presence; onDismiss: () => void; anchor?: () => HTMLElement | null | undefined; point?: Point; matchAnchorWidth?: boolean; maxHeight?: number; dismissOnEscape?: boolean; dismissOnClickOutside?: boolean; onlyAnchorKeepsOpen?: boolean; takesPress?: boolean
PopupSurface p: attrs?: Record<string, string | number | null | undefined>; on?: Record<string, (event: any) => void>; onShown?: (popup: HTMLElement, focused: Element | null) => (() => void) | void; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"
PopupSurface p: gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
TextInput(p)
TextInput p: tag: "input" | "textarea"; modifier: ModifierChain; attrs: AttributesOf<"input"> & AttributesOf<"textarea">; value: string; onValueChange: (value: string) => void
TextInput p: on?: { focus?: (e: FocusEvent) => void; blur?: (e: FocusEvent) => void; click?: (e: MouseEvent) => void; keydown?: (e: KeyboardEvent) => void }; inputRef?: ElementRef<any>; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation
TextInput p: onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean
TooltipSurface(p, content: Content)
TooltipSurface p: text: string; tooltip?: Content; label?: string; openDelayMillis?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition)
TooltipSurface p: exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
```

## Composables that return a value

```text
rememberCombobox(p): Combobox<T>
rememberCombobox p: value: string; onValueChange: (value: string) => void; options: readonly T[]; onSelect: (option: T) => void; optionText?: (option: T) => string; optionKey?: (option: T) => string | number; optionEnabled?: (option: T) => boolean; isSelected?: (option: T) => boolean
rememberCombobox p: accepts?: "any" | "listed" | "select"; chosenText?: string; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; multiple?: boolean; onRemoveLast?: () => void; loading?: boolean; loadingText?: string; emptyText?: string
rememberCombobox p: resultsText?: (count: number) => string; enabled?: boolean; readOnly?: boolean; onSubmit?: () => void; maxOptions?: number
rememberDataTableLabels(component: string, own, needed: readonly (keyof DataTableLabels)[], others?): DataTableLabels
rememberDataTableLabels own: loading?: string; retry?: string; search?: string; results?: (count: number) => string; noMatches?: string; filters?: string; clearFilters?: string; minimum?: string; maximum?: string; any?: string; yes?: string; no?: string; view?: string; columns?: string
rememberDataTableLabels own: density?: string; comfortable?: string; compact?: string; export?: string; sortBy?: string; ascending?: (column: string) => string; descending?: (column: string) => string; selectRow?: (row: string) => string; selectPage?: string; selectAll?: (count: number) => string
rememberDataTableLabels own: selected?: (count: number) => string; clearSelection?: string; copy?: string; copied?: string; details?: (row: string) => string; resize?: (column: string) => string; columnMenu?: (column: string) => string; moveToStart?: string; moveToEnd?: string
rememberDataTableLabels own: columnMoved?: (column: string, position: number, count: number) => string; pinToStart?: string; pinToEnd?: string; unpin?: string; hideColumn?: string; groupBy?: string; ungroup?: string; groupCount?: (count: number) => string
rememberDataTableLabels others: loading?: string; retry?: string; search?: string; results?: (count: number) => string; noMatches?: string; filters?: string; clearFilters?: string; minimum?: string; maximum?: string; any?: string; yes?: string; no?: string; view?: string; columns?: string
rememberDataTableLabels others: density?: string; comfortable?: string; compact?: string; export?: string; sortBy?: string; ascending?: (column: string) => string; descending?: (column: string) => string; selectRow?: (row: string) => string; selectPage?: string; selectAll?: (count: number) => string
rememberDataTableLabels others: selected?: (count: number) => string; clearSelection?: string; copy?: string; copied?: string; details?: (row: string) => string; resize?: (column: string) => string; columnMenu?: (column: string) => string; moveToStart?: string; moveToEnd?: string
rememberDataTableLabels others: columnMoved?: (column: string, position: number, count: number) => string; pinToStart?: string; pinToEnd?: string; unpin?: string; hideColumn?: string; groupBy?: string; ungroup?: string; groupCount?: (count: number) => string
rememberMounted(): State<boolean>
rememberPresence(open: boolean): Presence | null
rememberRangeControl(p, look: { scale: Scale; enabled: boolean; thumbSize: number; vertical?: boolean }): RangeControl
rememberRangeControl p: value: Range; onValueChange: (value: Range) => void; onValueChangeFinished?: (value: Range) => void; minDistance?: number
rememberSubMenu(enabled: boolean): SubMenu
```

## Functions, classes, and constants

```text
ADOPT: unique symbol
ComboboxState = class (listId: string)
ComboboxState: active, listId
ComboboxState.reset()
ComboboxState.move(step: -1 | 1)
ComboboxState.highlight(id: string)
ComboboxState.choose(): boolean
LazyLayout = class (listener: LazyListener)
LazyLayout: isLazy, columnCount
LazyLayout.compose(config): LazySlot[]
LazyLayout.compose config: items: LazyItems; axis: "horizontal" | "vertical"; isBoxed: boolean; placer: LazyPlacer; initialCount: number; minimum: number; keepAll: boolean; createLanes?: (options: LanesOptions) => LazyModel; estimate?: number; isQuietWhenShort?: boolean; animator?: ListAnimator
LazyLayout.attach(list: HTMLElement): () => void
LazyLayout.committed()
LazyLayout.scrollTo(index: number, offset: number)
LazyLayout.restore(saved: { index: number; offset: number; first: number; before: number; sizes: number[] })
LazyLayout.animateTo(index: number, offset: number): Promise<void>
LazyLayout.scrollBy(delta: number)
LazyLayout.elementAt(index: number): HTMLElement | null
LazyLayout.save(): SavedPosition | null
LazyLayout.makeRoom()
LocalCombobox: madeAt, isStatic, current
LocalCombobox.provides(value: T): ProvidedValue
PresenceAnimator = class (label?: string)
PresenceAnimator.enter(element: HTMLElement, transition: EnterTransition, fallback: AnimationSpec)
PresenceAnimator.exit(element: HTMLElement, transition: ExitTransition, fallback: AnimationSpec): Promise<void>
PresenceAnimator.stop()
SLIDER_ENDS: readonly SliderEnd[]
SheetScroll = class (state: SheetState, enabled: () => boolean)
SheetScroll: connection, modifier
SheetScroll.end(e: TouchEvent)
VelocityTracker = class ()
VelocityTracker.add(t: number, options: { x: number; y: number })
VelocityTracker.velocity(now: number): PointerOffset
addBackEntry(onBack: () => void): () => void
announce(near: Element, text: string | undefined, politeness?: "assertive" | "polite")
canMove(spec: ElementAnimationSpec | null | undefined): boolean
closeWhenLeft(expanded: boolean, onDismiss: () => void): { focusout: (e: FocusEvent) => void; }
collectItems(describe: (scope: LazyListScope) => void, reversed?: boolean): LazyItems
defineLooks(useTheme: () => object): Looks<L>
dragsSheet(state: SheetState, keyboard: boolean): ModifierChain
emitButton(p, modifier: ModifierChain, content: Content)
emitButton p: onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?
emitLoadingLabel(options)
emitLoadingLabel options: onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?
flowPlacer(list: HTMLElement, placement, slots: readonly LazySlot[])
flowPlacer placement: model: LazyModel; slots: readonly LazySlot[]; axis: "horizontal" | "vertical"; holeBefore: (slot: LazySlot) => number; tail: number; drift: number
forcedShape(kind: "fill" | "rest" | "knob"): ModifierChain
fractionOf(value: number, options: { min: number; max: number; step: number }): number
holdFocus(popup: HTMLElement, before: Element | null): () => void
isTextEntry(target: EventTarget | null): boolean
isTopLayer(layer: Layer): boolean
lazyAttachment(layout: LazyLayout): Attachment<any>
lockPageScroll(): () => void
lookModifier(options: { shape?; textStyle?; contentPadding? }): ModifierChain
measureSheet(panel: HTMLElement, state: SheetState, isWhole: () => boolean): () => void
prepareLiveRegion(near: Element): HTMLElement
pressReset(): ModifierChain
pressedState(checked: boolean): ModifierChain
pushLayer(layer: Layer, closesOnPress?: boolean): () => void
rowPlacer(tail: { current: HTMLElement | null }): LazyPlacer
scrollStop(): ModifierChain
selectedAttribute(role?: string): string
specFor(element: HTMLElement, spec?: ElementAnimationSpec | null): AnimationSpec
splitArgs(a: P | Content, b?: Content): [P, Content | undefined]
textCss(p): Record<string, string>
textCss p: style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; breakWords?: boolean; selectable?: boolean
turnedArrows: ModifierChain
tweenFromTheme(motion: { duration: string; easing: string }, fallback?: { duration: string; easing: string }): (element: HTMLElement) => AnimationSpec
useForcedColors()
```

## Types

```text
type ContainerWidget: (props: P, content: Content): void; (content: Content): void
type Looks: lookFor: <N extends keyof L>(name: N, own: L[N]) => L[N]; provideLooks: (looks: Partial<L> | undefined, content: Content) => void; keepLooks: <T extends object>(theme: T, looks: Partial<L> | undefined) => T
type Scale: min: number; max: number; step: number
type TextElement = HTMLInputElement | HTMLTextAreaElement
```

Types of options that are written out above: ComboboxBehavior, LazyConfig, ModalParts, ModalProps, PressProps, RangeBehavior, TextInputProps

Also here, and described in `compose-typescript/ui`: Look
