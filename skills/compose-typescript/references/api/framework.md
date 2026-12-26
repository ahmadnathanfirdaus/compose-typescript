# compose-typescript

## Composables

```text
AnimatedContent(targetState: S, content: (state: S) => void, p?)
AnimatedContent p: transitionSpec?: (segment: TransitionSegment<S>) => ContentTransform; contentKey?: (state: S) => unknown; contentAlignment?: AlignValue; label?: string; modifier?
AnimatedItems(items: readonly T[], p, content: (item: T) => void)
AnimatedItems p: key: (item: T) => ItemKey; animationSpec?; axis?: "vertical" | "horizontal"; as?: TagName; modifier?
AnimatedVisibility(visible: boolean, content: Content, p?: { enter?: EnterTransition; exit?: ExitTransition; animationSpec?; label?: string; modifier? })
Announcement(text: string, occasion?: unknown)
BasicAccordion(p: { allowMultiple?: boolean; modifier? }, content: Content)
BasicAvatar(p, content: (state: AvatarState) => void)
BasicAvatar p: contentDescription: string; src?: string | null; srcSet?: string; sizes?: string; imageModifier?: ModifierChain; priority?: boolean; modifier?
BasicAvatarGroup(p, content: (index: number) => void)
BasicAvatarGroup p: label: string; count: number; more: (rest: number, shown: number) => void; total?: number; max?: number; itemKey?: (index: number) => string | number; itemModifier?: (index: number, shown: number) => ModifierChain; modifier?
BasicBadgedBox(p, content: Content)
BasicBadgedBox p: badge: Content; vertical?: "top" | "bottom"; horizontal?: "start" | "end"; overlap?: Size; grows?: "outward" | "center"; modifier?
BasicBreadcrumbs(p, content: (item: T, state: BreadcrumbState) => void)
BasicBreadcrumbs p: items: readonly T[]; label: string; separator: Content; more: (hidden: readonly T[]) => void; maxItems?: number; keepAtStart?: number; wraps?: boolean; structuredData?: boolean; itemModifier?: (item: T, state: BreadcrumbState) => ModifierChain; modifier?
BasicButton(p, content: (state: ButtonState) => void)
BasicButton p: contentDescription?: string; onLongClick?: () => void; onLongClickLabel?: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?
BasicCheckbox(p, content?: (state: ToggleState) => void)
BasicCheckbox p: checked: boolean; onCheckedChange: (checked: boolean) => void; name?: string; value?: string; required?: boolean; enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
BasicCombobox(p, optionContent?: (option: T, state: OptionState) => void)
BasicCombobox p: value: string; onValueChange: (value: string) => void; options: readonly T[]; onSelect: (option: T) => void; autocomplete?: string; decorationBox?: DecorationBox<ComboboxFieldState>; listModifier?: ModifierChain; listBox?: (options: Content) => void
BasicCombobox p: statusContent?: (status: { isLoading: boolean; text: string | undefined }) => void; maxHeight?: number; matchFieldWidth?: boolean; optionText?: (option: T) => string; optionKey?: (option: T) => string | number; optionEnabled?: (option: T) => boolean
BasicCombobox p: isSelected?: (option: T) => boolean; accepts?: "any" | "listed" | "select"; chosenText?: string; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; multiple?: boolean; onRemoveLast?: () => void; loading?: boolean
BasicCombobox p: loadingText?: string; emptyText?: string; resultsText?: (count: number) => string; enabled?: boolean; readOnly?: boolean; onSubmit?: () => void; maxOptions?: number; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain)
BasicCombobox p: optionGroup?: (option: T) => string | undefined; groupHeading?: (group: string) => void; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; side?: "bottom" | "end" | "start" | "top"
BasicCombobox p: gap?: number; modifier?; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean; field?: Field | FieldIds; label?: string; invalid?: boolean; name?: string
BasicCombobox p: placeholder?: string; required?: boolean; textStyle?; color?: string; onFocus?: () => void; onBlur?: () => void; inputModifier?: ModifierChain
BasicContextMenu(p, content: Content)
BasicContextMenu p: label: string; menu: (target: ContextMenuTarget<T>) => void or (target: ContextMenuTarget<T | undefined>) => void; menuModifier?: ModifierChain; maxHeight?: number; separator?: Content; enabled?: boolean; allowNative?: readonly NativeMenuPlace[]; includeOuter?: boolean
BasicContextMenu p: as?: TagName; modifier?; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; onlyItems?: true or false
BasicDataTable(given)
BasicDataTable given: caption: string; columns: readonly DataColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => LazyItemKey; toolbar?: (table: DataTableScope<T>) => void; cardControls?: (table: DataTableScope<T>) => void; selectionBar?: (selection: DataTableSelectionTools<T>) => void
BasicDataTable given: pages?: (table: DataTableScope<T>) => void; text?: (text: string | number) => void; checkbox?: (box: DataTableCheckbox) => void; headerContent?: (header: DataTableHeader<T>) => void; columnMenu?: (menu: DataTableColumnMenu<T>) => void
BasicDataTable given: detailsButton?: (button: DataTableDetailsButton) => void; groupHeader?: (group: DataTableGroup<T>) => void; failure?: (text: string) => void; placeholder?: (row: number, column: number) => void; refreshIndicator?: Content; frameModifier?: ModifierChain
BasicDataTable given: captionModifier?: ModifierChain; headerModifier?: ModifierChain; headerCellModifier?: ModifierChain; sortButtonModifier?: ModifierChain; rowModifier?: ModifierChain | ((row: T, state: { isSelected: boolean }) => ModifierChain | undefined); cellModifier?: ModifierChain
BasicDataTable given: contentModifier?: ModifierChain; groupModifier?: ModifierChain; footerModifier?: ModifierChain; noticeModifier?: ModifierChain; animationSpec?; detailsAnimationSpec?: ElementAnimationSpec | null; labels?: Partial<DataTableLabels>; state?: DataTableState
BasicDataTable given: pagination?: WithoutWords<LocalPaging> | WithoutWords<ServerPaging>; onQueryChange?: (query: DataTableQuery) => void; selectable?: boolean; rowDetails?: (row: T) => void; rowLabel?: (row: T) => string; exportFileName?: string; onExport?: (query: DataTableQuery) => void
BasicDataTable given: loading?: boolean; loadingRows?: number; empty?: string | Content; failed?: string | Content | null; maxHeight?: Size; cardsBelow?: number | false; navigation?: "table" | "grid"; lazyFrom?: number; modifier?
BasicDialog(p, content: Content)
BasicDialog p: open: boolean; onDismissRequest: () => void; label?: string; labelledBy?: string; describedBy?: string; role?: "dialog" | "alertdialog"; modal?: boolean; contentAlignment?: AlignValue; panelModifier?: ModifierChain; scrimModifier?: ModifierChain
BasicDialog p: enter?: EnterTransition | ((panel: HTMLElement) => EnterTransition); exit?: ExitTransition | ((panel: HTMLElement) => ExitTransition); scrimEnter?: EnterTransition; scrimExit?: ExitTransition; animationSpec?; initialFocus?: () => HTMLElement | null | undefined; takesFocus?: boolean
BasicDialog p: dismissible?: boolean; onKeyEvent?: (event: KeyboardEvent) => boolean | void; onShown?: (panel: HTMLElement) => (() => void) | void; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?
BasicDisclosure(p, content: Content)
BasicDisclosure p: header: (state: DisclosureState) => void; headerModifier?: ModifierChain; expanded?: boolean; onExpandedChange?: (expanded: boolean) => void; initiallyExpanded?: boolean; group?: string; enabled?: boolean; animationSpec?; modifier?
BasicDismissibleNavigationDrawer(p, content: Content)
BasicDismissibleNavigationDrawer p: open: boolean; label: string; width: Size; side?: "start" | "end"; modifier?; duration?: string; easing?: string
BasicFieldLabel(field, props?)
BasicFieldLabel field: label: string; message: string | null; isInvalid: boolean; controlModifier: ModifierChain; id: string | null; labelId: string | null; messageId: string | null
BasicFieldLabel props: modifier?; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; breakWords?: boolean
BasicFieldLabel props: selectable?: boolean
BasicFieldMessage(field, props?)
BasicFieldMessage field: label: string; message: string | null; isInvalid: boolean; controlModifier: ModifierChain; id: string | null; labelId: string | null; messageId: string | null
BasicFieldMessage props: as?: TagName; modifier?; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean
BasicFieldMessage props: breakWords?: boolean; selectable?: boolean
BasicMenu(p, content: Content)
BasicMenu p: expanded: boolean; onDismissRequest: () => void; label: string; anchor?: PopupAnchor; maxHeight?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition)
BasicMenu p: exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
BasicMenuCheckboxItem(p: { checked: boolean; onCheckedChange: (checked: boolean) => void; enabled?: boolean; modifier? }, content: (state: MenuItemState & { isChecked: boolean }) => void)
BasicMenuGroup(p: { label: string; heading?: (label: string) => void; modifier? }, content: Content)
BasicMenuItem(p, content: (state: MenuItemState) => void)
BasicMenuItem p: onClick?: () => void; href?: undefined or string; enabled?: boolean; autoFocus?: boolean; modifier?; newTab?: boolean
BasicMenuList(p: { label: string; modifier? }, content: Content)
BasicMenuRadioItem(p, content: (state: MenuItemState & { isSelected: boolean }) => void)
BasicMenuRadioItem p: selected: boolean; onClick: () => void; href?: undefined; enabled?: boolean; autoFocus?: boolean; modifier?
BasicMenubar(p: { label: string; modifier? }, content: Content)
BasicMenubarItem(p: { onClick: () => void; enabled?: boolean; modifier? }, content: (state: MenuItemState) => void)
BasicMenubarMenu(p, content: Content)
BasicMenubarMenu p: label: string; item?: (state: MenuItemState & { isExpanded: boolean }) => void; enabled?: boolean; menuModifier?: ModifierChain; maxHeight?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number
BasicMenubarMenu p: enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
BasicModalNavigationDrawer(p, content: Content)
BasicModalNavigationDrawer p: open: boolean; onDismissRequest: () => void; label: string; side?: "start" | "end" | "top" | "bottom"; scrim?: string; modifier?; duration?: string; easing?: string
BasicMultiSelect(p, content?: (state: PickerFieldState<O, O["id"]>) => void)
BasicMultiSelect p: label: string; options: readonly T[]; value: readonly Id[]; onValueChange: (ids: Id[], options: T[]) => void; fieldBox?: PickerFieldBox<T, Id>; field?: Field | FieldIds; invalid?: boolean; required?: boolean; name?: string; optionContent?: OptionContent<T>; placeholder?: string
BasicMultiSelect p: labelFor?: (id: Id) => string | undefined; clearable?: boolean; enabled?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; optionId?: (option: T) => Id; optionLabel?: (option: T) => string
BasicMultiSelect p: optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
BasicMultiSelect p: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; panelModifier?: ModifierChain
BasicMultiSelect p: sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">; searchModifier?: ModifierChain; searchBox?: (search: Content, state: PickerPanelState) => void; footer?: (state: PickerPanelState) => void
BasicMultiSelect p: maxHeight?: number; statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void
BasicMultiSelect p: enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; side?: "bottom" | "end" | "start" | "top"; gap?: number; modifier?; maxChosen?: number
BasicMultiSelect(p, content?: (state: PickerFieldState<T, Id>) => void)
BasicMultiSelect p (shape 2): label: string; optionId: (option: T) => Id; optionLabel: (option: T) => string; options: readonly T[]; value: readonly Id[]; onValueChange: (ids: Id[], options: T[]) => void; fieldBox?: PickerFieldBox<T, Id>; field?: Field | FieldIds; invalid?: boolean; required?: boolean
BasicMultiSelect p (shape 2): name?: string; optionContent?: OptionContent<T>; placeholder?: string; labelFor?: (id: Id) => string | undefined; clearable?: boolean; enabled?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>
BasicMultiSelect p (shape 2): optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
BasicMultiSelect p (shape 2): filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; panelModifier?: ModifierChain
BasicMultiSelect p (shape 2): sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">; searchModifier?: ModifierChain; searchBox?: (search: Content, state: PickerPanelState) => void; footer?: (state: PickerPanelState) => void
BasicMultiSelect p (shape 2): maxHeight?: number; statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void
BasicMultiSelect p (shape 2): enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; side?: "bottom" | "end" | "start" | "top"; gap?: number; modifier?; maxChosen?: number
BasicNumberStepper(p, button: (state: StepButtonState) => void, between?: () => void)
BasicNumberStepper p: value: number; onValueChange: (value: number) => void; decreaseLabel: string; increaseLabel: string; label?: string; field?: Field | FieldIds; largeStep?: number; locale?: string; valueText?: (value: number) => string; name?: string; enabled?: boolean; readOnly?: boolean
BasicNumberStepper p: invalid?: boolean; required?: boolean; inputModifier?: ModifierChain; buttonModifier?: (state: StepButtonState) => ModifierChain; modifier?; min?: number; max?: number; step?: number
BasicOtpField(p, content: (cell: OtpCell) => void)
BasicOtpField p: value: string; onValueChange: (value: string) => void; length?: number; accepts?: "digits" | "letters" | InputTransformation; onComplete?: (value: string) => void; groups?: readonly number[]; separator?: Content; masked?: boolean; label?: string; field?: Field | FieldIds
BasicOtpField p: name?: string; enabled?: boolean; invalid?: boolean; required?: boolean; autofocus?: boolean; autocomplete?: string; cellModifier?: (cell: OtpCell) => ModifierChain; modifier?
BasicPage(p: { to: number | PageStep; label: string; itemModifier?: ModifierChain; modifier? }, content: (state: PageState) => void)
BasicPagination(p, content: Content)
BasicPagination p: label: string; page: number; pageCount: number; hrefFor?: (page: number) => string; onPageChange?: (page: number) => void; enabled?: boolean; listModifier?: ModifierChain; modifier?
BasicPopup(p, content: Content)
BasicPopup p: expanded: boolean; onDismissRequest: () => void; label: string; anchor?: PopupAnchor; focus?: "dialog" | "none"; matchAnchorWidth?: boolean; maxHeight?: number; dismissOnEscape?: boolean; dismissOnClickOutside?: boolean; modifier?; side?: "bottom" | "end" | "start" | "top"
BasicPopup p: align?: "center" | "end" | "start"; gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
BasicRadio(p, content?: (state: RadioState) => void)
BasicRadio p: value: string; enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
BasicRadioGroup(p, content: Content)
BasicRadioGroup p: value: string; onValueChange: (value: string) => void; label?: string; name?: string; required?: boolean; enabled?: boolean; modifier?
BasicRangeSlider(p)
BasicRangeSlider p: startLabel: string; endLabel: string; value: Range; onValueChange: (value: Range) => void; min?: number; max?: number; step?: number; label?: string; valueText?: (value: number) => string; orientation?: "horizontal" | "vertical"; enabled?: boolean; startName?: string
BasicRangeSlider p: endName?: string; modifier?; onValueChangeFinished?: (value: Range) => void; minDistance?: number; track?: Content; fill?: Content; thumb?: (state: Thumb) => void; mark?: (mark: SliderMark) => void; marks?: readonly number[]; thumbSize?: number
BasicRating(p, content: (mark: RatingMark) => void)
BasicRating p: label: string; value: number; onValueChange?: (value: number) => void; max?: number; step?: number; valueText?: (value: number, max: number) => string; clearable?: boolean; onHoverChange?: (value: number | null) => void; enabled?: boolean; required?: boolean; name?: string
BasicRating p: heading?: Content; rowModifier?: ModifierChain; itemModifier?: ModifierChain; inputModifier?: ModifierChain; modifier?
BasicRichText(props?, content: Content)
BasicRichText props: as?: TagName; modifier?; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean
BasicRichText props: breakWords?: boolean; selectable?: boolean
BasicSearchableSelect(p, content?: (state: PickerFieldState<O, O["id"]>) => void)
BasicSearchableSelect p: label: string; options: readonly T[]; value: Id | null; onValueChange: (id: Id | null, option: T | null) => void; fieldBox?: PickerFieldBox<T, Id>; field?: Field | FieldIds; invalid?: boolean; required?: boolean; name?: string; optionContent?: OptionContent<T>
BasicSearchableSelect p: placeholder?: string; labelFor?: (id: Id) => string | undefined; clearable?: boolean; enabled?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; optionId?: (option: T) => Id; optionLabel?: (option: T) => string
BasicSearchableSelect p: optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
BasicSearchableSelect p: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; panelModifier?: ModifierChain
BasicSearchableSelect p: sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">; searchModifier?: ModifierChain; searchBox?: (search: Content, state: PickerPanelState) => void; footer?: (state: PickerPanelState) => void
BasicSearchableSelect p: maxHeight?: number; statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void
BasicSearchableSelect p: enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; side?: "bottom" | "end" | "start" | "top"; gap?: number; modifier?
BasicSearchableSelect(p, content?: (state: PickerFieldState<T, Id>) => void)
BasicSearchableSelect p (shape 2): label: string; optionId: (option: T) => Id; optionLabel: (option: T) => string; options: readonly T[]; value: Id | null; onValueChange: (id: Id | null, option: T | null) => void; fieldBox?: PickerFieldBox<T, Id>; field?: Field | FieldIds; invalid?: boolean
BasicSearchableSelect p (shape 2): required?: boolean; name?: string; optionContent?: OptionContent<T>; placeholder?: string; labelFor?: (id: Id) => string | undefined; clearable?: boolean; enabled?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>
BasicSearchableSelect p (shape 2): optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
BasicSearchableSelect p (shape 2): filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; panelModifier?: ModifierChain
BasicSearchableSelect p (shape 2): sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">; searchModifier?: ModifierChain; searchBox?: (search: Content, state: PickerPanelState) => void; footer?: (state: PickerPanelState) => void
BasicSearchableSelect p (shape 2): maxHeight?: number; statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void
BasicSearchableSelect p (shape 2): enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; side?: "bottom" | "end" | "start" | "top"; gap?: number; modifier?
BasicSecureTextField(options)
BasicSecureTextField options: value: string; onValueChange: (value: string) => void; visible?: boolean; decorationBox?: DecorationBox<SecureTextFieldState>; modifier?; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number
BasicSecureTextField options: autofocus?: boolean; field?: Field | FieldIds; label?: string; invalid?: boolean; name?: string; placeholder?: string; required?: boolean; enabled?: boolean; readOnly?: boolean; textStyle?; color?: string; onFocus?: () => void; onBlur?: () => void
BasicSecureTextField options: inputModifier?: ModifierChain; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url"; enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send"; onSubmit?: () => void
BasicSelect(p, content?: (state: SelectState) => void)
BasicSelect p: value: string; onValueChange: (value: string) => void; options: readonly (SelectOption | SelectOptionGroup)[]; placeholder?: string; name?: string; required?: boolean; enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
BasicSlider(p)
BasicSlider p: value: number; onValueChange: (value: number) => void; onValueChangeFinished?: (value: number) => void; min?: number; max?: number; step?: number; orientation?: "horizontal" | "vertical"; contentDescription?: string; valueText?: (value: number) => string; enabled?: boolean
BasicSlider p: name?: string; inputModifier?: ModifierChain; modifier?; track?: Content; fill?: Content; thumb?: (state: Thumb) => void; mark?: (mark: SliderMark) => void; marks?: readonly number[]; thumbSize?: number
BasicSnackbarHost(state: SnackbarHostState, p: { enter?: EnterTransition; exit?: ExitTransition; animationSpec?; modifier? }, content: (message: SnackbarMessage, actions: SnackbarActions) => void)
BasicSpeedDial(p, content: Content)
BasicSpeedDial p: expanded: boolean; onExpandedChange: (expanded: boolean) => void; label: string; button: (state: SpeedDialState) => void; buttonModifier?: ModifierChain; direction?: "down" | "end" | "start" | "up"; listModifier?: ModifierChain; opensOnHover?: boolean; modifier?
BasicSpeedDialAction(p: { label: string; onClick: () => void; enabled?: boolean; modifier? }, content: (state: SpeedDialState) => void)
BasicStepHeader(p: { clickable?: boolean; modifier? }, content: Content)
BasicStepper(p, content: (step: T, state: StepState) => void)
BasicStepper p: steps: readonly T[]; current: number; label: string; labels: StepLabels; onStepClick?: (index: number, step: T) => void; navigation?: "back" | "free" | "none"; listModifier?: ModifierChain; stepModifier?: (step: T, state: StepState) => ModifierChain
BasicStepper p: headerModifier?: (step: T, state: StepState) => ModifierChain; after?: (step: T, state: StepState) => void; hasOwnHeaders?: boolean; modifier?
BasicSubMenu(p, content: Content)
BasicSubMenu p: label: string; item?: (state: MenuItemState & { isExpanded: boolean }) => void; enabled?: boolean; menuModifier?: ModifierChain; modifier?; align?: "center" | "end" | "start"; gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition)
BasicSubMenu p: exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
BasicSwitch(p, content?: (state: ToggleState) => void)
BasicSwitch p: checked: boolean; onCheckedChange: (checked: boolean) => void; name?: string; value?: string; required?: boolean; enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
BasicTab(p: { id: string; enabled?: boolean; contentDescription?: string; modifier? }, content: (state: TabState) => void)
BasicTabList(p: { label: string; modifier? }, content: Content)
BasicTabPanel(p: { id?: string; keep?: "never" | "visited" | "always"; modifier? }, content: (id: any) => void)
BasicTable(props)
BasicTable props: caption: string; columns: readonly BasicTableColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => string | number; sort?: TableSort | null; initialSort?: TableSort | null; onSortChange?: (sort: TableSort) => void; stickyHeader?: boolean | number; rowHeader?: string | null
BasicTable props: isSelected?: (row: T) => boolean; onRowClick?: (row: T) => void; empty?: string | Content; moreRows?: Content; captionModifier?: ModifierChain; sortButtonModifier?: ModifierChain; headerModifier?: ModifierChain
BasicTable props: rowModifier?: ModifierChain | ((row: T, state: RowState) => ModifierChain); footerModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
BasicTabs(p, content: Content)
BasicTabs p: selected: Id; onSelect: (id: Id) => void; activation?: "automatic" | "manual"; orientation?: "horizontal" | "vertical"; hasPanels?: boolean; id?: string
BasicText(text: string | number, props?)
BasicText props: as?: TagName; modifier?; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; breakWords?: boolean
BasicText props: selectable?: boolean
BasicTextArea(p)
BasicTextArea p: value: string; onValueChange: (value: string) => void; rows?: number; autoGrow?: boolean; maxRows?: number; verticalPadding?: Size; decorationBox?: DecorationBox; field?: Field | FieldIds; label?: string; invalid?: boolean; name?: string; placeholder?: string; required?: boolean
BasicTextArea p: enabled?: boolean; readOnly?: boolean; textStyle?; color?: string; onFocus?: () => void; onBlur?: () => void; inputModifier?: ModifierChain; modifier?; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation
BasicTextArea p: onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean
BasicTextCounter(options)
BasicTextCounter options: used: number; max: number; counterLabel?: (used: number, max: number) => string; as?: TagName; modifier?; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number
BasicTextCounter options: minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; breakWords?: boolean; selectable?: boolean
BasicTextField(p)
BasicTextField p: value: string; onValueChange: (value: string) => void; type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number" | "date" | "time"; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url"
BasicTextField p: enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send"; onSubmit?: () => void; decorationBox?: DecorationBox; field?: Field | FieldIds; label?: string; invalid?: boolean; name?: string; placeholder?: string; required?: boolean; enabled?: boolean
BasicTextField p: readOnly?: boolean; textStyle?; color?: string; onFocus?: () => void; onBlur?: () => void; inputModifier?: ModifierChain; modifier?; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void
BasicTextField p: maxLength?: number; autofocus?: boolean
BasicToggleButton(p, content: (state: ToggleButtonState) => void)
BasicToggleButton p: checked: boolean; onCheckedChange: (checked: boolean) => void; modifier?; enabled?: boolean; loading?: boolean; loadingLabel?: string; contentDescription?: string; onLongClick?: () => void; onLongClickLabel?: string
BasicToggleButtonGroup(p, content: Content)
BasicToggleButtonGroup p: label: string; selection: "single" | "multiple"; orientation?: "horizontal" | "vertical" | "both"; modifier?
BasicTooltip(p, content: Content)
BasicTooltip p: text: string; tooltip?: Content; label?: string; openDelayMillis?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition)
BasicTooltip p: exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
BasicTransferButton(p: { to: "available" | "chosen"; all?: boolean; modifier? }, content: (state: { isEnabled: boolean }) => void)
BasicTransferList(p, content: (state: TransferState) => void)
BasicTransferList p: options: readonly T[]; value: readonly Id[]; onValueChange: (value: Id[]) => void; labels: TransferLabels; enabled?: boolean; name?: string; modifier?; optionId?: (option: T) => Id; optionLabel?: (option: T) => string; optionEnabled?: (option: T) => boolean
BasicTransferOptions(p: { side: "available" | "chosen"; optionModifier?: ModifierChain; modifier? }, content: (option: T, state: TransferOptionState) => void)
BasicTreeView(p, content: (node: TreeNode<T>, state: TreeNodeState, nameField: Content) => void)
BasicTreeView p: labels: TreeLabels; nodes: readonly TreeNode<T>[]; label: string; rowModifier?: (node: TreeNode<T>, state: TreeNodeState) => ModifierChain; dragPreview?: (nodes: readonly TreeNode<T>[]) => void; nameFieldModifier?: ModifierChain; state?: TreeState<T>; selected?: readonly string[]
BasicTreeView p: onSelectedChange?: (ids: string[]) => void; selectionMode?: "single" | "multiple"; checked?: readonly string[]; onCheckedChange?: (ids: string[]) => void; onOpen?: (node: TreeNode<T>) => void; loadChildren?: LoadChildren<T>; onRename?: (node: TreeNode<T>, name: string) => void
BasicTreeView p: onMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void; canMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => boolean; expandOnClick?: boolean; scroll?: "page" | "self"; lazyFrom?: number; animationSpec?; modifier?
BasicTriStateCheckbox(p, content?: (state: TriState) => void)
BasicTriStateCheckbox p: state: "indeterminate" | "off" | "on"; onClick: () => void; name?: string; value?: string; required?: boolean; enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
Box(props?: { contentAlignment?: AlignValue; as?: TagName; modifier? }, content?: Content)
BoxWithConstraints(p, content: (constraints: BoxConstraints) => void)
BoxWithConstraints p: initial?: Partial<BoxConstraints>; measureHeight?: boolean; contentAlignment?: AlignValue; as?: TagName; modifier?
Canvas(p: { contentDescription?: string; modifier? }, onDraw: DrawBlock)
Column(props?: { verticalArrangement?: Arrangement; horizontalAlignment?: string; as?: TagName; modifier? }, content: Content)
CompositionLocalProvider(values: ProvidedValue[], content: Content)
Crossfade(targetState: S, content: (state: S) => void, p?: { animationSpec?; label?: string; modifier? })
DisableSelection(props?: { as?: TagName; modifier? }, content: Content)
DisposableEffect(key1?: unknown, key2?: unknown, key3?: unknown, key4?: unknown, block?: Block)
DisposableEffect(keysAndBlock: [key1: unknown, ...keys: unknown[], block: Block])
Element(tag: T, props?, content?: Content)
Element props: attrs?: AttributesOf<T>; on?: EventsOf<T>; text?: string; value?: string; checked?: boolean; ref?: ElementRef<any>; modifier?
Embed(p: { src: string; title: string; allow?: string; sandbox?: string; modifier? })
ErrorBoundary(props, content: Content)
ErrorBoundary props: fallback: (error: unknown, retry: () => void) => void; onError?: ErrorHandler; resetKeys?: readonly unknown[]
ExpandableContent(expanded: boolean, content: Content, p?)
ExpandableContent p: as?: TagName; modifier?; animationSpec?; axis?: "vertical" | "horizontal"; initiallyExpanded?: boolean; onGone?: () => void
Form(p: { onSubmit?: () => void; state?: FormConnection; label?: string; modifier? }, content: Content)
Grid(props?, content: Content)
Grid props: columns?: Columns | { base?: Columns; sm?: Columns; md?: Columns; lg?: Columns; xl?: Columns }; minColumnWidth?: Size; gap?: Size; rowGap?: Size; as?: TagName; modifier?
HorizontalPager(p, content: (page: number) => void)
HorizontalPager p: state: PagerState; label: string; pageLabel?: (page: number) => string; beyondViewportPageCount?: number; pageSpacing?: Size; contentPadding?; userScrollEnabled?: boolean; pageKey?: (page: number) => LazyItemKey; modifier?
Icon(paths: string | string[], p?)
Icon p: contentDescription?: string; size?: number; viewBox?: string; strokeWidth?: number; modifier?
Image(p)
Image p: src: string; contentDescription: string; width?: number; height?: number; srcSet?: string; sizes?: string; sources?: ImageSource[]; contentScale?: "cover" | "contain" | "fill" | "none"; priority?: boolean; modifier?
LaunchedEffect(key1?: unknown, key2?: unknown, key3?: unknown, key4?: unknown, block?: Block)
LaunchedEffect(keysAndBlock: [key1: unknown, ...keys: unknown[], block: Block])
Layout(p: { measurePolicy: MeasurePolicy; as?: TagName; modifier? }, content: Content)
LazyColumn(p, content: (scope: LazyListScope) => void)
LazyColumn p: scroll?: "page" | "self"; reverseLayout?: boolean; verticalArrangement?: Arrangement; state?: LazyListState; label?: string; contentPadding?; estimatedItemSize?: number; initialItemCount?: number; keepAllItems?: boolean; modifier?
LazyRow(p, content: (scope: LazyListScope) => void)
LazyRow p: horizontalArrangement?: Arrangement; verticalAlignment?: string; state?: LazyListState; label?: string; contentPadding?; estimatedItemSize?: number; initialItemCount?: number; keepAllItems?: boolean; modifier?
LazyVerticalGrid(p, content: (scope: LazyGridScope) => void)
LazyVerticalGrid p: state?: LazyGridState; scroll?: "page" | "self"; gap?: Size; modifier?; label?: string; contentPadding?; estimatedItemSize?: number; initialItemCount?: number; keepAllItems?: boolean; columns?: Columns | { base?: Columns; sm?: Columns; md?: Columns; lg?: Columns; xl?: Columns }
LazyVerticalGrid p: minColumnWidth?: Size
LazyVerticalStaggeredGrid(p, content: (scope: LazyGridScope) => void)
LazyVerticalStaggeredGrid p: state?: LazyGridState; scroll?: "page" | "self"; gap?: Size; modifier?; label?: string; contentPadding?; estimatedItemSize?: number; initialItemCount?: number; keepAllItems?: boolean
LazyVerticalStaggeredGrid p: columns?: Columns | { base?: Columns; sm?: Columns; md?: Columns; lg?: Columns; xl?: Columns }; minColumnWidth?: Size
Link(props, content: Content)
Link props: href: string; locale?: string; newTab?: boolean; contentDescription?: string; onClick?: () => void; modifier?
OnVisible(p: { watch: unknown; margin?: string }, action: () => void)
PageTitle(title: string | null | undefined)
PageTransition(p: { transition?: "fade" | "none" | "slide"; animationSpec?; modifier? }, page: Content)
ProvideTextStyle(style, content: Content)
ProvideTextStyle style: fontFamily?: string; fontSize?: string; fontWeight?: number | string; lineHeight?: number | string; letterSpacing?: string
ReorderableColumn(p, item: ReorderableContent<T>)
ReorderableColumn p: label: string; items: readonly T[]; itemKey: (item: T) => ItemKey; onMove: (from: number, to: number) => void; labels?: ReorderLabels<T>; dragFrom?: "item" | "handle"; gap?: Size; enabled?: boolean; group?: ReorderGroup<T>; listId?: ListId; onDragStarted?: (item: T) => void
ReorderableColumn p: onDragStopped?: (item: T) => void; modifier?
ReorderableGrid(p, item: ReorderableContent<T>)
ReorderableGrid p: label: string; items: readonly T[]; itemKey: (item: T) => ItemKey; onMove: (from: number, to: number) => void; labels?: ReorderLabels<T>; dragFrom?: "item" | "handle"; gap?: Size; enabled?: boolean; group?: ReorderGroup<T>; listId?: ListId; onDragStarted?: (item: T) => void
ReorderableGrid p: onDragStopped?: (item: T) => void; modifier?; columns?: Columns | { base?: Columns; sm?: Columns; md?: Columns; lg?: Columns; xl?: Columns }; minColumnWidth?: Size
ReorderableRow(p, item: ReorderableContent<T>)
ReorderableRow p: label: string; items: readonly T[]; itemKey: (item: T) => ItemKey; onMove: (from: number, to: number) => void; labels?: ReorderLabels<T>; dragFrom?: "item" | "handle"; gap?: Size; enabled?: boolean; group?: ReorderGroup<T>; listId?: ListId; onDragStarted?: (item: T) => void
ReorderableRow p: onDragStopped?: (item: T) => void; modifier?
ReusableContent(key: unknown, content: Content)
ReusableContentHost(active: boolean, content: Content)
Row(props?, content: Content)
Row props: horizontalArrangement?: Arrangement; verticalAlignment?: string; wrap?: boolean; as?: TagName; modifier?
SelectionContainer(props?: { as?: TagName; modifier? }, content: Content)
SharedTransitionLayout(props?: { animationSpec? }, content: (scope: SharedTransitionScope) => void)
SideEffect(effect: () => void)
Spacer(props: { modifier: ModifierChain })
StaggeredGrid(p, content: (item: T, index: number) => void)
StaggeredGrid p: items: readonly T[]; itemKey?: (item: T, index: number) => string | number; columns?: number | { base?: number; sm?: number; md?: number; lg?: number; xl?: number }; minColumnWidth?: Size; gap?: Size; label?: string; modifier?
SubcomposeLayout(p)
SubcomposeLayout p: measurePolicy: (scope: SubcomposeMeasureScope, constraints: { maxWidth: number }) => MeasureResult; initial?: Content; as?: TagName; modifier?
VerticalPager(p, content: (page: number) => void)
VerticalPager p: state: PagerState; label: string; pageLabel?: (page: number) => string; beyondViewportPageCount?: number; pageSpacing?: Size; contentPadding?; userScrollEnabled?: boolean; pageKey?: (page: number) => LazyItemKey; modifier?
Video(p)
Video p: src: string; contentDescription: string; poster?: string; captions?: { src: string; srclang: string; label: string }[]; controls?: boolean; autoplay?: boolean; loop?: boolean; width?: number; height?: number; modifier?
```

## Composables that return a value

```text
animateColorAsState(targetValue: string, p?: { animationSpec?; label?: string; finishedListener?: (value: T) => void }): State<string>
animateDpAsState(targetValue: number, p?: { animationSpec?; label?: string; finishedListener?: (value: T) => void }): State<number>
animateFloatAsState(targetValue: number, p?: { animationSpec?; label?: string; finishedListener?: (value: T) => void }): State<number>
animateIntAsState(targetValue: number, p?: { animationSpec?; label?: string; finishedListener?: (value: T) => void }): State<number>
animateValueAsState(targetValue: T, converter: TwoWayConverter<T>, p?: { animationSpec?; label?: string; finishedListener?: (value: T) => void }): State<T>
collectAsState(source: Flow<T>, initial?: T): State<T>
produceState(initial: T, key1?: unknown, key2?: unknown, key3?: unknown, producer: Producer<T>): State<T>
remember(key1?: unknown, key2?: unknown, key3?: unknown, calculation?: () => T): T
remember(keysAndCalculation: [...keys: unknown[], calculation: () => T]): T
rememberColorMode(): ColorMode
rememberCoroutineScope(): CoroutineScope
rememberDataTableState(options?): DataTableState
rememberDataTableState options: storageKey?: string; initialSort?: readonly SortOrder[]; initialPageSize?: number; initialDensity?: "comfortable" | "compact"; initialGroupBy?: string | null; initialView?: DataTableView
rememberDelayedVisible(active: boolean, options?: { delayMillis?: number; minVisibleMillis?: number }): State<boolean>
rememberDraggableSheet(options): DraggableSheet
rememberDraggableSheet options: open: boolean; onDismissRequest: () => void; state?: SheetState; skipPartiallyExpanded?: boolean; enabled?: () => boolean; keyboard?: boolean
rememberElementRef(): ElementRef<E>
rememberExpansion(expanded: boolean, options?): Expansion
rememberExpansion options: animationSpec?; axis?: "vertical" | "horizontal"; initiallyExpanded?: boolean; onGone?: () => void
rememberField(options: { label: string; error?: string | null; supportingText?: string | null }): Field
rememberFormState(options): FormState<T, Out>
rememberFormState options: initial: T; saveable?: boolean | FormSaving<NoInfer<T>>; rules?: FormRules<NoInfer<T>>; schema?: StandardSchema<any, Out>
rememberFormState options: onSubmit?: ((values: Out, context: SubmitContext<T>) => SubmitResult | undefined | Promise<SubmitResult | undefined>) | ((values: Out, context: SubmitContext<T>) => void); showErrors?: "leave" | "change" | "submit"
rememberFormState options: errorSummary?: (errors: readonly { path: string; message: string }[]) => string
rememberId(prefix?: string): string
rememberInfiniteTransition(label?: string): InfiniteTransition
rememberIsCurrentPath(href: string, exact?: boolean): boolean
rememberIsScreenFrom(name: "lg" | "md" | "sm" | "xl", initial?: boolean): boolean
rememberLazyGridState(initialFirstVisibleItemIndex?: number, initialFirstVisibleItemScrollOffset?: number): LazyListState
rememberLazyListState(initialFirstVisibleItemIndex?: number, initialFirstVisibleItemScrollOffset?: number): LazyListState
rememberLocale(): string
rememberMediaQuery(query: string, initial?: boolean): boolean
rememberNavigationBlocker(enabled: boolean): NavigationBlocker
rememberPager(key: unknown, options): Pager<T>
rememberPager options: source: PagingSource<T>; itemKey: (item: T) => ItemKey; prefetchDistance?: number; initialPage?: CursorPage<T>
rememberPagerState(options: { pageCount: number; initialPage?: number }): PagerState
rememberPagination(options?): PaginationState
rememberPagination options: defaultPageSize?: number; pageSizes?: readonly number[]; defaultSort?: SortOrder | null; sortColumns?: readonly string[]; prefix?: string
rememberQuery(name: string): string | null
rememberRemoteOptions(config): RemoteOptions<T>
rememberRemoteOptions config: load: (query: string, cursor: string | null, signal: AbortSignal) => Promise<CursorPage<T> | readonly T[]>; delayMillis?: number
rememberReorderGroup(onTransfer: (transfer: ReorderTransfer<T>) => void): ReorderGroup<T>
rememberRoute(): RouteMatch
rememberRouteBreadcrumbs(labelOf: (step: BreadcrumbStep) => string | null | undefined): Breadcrumb[]
rememberSaveable(input1?: unknown, input2?: unknown, input3?: unknown, init: () => T, options?): T
rememberSaveable options: saver?: Saver<T, any>; stateSaver?: T extends MutableState<infer V> ? Saver<V, any> : never; key?: string
rememberSaveableStateHolder(): SaveableStateHolder
rememberScrollState(initial?: number): ScrollState
rememberSuggestions(query: string, options): Suggestions<T>
rememberSuggestions options: load: (query: string, signal: AbortSignal) => Promise<readonly T[]>; delayMillis?: number; minLength?: number
rememberTreeState(options?: { initiallyExpanded?: readonly string[] }): TreeState<T>
rememberUnsavedChangesBlocker(form: FormState<any, any>): NavigationBlocker
rememberUpdatedState(value: T): State<T>
rememberViewModel(create: () => T): T
retain(key1?: unknown, key2?: unknown, key3?: unknown, calculation: () => T, options?: { onRelease?: (value: T) => void }): T
updateTransition(targetState: S, options?: { label?: string }): Transition<S>
```

## Functions, classes, and constants

```text
Alignment: Start, CenterHorizontally, End, Top, CenterVertically, Bottom, Stretch, TopStart, TopCenter, TopEnd, CenterStart, Center, CenterEnd, BottomStart, BottomCenter, BottomEnd
AnchoredDraggableState = class (options)
AnchoredDraggableState options: initialValue: NoInfer<T>; anchors?: DraggableAnchors<T>; positionalThreshold?: (totalDistance: number) => number; velocityThreshold?: number; confirmValueChange?: (value: T) => boolean; animationSpec?
AnchoredDraggableState: currentValue, targetValue, offset, anchors, isAnimationRunning, dragCallbacks
AnchoredDraggableState.progress(from: T, to: T): number
AnchoredDraggableState.updateAnchors(anchors: DraggableAnchors<T>)
AnchoredDraggableState.dispatchRawDelta(delta: number)
AnchoredDraggableState.startDrag()
AnchoredDraggableState.settle(velocity: number): Promise<void>
AnchoredDraggableState.snapTo(value: T)
AnchoredDraggableState.animateTo(value: T, velocity?: number): Promise<void>
AnchoredDraggableState.moveBy(steps: number)
Animatable = class (initialValue: T, converter?: TwoWayConverter<T>)
Animatable: value, targetValue, isRunning, velocity
Animatable.asState(): State<T>
Animatable.animateTo(targetValue: T, options?: { animationSpec?; initialVelocity?: T; signal?: AbortSignal }): Promise<AnimationResult<T>>
Animatable.animateDecay(initialVelocity: T, options?: { animationSpec?; signal?: AbortSignal }): Promise<AnimationResult<T>>
Animatable.snapTo(targetValue: T)
Animatable.stop()
Animatable.updateBounds(lowerBound?: T, upperBound?: T)
Arrangement: Start, Top, Center, End, Bottom, SpaceBetween, SpaceAround, SpaceEvenly
Arrangement.spacedBy(gap: number | string, alignment?: { justify: string; gap?: number | string }): Arrangement
BringIntoViewRequester = class ()
BringIntoViewRequester: attachment
BringIntoViewRequester.bringIntoView(options?: ScrollIntoViewOptions)
Composition = class (host: Host, container: HostNode)
Composition: nextId, movables, closing, host
Composition.render(content: Content)
Composition.invalidateWhere(matches: (g: Group) => boolean)
Composition.renderOnce(content: Content)
Composition.invalidate(g: Group)
Composition.markPlacement(g: Group)
Composition.afterCommit(effect: () => void)
Composition.flush()
Composition.attempt(g: Group, work?: () => void)
Composition.cleanupFailed(g: Group, error: unknown)
Composition.failedLater(g: Group, error: unknown, during: "compose" | "effect" | "event" | "load"): boolean
Composition.dispose()
CompositionLocal = class (fallback: () => T, isStatic?: boolean)
CompositionLocal: madeAt, isStatic, current
CompositionLocal.provides(value: T): ProvidedValue
CubicBezierEasing(a: number, b: number, c: number, d: number): Easing
DataTableState = class (options?)
DataTableState options: storageKey?: string; initialSort?: readonly SortOrder[]; initialPageSize?: number; initialDensity?: "comfortable" | "compact"; initialGroupBy?: string | null; initialView?: DataTableView
DataTableState: search, filters, sort, page, pageSize, activeFilterCount, groupBy, closedGroups, density, widths, hidden, order, pins, selection, hasSelection, expandedRows
DataTableState.setSearch(search: string)
DataTableState.setFilter(columnId: string, value: unknown)
DataTableState.clearFilters()
DataTableState.setSort(sort: readonly SortOrder[])
DataTableState.setPage(page: number)
DataTableState.setPageSize(pageSize: number)
DataTableState.setGroupBy(columnId: string | null)
DataTableState.setGroupClosed(value: string, isClosed: boolean)
DataTableState.setDensity(density: "comfortable" | "compact")
DataTableState.setHidden(columnId: string, isHidden: boolean)
DataTableState.setWidth(columnId: string, width: number | null)
DataTableState.setOrder(columnIds: readonly string[])
DataTableState.setPin(columnId: string, pin: "start" | "end" | null)
DataTableState.saveView(name?: string): DataTableView
DataTableState.showView(view)
DataTableState.showView view: name?: string; search?: string; filters?: Readonly<Record<string, unknown>>; sort?: readonly SortOrder[]; groupBy?: string | null; order?: readonly string[]; pins?: ColumnPins; hidden?: Readonly<Record<string, boolean>>; widths?: Readonly<Record<string, number>>
DataTableState.showView view: density?: "comfortable" | "compact"
DataTableState.isShowing(view): boolean
DataTableState.isShowing view: name?: string; search?: string; filters?: Readonly<Record<string, unknown>>; sort?: readonly SortOrder[]; groupBy?: string | null; order?: readonly string[]; pins?: ColumnPins; hidden?: Readonly<Record<string, boolean>>; widths?: Readonly<Record<string, number>>
DataTableState.isShowing view: density?: "comfortable" | "compact"
DataTableState.meet(known)
DataTableState.meet known: columns: readonly DataColumn<any>[]; sorting: { sort: readonly SortOrder[]; onSort: (sort: readonly SortOrder[]) => void } | null
DataTableState.tellSort()
DataTableState.loadSetup()
DataTableState.toggleRow(key: LazyItemKey, on: boolean, known: readonly LazyItemKey[], isRange?: boolean)
DataTableState.selectRows(keys: readonly LazyItemKey[], on?: boolean, known?: readonly LazyItemKey[])
DataTableState.selectEverything()
DataTableState.clearSelection()
DataTableState.setExpanded(key: LazyItemKey, isExpanded: boolean)
DataTableState.save(): Visit
DataTableState.load(visit): DataTableState
DataTableState.load visit: page: number; pageSize: number; search: string; filters: Record<string, unknown>; sort: readonly SortOrder[]; groupBy?: string | null
DrawScope = class (context: CanvasRenderingContext2D, size: { width: number; height: number })
DrawScope: context, size, center
DrawScope.color(css: string): string
DrawScope.drawRect(color: string, options?)
DrawScope.drawRect options: x?: number; y?: number; width?: number; height?: number; cornerRadius?: number; strokeWidth?: number
DrawScope.drawCircle(color: string, options?: { center?: PointerOffset; radius?: number; strokeWidth?: number })
DrawScope.drawLine(color: string, start: { x: number; y: number }, end: { x: number; y: number }, strokeWidth?: number)
DrawScope.drawPath(path: Path2D, color: string, strokeWidth?: number)
DropTargetState = class ()
DropTargetState: isPossible, isOver
DropTargetState.update(change: { possible?: boolean; over?: boolean })
DroppedFiles: name, data
DroppedLinks: name, data
DroppedText: name, data
EnterTransition = class (effects)
EnterTransition effects: fade?: WithSpec & { alpha: number }; slide?: WithSpec & { offset: (size: Dimensions) => Point }; scale?: WithSpec & { scale: number; origin: string }; height?: SizeEffect; width?: SizeEffect
EnterTransition: effects
EnterTransition.plus(other: EnterTransition): EnterTransition
EnterTransition.togetherWith(exit: ExitTransition, sizeTransform?: { animationSpec?; clip?: boolean }): ContentTransform
ExitTransition = class (effects)
ExitTransition effects: fade?: WithSpec & { alpha: number }; slide?: WithSpec & { offset: (size: Dimensions) => Point }; scale?: WithSpec & { scale: number; origin: string }; height?: SizeEffect; width?: SizeEffect
ExitTransition: leaves, effects
ExitTransition.plus(other: ExitTransition): ExitTransition
FastOutLinearInEasing(fraction: number): number
FastOutSlowInEasing(fraction: number): number
FieldScope = class (form: FormState<any, any>, scopeKey: string)
FieldScope: value
FieldScope.field(path: P): FormFieldProps<ValueAt<S, P>>
FieldScope.info(path: P): FormFieldInfo<ValueAt<S, P>>
FieldScope.list(path: P): FormList<Item<ValueAt<S, P>>>
FieldScope.at(path: P): FieldScope<ValueAt<S, P>>
FloatConverter: reset
FloatConverter.convertToVector(value: T): number[]
FloatConverter.convertFromVector(vector: number[]): number
FocusRequester = class ()
FocusRequester: attachment
FocusRequester.requestFocus(options?: FocusOptions): boolean
FocusRequester.freeFocus(): boolean
FormList = class (form: FormState<any, any>, key: string)
FormList: items, size, error
FormList.add(item: I, index?: number)
FormList.remove(index: number)
FormList.move(from: number, to: number)
FormListItem = class (form: FormState<any, any>, listKey: string, id: number)
FormListItem: id, index, value
FormListItem.field(path?: P): FormFieldProps<ValueAt<I, P>>
FormListItem.remove()
FormListItem.moveTo(index: number)
FormListItem.info(path: P): FormFieldInfo<ValueAt<I, P>>
FormListItem.list(path: P): FormList<Item<ValueAt<I, P>>>
FormListItem.at(path: P): FieldScope<ValueAt<I, P>>
FormState = class (options)
FormState options: initial: T; rules?: FormRules<NoInfer<T>>; schema?: StandardSchema<any, Out>; onSubmit?: ((values: Out, context: SubmitContext<T>) => SubmitResult | undefined | Promise<SubmitResult | undefined>) | ((values: Out, context: SubmitContext<T>) => void)
FormState options: showErrors?: "leave" | "change" | "submit"; errorSummary?: (errors: readonly { path: string; message: string }[]) => string; scope?: FormScope
FormState: values, errors, error, isValid, isChanged, changes, isSubmitting, isChecking, wrongPaths, errorSummary
FormState.field(path: P): FormFieldProps<ValueAt<T, P>>
FormState.info(path: P): FormFieldInfo<ValueAt<T, P>>
FormState.list(path: P): FormList<Item<ValueAt<T, P>>>
FormState.at(path: P): FieldScope<ValueAt<T, P>>
FormState.set(path: P, value: ValueAt<T, P>)
FormState.leave(path: string)
FormState.validate(paths?: readonly FieldPath<T>[]): Promise<boolean>
FormState.submit(): Promise<boolean>
FormState.setErrors(errors: FormErrors)
FormState.reset(values?: T)
FormState.markSaved()
FormState.updateOptions(options)
FormState.updateOptions options: rules?: FormRules<NoInfer<T>>; schema?: StandardSchema<any, Out>; onSubmit?: ((values: Out, context: SubmitContext<T>) => SubmitResult | undefined | Promise<SubmitResult | undefined>) | ((values: Out, context: SubmitContext<T>) => void)
FormState.updateOptions options: showErrors?: "leave" | "change" | "submit"; errorSummary?: (errors: readonly { path: string; message: string }[]) => string
FormState.save(): SavedForm<T>
FormState.load(options: { values: T; touched: readonly string[] }): FormState<T, Out>
FormState.keyIn(scope: string, path: string): string
FormState.valueOfKey(key: string): unknown
FormState.propsOf(key: string): object
FormState.infoOf(key: string): FormFieldInfo<unknown>
FormState.scopeOf(key: string): FieldScope<unknown>
FormState.listOf(key: string): FormList<unknown>
FormState.itemsOf(listKey: string): readonly FormListItem<unknown>[]
FormState.indexIn(listKey: string, id: number): number
FormState.addItem(listKey: string, item: unknown, index: number)
FormState.removeItem(listKey: string, index: number)
FormState.moveItem(listKey: string, from: number, to: number)
InfiniteTransition = class (label?: string)
InfiniteTransition: label
InfiniteTransition.animateValue(initialValue: T, targetValue: T, converter: TwoWayConverter<T>, p?: { animationSpec?; label?: string }): State<T>
InfiniteTransition.animateFloat(initialValue: number, targetValue: number, p?: { animationSpec?; label?: string }): State<number>
InfiniteTransition.animateColor(initialValue: string, targetValue: string, p?: { animationSpec?; label?: string }): State<string>
IntConverter: reset
IntConverter.convertToVector(value: T): number[]
IntConverter.convertFromVector(vector: number[]): number
LazyListState = class (initialIndex?: number, initialOffset?: number)
LazyListState: layout, firstVisibleItemIndex, firstVisibleItemScrollOffset, layoutInfo, isScrollInProgress, canScrollForward, canScrollBackward
LazyListState.scrollToItem(index: number, scrollOffset?: number)
LazyListState.scrollBy(delta: number)
LazyListState.animateScrollToItem(index: number, scrollOffset?: number): Promise<void>
LazyListState.save(): SavedPosition | null
LazyListState.load(saved: { index: number; offset: number; first: number; before: number; sizes: number[] }): LazyListState
LinearEasing(fraction: number): number
LinearOutSlowInEasing(fraction: number): number
LocalContentColor: madeAt, isStatic, current
LocalContentColor.provides(value: T): ProvidedValue
LocalDataTableLabels: madeAt, isStatic, current
LocalDataTableLabels.provides(value): ProvidedValue
LocalDataTableLabels.provides value: loading?: string; retry?: string; search?: string; results?: (count: number) => string; noMatches?: string; filters?: string; clearFilters?: string; minimum?: string; maximum?: string; any?: string; yes?: string; no?: string; view?: string; columns?: string
LocalDataTableLabels.provides value: density?: string; comfortable?: string; compact?: string; export?: string; sortBy?: string; ascending?: (column: string) => string; descending?: (column: string) => string; selectRow?: (row: string) => string; selectPage?: string
LocalDataTableLabels.provides value: selectAll?: (count: number) => string; selected?: (count: number) => string; clearSelection?: string; copy?: string; copied?: string; details?: (row: string) => string; resize?: (column: string) => string; columnMenu?: (column: string) => string
LocalDataTableLabels.provides value: moveToStart?: string; moveToEnd?: string; columnMoved?: (column: string, position: number, count: number) => string; pinToStart?: string; pinToEnd?: string; unpin?: string; hideColumn?: string; groupBy?: string; ungroup?: string
LocalDataTableLabels.provides value: groupCount?: (count: number) => string
LocalRouter: madeAt, isStatic, current
LocalRouter.provides(value: T): ProvidedValue
LocalSelectLabels: madeAt, isStatic, current
LocalSelectLabels.provides(value): ProvidedValue
LocalSelectLabels.provides value: search?: string; clear?: string; close?: string; done?: string; loading?: string; empty?: string; failed?: string; retry?: string; results?: (count: number, hasMore: boolean) => string; chosen?: (count: number) => string; remove?: (label: string) => string
LocalSelectLabels.provides value: removed?: (label: string) => string; chooseAll?: (count: number) => string; limit?: (max: number) => string
LocalSharedTransitionScope: madeAt, isStatic, current
LocalSharedTransitionScope.provides(value: T): ProvidedValue
LocalTextStyle: madeAt, isStatic, current
LocalTextStyle.provides(value): ProvidedValue
LocalTextStyle.provides value: fontFamily?: string; fontSize?: string; fontWeight?: number | string; lineHeight?: number | string; letterSpacing?: string
Modifier.clickable(onClick: () => void, o?)
Modifier.clickable o: enabled?: boolean; role?: string; onClickLabel?: string; interactionSource?: MutableInteractionSource
Modifier.focusable(enabled?: boolean)
Modifier.focusRequester(requester: FocusRequester)
Modifier.interactionSource(source?: MutableInteractionSource)
Modifier.id(v: string)
Modifier.testTag(v: string)
Modifier.semantics(v: string | SemanticsProps)
Modifier.align(v: Alignment)
Modifier.verticalScroll(state?: ScrollState)
Modifier.horizontalScroll(state?: ScrollState)
Modifier.bringIntoViewRequester(requester: BringIntoViewRequester)
Modifier.position(v: "relative" | "absolute" | "fixed" | "sticky", inset?: { top?: Size; right?: Size; bottom?: Size; left?: Size })
Modifier.zIndex(v: number | string)
Modifier.gridSpan(columns: number)
Modifier.background(v: string)
Modifier.color(v: string)
Modifier.border(width: Size, color: string, style?: string)
Modifier.borderRadius(v: Size)
Modifier.shadow(v: string)
Modifier.alpha(v: number | string)
Modifier.clip(shape?: Size | { path: string })
Modifier.transition(v?: string)
Modifier.offset(x: Size, y: Size)
Modifier.rotate(degrees: number)
Modifier.scale(x: number, y?: number)
Modifier.blur(radius: Size)
Modifier.graphicsLayer(layer: GraphicsLayer | (() => GraphicsLayer))
Modifier.revealOnScroll()
Modifier.width(v: Size)
Modifier.height(v: Size)
Modifier.size(v: Size)
Modifier.widthIn(options: { min?: Size; max?: Size })
Modifier.heightIn(options: { min?: Size; max?: Size })
Modifier.sizeIn(options: { minWidth?: Size; minHeight?: Size; maxWidth?: Size; maxHeight?: Size })
Modifier.wrapContentWidth()
Modifier.wrapContentHeight()
Modifier.wrapContentSize()
Modifier.matchParentSize()
Modifier.fillMaxWidth(fraction?: number)
Modifier.fillMaxHeight(fraction?: number)
Modifier.fillMaxSize()
Modifier.fillMaxScreen()
Modifier.weight(v?: number)
Modifier.aspectRatio(v: number)
Modifier.padding(v: Size | Sides)
Modifier.margin(v: Size | Sides)
Modifier.css(declarations: Record<string, string>)
Modifier.hover(b: (m: this) => this)
Modifier.focus(b: (m: this) => this)
Modifier.active(b: (m: this) => this)
Modifier.expanded(b: (m: this) => this)
Modifier.checked(b: (m: this) => this)
Modifier.indeterminate(b: (m: this) => this)
Modifier.selected(b: (m: this) => this)
Modifier.invalid(b: (m: this) => this)
Modifier.focusWithin(b: (m: this) => this)
Modifier.disabled(b: (m: this) => this)
Modifier.dark(b: (m: this) => this)
Modifier.sm(b: (m: this) => this)
Modifier.md(b: (m: this) => this)
Modifier.lg(b: (m: this) => this)
Modifier.xl(b: (m: this) => this)
Modifier.style(declarations: Record<string, string>)
Modifier.attr(name: string, value: string | number | boolean)
Modifier.attrs(values: Record<string, string | number | boolean | undefined>)
Modifier.ref(target: { current: E | null })
Modifier.on(event: string, handler: Handler)
Modifier.attach(attachment)
Modifier.attach attachment: name: string; value: T; setup: (element: HTMLElement, read: () => T) => (() => void) | void; key?: unknown
Modifier.then(other?: ModifierCore)
Modifier.declared(property: string): string | undefined
Modifier.overrideWith(other?: ModifierCore)
Modifier.equals(other: unknown): boolean
Modifier.toProps(): Required<Pick<HostProps, "attrs" | "classes" | "on" | "style">> & Pick<HostProps, "attachments" | "ref">
ModifierChain = class with the methods of Modifier
MutableInteractionSource = class ()
MutableInteractionSource: attachment
MutableInteractionSource.collectIsHoveredAsState(): State<boolean>
MutableInteractionSource.collectIsFocusedAsState(): State<boolean>
MutableInteractionSource.collectIsPressedAsState(): State<boolean>
MutableInteractionSource.collectIsDraggedAsState(): State<boolean>
MutableInteractionSource.subscribe(listener: (i: Interaction) => void): () => void
MutableInteractionSource.emit(kind: "drag" | "focus" | "hover" | "press", active: boolean)
NumberVisualTransformation(options: { locale: string; maximumFractionDigits?: number }): VisualTransformation
OffsetConverter: reset
OffsetConverter.convertToVector(value: { x: number; y: number }): number[]
OffsetConverter.convertFromVector(vector: number[]): { x: number; y: number; }
Pager = class (options)
Pager options: scope: PagerScope | AbortSignal; source: PagingSource<T>; itemKey: (item: T) => ItemKey; prefetchDistance?: number; initialPage?: CursorPage<T>; autoStart?: boolean
Pager: prefetchDistance, items, refreshState, appendState, hasLoaded, hasMore, isEmpty, totalItems, error
Pager.itemKey(item: T): ItemKey
Pager.refresh()
Pager.loadMore()
Pager.retry()
Pager.onItemVisible(index: number)
Pager.prepend(item: T): () => void
Pager.update(itemKey: ItemKey, change: (item: T) => T): () => void
Pager.remove(itemKey: ItemKey): () => void
PagerState = class (initialPage?: number, pageCount?: number)
PagerState: pageCount, currentPage, currentPageOffsetFraction, settledPage, targetPage, isScrollInProgress, canScrollForward, canScrollBackward, isAttached
PagerState.setPageCount(pageCount: number)
PagerState.scrollToPage(page: number)
PagerState.animateScrollToPage(page: number): Promise<void>
PagerState.align()
PagerState.attachment(isVertical: boolean): Attachment<any>
PasswordVisualTransformation(): VisualTransformation
PatternVisualTransformation(pattern: string): VisualTransformation
ReorderGroup = class (onTransfer: { value: T })
ReorderGroup: all
ReorderGroup.add(list: ReorderController<T>, id: ListId): () => void
ReorderGroup.listAt(options: { x: number; y: number }): ReorderController<T> | undefined
ReorderGroup.listBeside(list: ReorderController<T>, direction: "down" | "left" | "right" | "up"): ReorderController<T> | undefined
ReorderGroup.transfer(options)
ReorderGroup.transfer options: item: T; from: { list: ReorderController<T>; index: number }; to: { list: ReorderController<T>; index: number }
RepeatMode: Restart, Reverse
Rules.required(message: FormMessage): Rule<unknown, unknown>
Rules.length(limits: { min?: number; max?: number }, message: FormMessage): Rule<string | readonly unknown[] | null | undefined, unknown>
Rules.range(limits: { min?: number; max?: number }, message: FormMessage): Rule<string | number | null | undefined, unknown>
Rules.pattern(pattern: RegExp, message: FormMessage): Rule<string | null | undefined, unknown>
Rules.email(message: FormMessage): Rule<string | null | undefined, unknown>
Rules.matches(name: string, message: FormMessage): Rule<unknown, unknown>
Rules.async(check: (value: V, context: AsyncRuleContext) => Promise<FormMessage | null | undefined | false>, options?: { delay?: number }): AsyncRule<V>
SaveableStateHolder = class ()
SaveableStateHolder.SaveableStateProvider(id: Id, content: Content)
SaveableStateHolder.ReusableStateProvider(id: Id, content: Content)
SaveableStateHolder.removeState(id: Id)
SaveableStateHolder.collect(): Record<string, SavedValues> | undefined
SaveableStateHolder.load(saved: Record<string, SavedValues>): SaveableStateHolder
ScrollState = class (initial?: number)
ScrollState: value, maxValue, viewportSize, isScrollInProgress, canScrollForward, canScrollBackward
ScrollState.scrollTo(value: number)
ScrollState.scrollBy(delta: number)
ScrollState.animateScrollTo(value: number): Promise<void>
ScrollState.animateScrollBy(delta: number): Promise<void>
ScrollState.attachment(orientation: "horizontal" | "vertical"): Attachment<any>
SharedTransitionScope = class (options: { value: T })
SharedTransitionScope: isTransitionActive
SharedTransitionScope.animate(change: () => void)
SharedTransitionScope.arrive(key: SharedKey, member: { element: HTMLElement; read: () => ElementOptions })
SharedTransitionScope.depart(key: SharedKey, member: { element: HTMLElement; read: () => ElementOptions })
SharedTransitionScope.dispose()
SheetState = class (options?)
SheetState options: initialValue?: "expanded" | "hidden" | "partial"; edge?: "bottom" | "left" | "right" | "top"
SheetState: edge, drag, currentValue, targetValue, offset, isMeasured, visibility
SheetState.expand(): Promise<void>
SheetState.partialExpand(): Promise<void>
SheetState.hide(): Promise<void>
SheetState.snapTo(value: "expanded" | "hidden" | "partial")
SheetState.measure(options: { full: number; canHide: boolean; partial?: number })
SizeConverter: reset
SizeConverter.convertToVector(value: { width: number; height: number }): number[]
SizeConverter.convertFromVector(vector: number[]): { width: number; height: number; }
SnackbarHostState = class ()
SnackbarHostState: current, visible
SnackbarHostState.show(message: string | SnackbarMessage, durationMillis?: number)
SnackbarHostState.dismiss()
SnackbarHostState.pause()
SnackbarHostState.resume()
SnapshotStateMap = class (entries?: readonly (readonly [K, V])[] | null)
SnapshotStateMap(iterable?: Iterable<readonly [K, V]> | null): SnapshotStateMap<K, V>
SnapshotStateMap: size
SnapshotStateMap.putAll(entries: Iterable<readonly [K, V]>)
SnapshotStateMap.replaceAll(entries: Iterable<readonly [K, V]>)
SnapshotStateMap.removeIf(predicate: (value: V, key: K) => boolean): number
SnapshotStateMap.set(key: K, value: V): SnapshotStateMap<K, V>
SnapshotStateMap.delete(key: K): boolean
SnapshotStateMap.clear()
SnapshotStateMap.get(key: K): V | undefined
SnapshotStateMap.has(key: K): boolean
SnapshotStateMap.forEach(callback: (value: V, key: K, map: Map<K, V>) => void, thisArg?: unknown)
SnapshotStateMap.keys(): MapIterator<K>
SnapshotStateMap.values(): MapIterator<V>
SnapshotStateMap.entries(): MapIterator<[K, V]>
SnapshotStateSet = class (values?: readonly T[] | null)
SnapshotStateSet(iterable?: Iterable<T> | null): SnapshotStateSet<T>
SnapshotStateSet: size
SnapshotStateSet.addAll(items: Iterable<T>)
SnapshotStateSet.replaceAll(items: Iterable<T>)
SnapshotStateSet.removeIf(predicate: (item: T) => boolean): number
SnapshotStateSet.add(item: T): SnapshotStateSet<T>
SnapshotStateSet.delete(item: T): boolean
SnapshotStateSet.clear()
SnapshotStateSet.has(item: T): boolean
SnapshotStateSet.forEach(callback: (item: T, again: T, set: Set<T>) => void, thisArg?: unknown)
SnapshotStateSet.keys(): SetIterator<T>
SnapshotStateSet.values(): SetIterator<T>
SnapshotStateSet.entries(): SetIterator<[T, T]>
Spring: StiffnessHigh, StiffnessMedium, StiffnessMediumLow, StiffnessLow, StiffnessVeryLow, DampingRatioHighBouncy, DampingRatioMediumBouncy, DampingRatioLowBouncy, DampingRatioNoBouncy, DefaultDisplacementThreshold
Transition = class (initialState: S, label?: string)
Transition: label, currentState, targetState, isRunning, segment
Transition.updateTarget(targetState: S)
Transition.begin()
Transition.animateValue(converter: TwoWayConverter<T>, targetValueByState: (state: S) => T, p?: { transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec; label?: string }): State<T>
Transition.animateFloat(targetValueByState: (state: S) => number, p?: { transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec; label?: string }): State<number>
Transition.animateDp(targetValueByState: (state: S) => number, p?: { transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec; label?: string }): State<number>
Transition.animateInt(targetValueByState: (state: S) => number, p?: { transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec; label?: string }): State<number>
Transition.animateColor(targetValueByState: (state: S) => string, p?: { transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec; label?: string }): State<string>
TreeState = class (expanded?: readonly string[], listState?: LazyListState)
TreeState: listState, expanded, renamingId, index
TreeState.isExpanded(id: string): boolean
TreeState.statusOf(id: string): BranchStatus
TreeState.childrenOf(node): readonly TreeNode<T>[] | undefined
TreeState.childrenOf node: id: string; label: string; children?: readonly TreeNode<T>[]; isBranch?: boolean; enabled?: boolean; data?: T
TreeState.expand(ids: string[])
TreeState.collapse(ids: string[])
TreeState.toggle(id: string)
TreeState.expandAll()
TreeState.collapseAll()
TreeState.reveal(id: string): boolean
TreeState.reload(id: string)
TreeState.startRename(id: string)
TreeState.endRename()
TreeState.belongTo(tree)
TreeState.belongTo tree: nodes: readonly TreeNode<T>[]; load?: LoadChildren<T>; onLoaded?: (node: TreeNode<T>, failed: boolean) => void; goTo?: (id: string) => void
TreeState.loadMissing()
TreeState.stopAll()
UiState: loading
UiState.success(data: T): UiState<T>
UiState.error(error: unknown, retry?: () => void): UiState<never>
UiState.refreshing(before): UiState<T>
UiState.refreshing before: status: "loading" or "success" or "error"; data?: T; isRefreshing?: boolean; refreshError?: unknown; error?: unknown; retry?: () => void
UiState.failed(before, error: unknown, retry?: () => void): UiState<T>
UiState.failed before: status: "loading" or "success" or "error"; data?: T; isRefreshing?: boolean; refreshError?: unknown; error?: unknown; retry?: () => void
ViewModel = class ()
ViewModel: viewModelScope
ViewModel.clear()
ViewModelScope = class (deferred: boolean)
ViewModelScope.launch(block: (signal: AbortSignal) => Promise<void> | void): Job
ViewModelScope.activate()
ViewModelScope.cancel()
allCaps(locale?: string): InputTransformation
anchoredDraggable(state: AnchoredDraggableState<T>, o): ModifierChain
anchoredDraggable o: orientation: "horizontal" | "vertical"; enabled?: boolean; interactionSource?: MutableInteractionSource; startDragImmediately?: boolean; reverseDirection?: boolean; keyboard?: boolean
animateBounds(options?: { animationSpec?; resize?: "scale" | "none" }): ModifierChain
animateContentSize(options?: { animationSpec?; clip?: boolean }): ModifierChain
animateItem(options?): ModifierChain
animateItem options: fadeInSpec?: AnimationSpec | null; placementSpec?: AnimationSpec | null; fadeOutSpec?: AnimationSpec | null
animatedStyle(styles: () => Styles): ModifierChain
autoSaver(): Saver<T, unknown>
barScroll(side: "top" | "bottom", options?): ModifierChain
barScroll options: hide?: boolean; threshold?: number; hasTimeline?: boolean; duration?: string; easing?: string
basicMarquee(options?: { velocity?: number; iterations?: number; delay?: number }): ModifierChain
checkedLeaves(nodes: readonly TreeNode<T>[], checked: readonly string[], childrenOf?: ChildrenOf<T>): TreeNode<T>[]
colorConverter(): TwoWayConverter<string>
columnDrag(value): Attachment<ColumnDrag>
columnDrag value: onMove: (id: string, target: string, side: "before" | "after") => void; canDrop?: (id: string, target: string) => boolean
combinedClickable(o): ModifierChain
combinedClickable o: onClick: () => void; onLongClick?: () => void; onDoubleClick?: () => void; onLongClickLabel?: string; onDoubleClickLabel?: string; enabled?: boolean; role?: string; onClickLabel?: string; interactionSource?: MutableInteractionSource
compositionLocalOf(fallback: () => T): CompositionLocal<T>
contextMenuItem(item: T): ModifierChain
copyTheme(theme: T, changes: (T extends AppTheme<infer X> ? X : never) & { page?: ThemeData["page"]; moreContrast?: T extends AppTheme<infer X> ? X : never }): T
createApp(options): CreatedApp
createApp options: pages: Record<string, unknown>; layout?: Layout<L>; loadLayout?: (context: { locale: string; signal: AbortSignal }) => Promise<L> | L; i18n?: I18nConfig; site?: SiteConfig; breakpoints?: Breakpoints; error?: ErrorScreen; onError?: ErrorHandler
createApp options: rendering?: "pages" | "server" | "app"; theme?: AppTheme<any>; themes?: AppTheme<any>[]; globalStyles?: GlobalStyles
createManualFrameClock(frameMillis?: number): ManualFrameClock
createStringResources(config): StringResources<T>
createStringResources config: default: T | TranslationLoader<T>; translations: { [L in Locale]: NoInfer<Translation<T, L>> | TranslationLoader<NoInfer<Translation<T, L>>> }
defineTheme(definition): DefinedTheme<ThemeTokens<C, F, S, Sp, Co, Sh, M, G>, ThemeChanges<C, F, S, Sp, Co, Sh, M, G, ThemeTokens<C, F, S, Sp, Co, Sh, M, G>, never>, ThemeChanges<...>>
defineTheme definition: name?: string; colors?: { [N in C]: ColorValue<T> }; fonts?: { [N in F]: Derived<T> | FontFamily }; text?: { [N in keyof S]: { [P in keyof S[N]]: P extends TextPart ? TextValue<NoInfer<F>, T>[P] : never } }; space?: { [N in Sp]: SizeValue<T> }
defineTheme definition: corners?: { [N in Co]: SizeValue<T> }; shadows?: { [N in Sh]: Derived<T> }; motion?: { [N in M]: SizeValue<T> }; groups?: { [K in keyof G]: { [N in keyof G[K]]: OwnValue<T> } }
defineTheme definition: page?: { background?: NoInfer<C>; color?: NoInfer<C>; text?: NoInfer<keyof S>; /** Around what has the focus. Default: the text color of the system */ ring?: NoInfer …; ownsPage?: boolean; css?: readonly string[]
defineTheme definition: moreContrast?: ThemeChanges<NoInfer<C>, NoInfer<F>, NoInfer<S>, NoInfer<Sp>, NoInfer<Co>, NoInfer<Sh>, NoInfer<M>, NoInfer<G>, T>
derivedStateOf(calculation: () => T, policy?: SnapshotMutationPolicy<T>): State<T>
detectDragGestures(scope: PointerInputScope, g, options?: { orientation?: "horizontal" | "vertical"; startImmediately?: boolean })
detectDragGestures g: onDrag: (delta: PointerOffset, event: PointerEvent) => void; onDragStart?: (at: PointerOffset) => void; onDragEnd?: (velocity: PointerOffset) => void; onDragCancel?: () => void
detectTapGestures(scope: PointerInputScope, g)
detectTapGestures g: onPress?: (at: PointerOffset) => void; onTap?: (at: PointerOffset) => void; onDoubleTap?: (at: PointerOffset) => void; onLongPress?: (at: PointerOffset) => void
detectTransformGestures(scope: PointerInputScope, g)
detectTransformGestures g: onTransform: (change: TransformChange) => void; onStart?: () => void; onEnd?: () => void; canPan?: () => boolean
digitsOnly(text: string): string
dragAndDropSource(options): ModifierChain
dragAndDropSource options: kind: DragKind<T>; data: T; label: string; preview?: Content; enabled?: boolean; announcements?: DragAnnouncements; external?: { text?: string; url?: string }; onDragStarted?: () => void; onDragEnded?: (dropped: boolean) => void
dragAndDropTarget(options): ModifierChain
dragAndDropTarget options: accepts: K | readonly K[]; onDrop: (data: DataOf<K>, event: DropEvent) => boolean | void; label?: string; canDrop?: (data: DataOf<K>) => boolean; onStarted?: () => void; onEntered?: () => void; onMoved?: (position: PointerOffset) => void; onExited?: () => void
dragAndDropTarget options: onEnded?: () => void; state?: DropTargetState
dragKind(name: string): DragKind<T>
draggable(o): ModifierChain
draggable o: orientation: "horizontal" | "vertical"; onDelta: (delta: number) => void; onDragStopped?: (velocity: number) => void; reverseDirection?: boolean; enabled?: boolean; interactionSource?: MutableInteractionSource; startDragImmediately?: boolean; onDragStarted?: (at: PointerOffset) => void
draggable o: keyboardStep?: number | false
draggable2D(o): ModifierChain
draggable2D o: onDelta: (delta: PointerOffset) => void; onDragStopped?: (velocity: PointerOffset) => void; enabled?: boolean; interactionSource?: MutableInteractionSource; startDragImmediately?: boolean; onDragStarted?: (at: PointerOffset) => void; keyboardStep?: number | false
drawBehind(onDraw: DrawBlock): ModifierChain
emit(tag: string, props, content?: Content)
emit props: attrs?: Record<string, string | number | boolean | null | undefined>; classes?: string[]; style?: Record<string, string>; text?: string; value?: string; checked?: boolean; ref?: ElementRef<any>; on?: Record<string, ((event: any) => void) | undefined>; attachments?: Attachment[]
expandHorizontally(p?): EnterTransition
expandHorizontally p: clip?: boolean; animationSpec?; expandFrom?: "Center" | "End" | "Start"; initialWidth?: (fullWidth: number) => number
expandVertically(p?): EnterTransition
expandVertically p: clip?: boolean; animationSpec?; expandFrom?: "Bottom" | "Center" | "Top"; initialHeight?: (fullHeight: number) => number
exponentialDecay(options?: { frictionMultiplier?: number; absVelocityThreshold?: number }): DecayAnimationSpec
extendModifier(methods: M & { [K in keyof M]: K extends keyof ModifierChain | keyof B ? never : unknown }, base?: ExtendedModifier<B>): ExtendedModifier<B & M>
fadeIn(options?: { animationSpec?; initialAlpha?: number }): EnterTransition
fadeOut(options?: { animationSpec?; targetAlpha?: number }): ExitTransition
findMatches(text: string, query: string): [start: number, end: number][]
floatingLabel(isUp?: boolean): ModifierChain
flushSync()
focusGroup(options?): ModifierChain
focusGroup options: orientation?: "horizontal" | "vertical" | "both"; wrap?: boolean; selectOnFocus?: boolean
focusProperties(p): ModifierChain
focusProperties p: canFocus?: boolean; next?: FocusTarget; previous?: FocusTarget; up?: FocusTarget; down?: FocusTarget; left?: FocusTarget; right?: FocusTarget
holdToRepeat(action: () => boolean): ModifierChain
infiniteRepeatable(animation: AnimationSpec, options?: { repeatMode?: "restart" | "reverse"; initialStartOffset?: number }): AnimationSpec
initialsOf(name: string, count?: 1 | 2): string
keepFocusInside(): ModifierChain
keepOnly(allowed: RegExp): InputTransformation
key(id: unknown, content: () => T): T
keyframes(options: { frames: Keyframe[]; durationMillis?: number; delayMillis?: number }): AnimationSpec
lazyComposable(load: Loader<Args>, options?, id?: string): LazyComposable<Args>
lazyComposable options: placeholder?: Composable<Args>; error?: (error: unknown, retry: () => void, ...args: Args) => void
listSaver(config): Saver<Original, readonly Item[]>
listSaver config: save: (value: Original) => readonly Item[] | undefined; restore: (items: Item[]) => Original | undefined
loadTranslations(locale: string): Promise<void>
mapSaver(config): Saver<Original, Fields>
mapSaver config: save: (value: Original) => Fields | undefined; restore: (fields: Fields) => Original | undefined
mix(color: string, percent: number, other: string): string
movableContentOf(content: (...args: Args) => void): (...args: Args) => void
moveItem(items: readonly T[], from: number, to: number): T[]
mutableStateListOf(items: T[]): SnapshotStateList<T>
mutableStateMapOf(entries: (readonly [K, V])[]): SnapshotStateMap<K, V>
mutableStateOf(initial: T, policy?: SnapshotMutationPolicy<T>): MutableState<T>
mutableStateSetOf(items: T[]): SnapshotStateSet<T>
nestedScroll(connection): ModifierChain
nestedScroll connection: onPreScroll?: (available: PointerOffset, source: NestedScrollSource) => PointerOffset | void; onPostScroll?: (consumed: PointerOffset, available: PointerOffset, source: NestedScrollSource) => PointerOffset | void
neverEqualPolicy(): SnapshotMutationPolicy<T>
notFound(): never
numberOfName(name: string, count: number): number
numberedPages(source: NumberedSource<T>, pageSize?: number): PagingSource<T>
offerThemeChoice(theme: T, name: string, options: Record<string, T extends AppTheme<infer X> ? X : never>)
onErrorReport(listener: ErrorListener): () => void
onFocusChanged(action: (state: FocusState) => void): ModifierChain
onGloballyPositioned(action: (coordinates: LayoutCoordinates) => void): ModifierChain
onKeyEvent(action: KeyHandler): ModifierChain
onPreviewKeyEvent(action: KeyHandler): ModifierChain
onReached(key: unknown, margin: number, action: () => void): ModifierChain
onScrollEnds(action: (ends: ScrollEnds, element: HTMLElement) => void, options?: { orientation?: "horizontal" | "vertical"; key?: unknown }): ModifierChain
onSizeChanged(action: (size: LayoutSize) => void): ModifierChain
pageCountOf(totalItems: number, pageSize: number): number
pageSlots(page: number, pageCount: number, siblings?: number, boundaries?: number): PageSlot[]
pageTransition(kind: "fade" | "none" | "slide"): ModifierChain
pointerInput(key: unknown, block: (scope: PointerInputScope) => (() => void) | void): ModifierChain
prefersReducedMotion(): boolean
publicUrl(path: string): string
px(v: Size): string
ratingFill(value: number, place: number, step?: number): number
redirect(href: string, status?: 301 | 302 | 303 | 307 | 308): never
referentialEqualityPolicy(): SnapshotMutationPolicy<T>
renderComposable(container: Element, content: Content, style?): Composition
renderComposable style: __@CHANGES@5737?: (changes: X) => void; theme?: AppTheme<any>; themes?: AppTheme<any>[]; globalStyles?: GlobalStyles
renderToString(content: Content, style?): { html: string; css: string; }
renderToString style: __@CHANGES@5737?: (changes: X) => void; theme?: AppTheme<any>; themes?: AppTheme<any>[]; globalStyles?: GlobalStyles
repeatable(iterations: number, animation: AnimationSpec, options?: { repeatMode?: "restart" | "reverse"; initialStartOffset?: number }): AnimationSpec
scaleIn(options?: { transformOrigin?: string; animationSpec?; initialScale?: number }): EnterTransition
scaleOut(options?: { transformOrigin?: string; animationSpec?; targetScale?: number }): ExitTransition
screenFrom(name: "lg" | "md" | "sm" | "xl"): string
scrollTabs(row: HTMLElement | null, to: "start" | "end", options?: { orientation?: "horizontal" | "vertical" })
scrollToOpenTab(row: HTMLElement | null, options?)
scrollToOpenTab options: animated?: boolean; align?: "center" | "nearest"; orientation?: "horizontal" | "vertical"
scrollerOf(el: HTMLElement): HTMLElement | null
selectable(options): ModifierChain
selectable options: selected: boolean; onClick: () => void; role?: string; enabled?: boolean; onClickLabel?: string; interactionSource?: MutableInteractionSource
selectableGroup(options?): ModifierChain
selectableGroup options: label?: string; role?: "radiogroup" | "tablist" | "listbox" | "group"; orientation?: "horizontal" | "vertical" | "both"; wrap?: boolean; selectOnFocus?: boolean
setColorMode(next: "dark" | "light" | "system")
setFrameClock(next: FrameClock | null)
sharedBounds(options): ModifierChain
sharedBounds options: key: SharedKey; resize?: "remeasure" | "scale"; visible?: boolean; animationSpec?; zIndex?: number
sharedElement(options: { key: SharedKey; visible?: boolean; animationSpec?; zIndex?: number }): ModifierChain
shrinkHorizontally(p?): ExitTransition
shrinkHorizontally p: clip?: boolean; animationSpec?; shrinkTowards?: "Center" | "End" | "Start"; targetWidth?: (fullWidth: number) => number
shrinkVertically(p?): ExitTransition
shrinkVertically p: clip?: boolean; animationSpec?; shrinkTowards?: "Bottom" | "Center" | "Top"; targetHeight?: (fullHeight: number) => number
singleSpaces(text: string): string
slideIn(initialOffset: (size: Dimensions) => Point, options?: { animationSpec? }): EnterTransition
slideInHorizontally(initialOffsetX?: (fullWidth: number) => number, p?: { animationSpec? }): EnterTransition
slideInVertically(initialOffsetY?: (fullHeight: number) => number, p?: { animationSpec? }): EnterTransition
slideOut(targetOffset: (size: Dimensions) => Point, options?: { animationSpec? }): ExitTransition
slideOutHorizontally(targetOffsetX?: (fullWidth: number) => number, p?: { animationSpec? }): ExitTransition
slideOutVertically(targetOffsetY?: (fullHeight: number) => number, p?: { animationSpec? }): ExitTransition
snap(delayMillis?: number): AnimationSpec
snapshotFlow(block: () => T, signal?: AbortSignal): AsyncIterable<T>
sortRowsBy(rows: readonly T[], orders: readonly RowOrder<T>[], locale: string): readonly T[]
spring(options?: { dampingRatio?: number; stiffness?: number; visibilityThreshold?: number }): AnimationSpec
staticCompositionLocalOf(fallback: () => T): CompositionLocal<T>
structuralEqualityPolicy(): SnapshotMutationPolicy<T>
textProps(p): Required<Pick<HostProps, "attrs" | "classes" | "on" | "style">> & Pick<HostProps, "attachments" | "ref">
textProps p: as?: TagName; modifier?; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; breakWords?: boolean
textProps p: selectable?: boolean
toCsv(rows: readonly T[], columns: readonly DataColumn<T>[], locale: string): string
toMutableStateList(items: Iterable<T>): SnapshotStateList<T>
toMutableStateMap(entries: Iterable<readonly [K, V]>): SnapshotStateMap<K, V>
toMutableStateSet(items: Iterable<T>): SnapshotStateSet<T>
toggleable(options): ModifierChain
toggleable options: value: boolean; onValueChange: (value: boolean) => void; role?: "checkbox" | "switch" | "button"; enabled?: boolean; onClickLabel?: string; interactionSource?: MutableInteractionSource
toggleableStateOf(children: readonly boolean[]): ToggleableState
touchTarget(): ModifierChain
transformable(o): ModifierChain
transformable o: onTransform: (change: TransformChange) => void; enabled?: boolean; canPan?: boolean; keyboard?: boolean; onStart?: () => void; onEnd?: () => void
transformedText(text: string, places: number[]): TransformedText
treeCheck: ModifierChain
treeToggle: ModifierChain
triStateToggleable(options): ModifierChain
triStateToggleable options: state: "indeterminate" | "off" | "on"; onClick: () => void; enabled?: boolean; role?: string; onClickLabel?: string; interactionSource?: MutableInteractionSource
tween(durationMillis?: number, options?: { delayMillis?: number; easing?: Easing }): AnimationSpec
visibleIn(options: { from?: "lg" | "md" | "sm" | "xl"; until?: "lg" | "md" | "sm" | "xl"; display?: string }): ModifierChain
visuallyHidden: ModifierChain
widgetCss(name: string, rules: string[]): () => void
```

## Types

```text
type AnimateAsStateProps: animationSpec?; label?: string; finishedListener?: (value: T) => void
type AnimateBoundsOptions: animationSpec?; resize?: "scale" | "none"
type AnimateContentSizeOptions: animationSpec?; clip?: boolean
type AnimateToOptions: animationSpec?; initialVelocity?: T; signal?: AbortSignal
type AnimatedVisibilityProps: enter?: EnterTransition; exit?: ExitTransition; animationSpec?; label?: string; modifier?
type AnimationEndReason = "Finished" | "BoundReached" | "Interrupted" | "Cancelled"
type AnimationResult: endReason: "BoundReached" | "Cancelled" | "Finished" | "Interrupted"; value: T; velocity: T
type AnimationSpec: valueAt(elapsed: number, from: number, to: number, initialVelocity: number): { value: number; velocity: number }; durationOf(from: number, to: number, initialVelocity: number): number; readonly timing?: CssTiming; readonly absolute?: boolean
type AnyRule = Rule<V, T> | AsyncRule<V>
type AppTheme: __@CHANGES@5737?: (changes: X) => void
type AsyncRule: delay: number; check: (value: V, context: AsyncRuleContext) => Promise<FormMessage | null | undefined | false>
type AsyncRuleContext: signal: AbortSignal
type AvatarState: hasPicture: boolean
type BasicAccordionProps: allowMultiple?: boolean; modifier?
type BasicContextMenuOptions: label: string; menuModifier?: ModifierChain; maxHeight?: number; separator?: Content; enabled?: boolean; allowNative?: readonly NativeMenuPlace[]; includeOuter?: boolean; as?: TagName; modifier?; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition)
type BasicContextMenuOptions: exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
type BasicFieldProps: value: string; onValueChange: (value: string) => void; field?: Field | FieldIds; label?: string; invalid?: boolean; name?: string; placeholder?: string; required?: boolean; enabled?: boolean; readOnly?: boolean; textStyle?; color?: string; onFocus?: () => void
type BasicFieldProps: onBlur?: () => void; inputModifier?: ModifierChain; modifier?; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean
type BasicMenuActionProps: onClick: () => void; href?: undefined; enabled?: boolean; autoFocus?: boolean; modifier?
type BasicMenuCheckboxItemProps: checked: boolean; onCheckedChange: (checked: boolean) => void; enabled?: boolean; modifier?
type BasicMenuGroupProps: label: string; heading?: (label: string) => void; modifier?
type BasicMenuLinkProps: href: string; newTab?: boolean; onClick?: () => void; enabled?: boolean; autoFocus?: boolean; modifier?
type BasicMenuListProps: label: string; modifier?
type BasicMenubarItemProps: onClick: () => void; enabled?: boolean; modifier?
type BasicMenubarProps: label: string; modifier?
type BasicPageProps: to: number | PageStep; label: string; itemModifier?: ModifierChain; modifier?
type BasicPickerProps: label: string; options: readonly T[]; field?: Field | FieldIds; invalid?: boolean; required?: boolean; name?: string; optionContent?: OptionContent<T>; placeholder?: string; labelFor?: (id: Id) => string | undefined; clearable?: boolean; enabled?: boolean; readOnly?: boolean
type BasicPickerProps: opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; optionId?: (option: T) => Id; optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined
type BasicPickerProps: optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean
type BasicPickerProps: onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; panelModifier?: ModifierChain; sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">; searchModifier?: ModifierChain
type BasicPickerProps: searchBox?: (search: Content, state: PickerPanelState) => void; footer?: (state: PickerPanelState) => void; maxHeight?: number; statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain
type BasicPickerProps: optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void; enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
type BasicPickerProps: side?: "bottom" | "end" | "start" | "top"; gap?: number; modifier?
type BasicSnackbarHostProps: enter?: EnterTransition; exit?: ExitTransition; animationSpec?; modifier?
type BasicSpeedDialActionProps: label: string; onClick: () => void; enabled?: boolean; modifier?
type BasicStepHeaderProps: clickable?: boolean; modifier?
type BasicTabListProps: label: string; modifier?
type BasicTabPanelProps: id?: string; keep?: "never" | "visited" | "always"; modifier?
type BasicTabProps: id: string; enabled?: boolean; contentDescription?: string; modifier?
type BasicTableColumn: header: string; cell: (row: T) => string | number | void; id?: string; headerContent?: (state: HeaderState) => void; footer?: string | number | Content; width?: Size; sortBy?: (row: T) => SortValue; sortable?: boolean; descendingFirst?: boolean; headerModifier?: ModifierChain
type BasicTableColumn: cellModifier?: ModifierChain | ((row: T) => ModifierChain); footerModifier?: ModifierChain
type BasicTransferButtonProps: to: "available" | "chosen"; all?: boolean; modifier?
type BasicTransferOptionsProps: side: "available" | "chosen"; optionModifier?: ModifierChain; modifier?
type BoxConstraints: maxWidth: number; maxHeight: number
type BoxProps: contentAlignment?: AlignValue; as?: TagName; modifier?
type BranchStatus = "ready" | "loading" | "failed"
type Breadcrumb: label: string; href?: string
type BreadcrumbState: isCurrent: boolean; index: number
type BreadcrumbStep: path: string; segment: string; params: Params; isCurrent: boolean
type Breakpoint = "sm" | "md" | "lg" | "xl"
type Breakpoints = Partial<Record<Breakpoint, number | string>>
type ButtonState: isEnabled: boolean; isLoading: boolean
type CanvasProps: contentDescription?: string; modifier?
type CellValue = string | number | boolean | Date | null | undefined
type ChildrenOf = (node: TreeNode<T>) => readonly TreeNode<T>[] | undefined
type ChoiceProps: enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
type ChosenOption: id: Id; label: string; option: T | undefined; remove: () => void
type ColorMode = "system" | "light" | "dark"
type ColumnFilter: type: "text" or "choice" or "range" or "boolean" or "custom"; options?: readonly { value: string; label: string }[]; yes?: string; no?: string; content?: (value: unknown, onChange: (value: unknown) => void) => void; matches?: (row: T, value: unknown) => boolean
type ColumnPins = Readonly<Record<string, "start" | "end" | null>>
type ColumnProps: verticalArrangement?: Arrangement; horizontalAlignment?: string; as?: TagName; modifier?
type ComboboxFieldState: isExpanded: boolean; toggle: () => void; isFocused: boolean; isEnabled: boolean; isInvalid: boolean
type Constraints: minWidth?: number; maxWidth?: number; minHeight?: number; maxHeight?: number
type Content = () => void
type ContentTransform: enter: EnterTransition; exit: ExitTransition; sizeTransform?: SizeTransform | null
type ContextMenuContent: menu: (target: ContextMenuTarget<T>) => void or (target: ContextMenuTarget<T | undefined>) => void; onlyItems?: true or false
type ContextMenuOptions: label: string; enabled?: boolean; allowNative?: readonly NativeMenuPlace[]; includeOuter?: boolean; as?: TagName; modifier?
type ContextMenuTarget: item: T; element: HTMLElement; close: () => void
type CookieOptions: maxAgeSeconds?: number; path?: string; domain?: string; httpOnly?: boolean; secure?: boolean; sameSite?: "strict" | "lax" | "none"
type Cookies: get(name: string): string | null; set(name: string, value: string, options?: CookieOptions): void; delete(name: string, options?: Pick<CookieOptions, "path" | "domain">): void
type CoroutineScope: launch(block: (signal: AbortSignal) => Promise<void> | void): { cancel(): void }
type CrossfadeProps: animationSpec?; label?: string; modifier?
type CssProperties = Omit<TextProperties, "cssText"> & { [variable: `--${string}`]: string | number }
type CssTiming: duration: number; delay: number; easing: string
type CursorPage: items: T[]; nextCursor: string | null; totalItems?: number
type DataColumn: id: string; header: string; formerIds?: readonly string[]; headerContent?: Content; cell?: (row: T) => string | number | void; value?: (row: T) => CellValue; width?: number; minWidth?: number; align?: "start" | "center" | "end"; pin?: "start" | "end"; sortable?: boolean
type DataColumn: descendingFirst?: boolean; compare?: (a: T, b: T) => number; filter?: ColumnFilter<T>; searchable?: boolean; hideable?: boolean; initiallyHidden?: boolean; resizable?: boolean; movable?: boolean; pinnable?: boolean; groupable?: boolean
type DataColumn: footer?: (rows: readonly T[]) => string | number | void; headerModifier?: ModifierChain; cellModifier?: ModifierChain | ((row: T) => ModifierChain | undefined); footerModifier?: ModifierChain; interactive?: boolean
type DataOf = K extends DragKind<infer T> ? T : never
type DataTableBehavior: caption: string; columns: readonly DataColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => LazyItemKey; labels?: Partial<DataTableLabels>; state?: DataTableState; pagination?: WithoutWords<LocalPaging> | WithoutWords<ServerPaging>
type DataTableBehavior: onQueryChange?: (query: DataTableQuery) => void; selectable?: boolean; rowDetails?: (row: T) => void; rowLabel?: (row: T) => string; exportFileName?: string; onExport?: (query: DataTableQuery) => void; loading?: boolean; loadingRows?: number; empty?: string | Content
type DataTableBehavior: failed?: string | Content | null; maxHeight?: Size; cardsBelow?: number | false; navigation?: "table" | "grid"; lazyFrom?: number
type DataTableCheckbox: state: "indeterminate" | "off" | "on"; label: string; enabled: boolean; isRow: boolean; onToggle: () => void; modifier: ModifierChain
type DataTableColumnAction: name: "moveToStart" | "moveToEnd" | "pinToStart" | "pinToEnd" | "unpin" | "groupBy" | "ungroup" | "hide"; label: string; enabled: boolean; run: () => void
type DataTableColumnChoice: column: DataColumn<T>; isShown: boolean; enabled: boolean; onShownChange: (isShown: boolean) => void
type DataTableColumnMenu: column: DataColumn<T>; table: DataTableScope<T>; label: string; actions: readonly DataTableColumnAction[]; buttonModifier: ModifierChain
type DataTableDetailsButton: label: string; isOpen: boolean; onClick: () => void; modifier: ModifierChain
type DataTableGroup: text: string; rows: readonly T[]; isClosed: boolean
type DataTableHeader: column: DataColumn<T>; canSort: boolean; sorted: "ascending" | "descending" | null; position: number | null; name: () => void
type DataTableLabels: loading: string; retry: string; search: string; results: (count: number) => string; noMatches: string; filters: string; clearFilters: string; minimum: string; maximum: string; any: string; yes: string; no: string; view: string; columns: string; density: string
type DataTableLabels: comfortable: string; compact: string; export: string; sortBy: string; ascending: (column: string) => string; descending: (column: string) => string; selectRow: (row: string) => string; selectPage: string; selectAll: (count: number) => string; selected: (count: number) => string
type DataTableLabels: clearSelection: string; copy: string; copied: string; details: (row: string) => string; resize: (column: string) => string; columnMenu?: (column: string) => string; moveToStart?: string; moveToEnd?: string
type DataTableLabels: columnMoved?: (column: string, position: number, count: number) => string; pinToStart?: string; pinToEnd?: string; unpin?: string; hideColumn?: string; groupBy?: string; ungroup?: string; groupCount?: (count: number) => string
type DataTablePaging: page: number; pageSize: number; totalItems: number; labels?: ServerPaging["labels"]; hrefFor?: (page: number) => string; onPageChange?: (page: number) => void; pageSizes?: readonly number[]; onPageSizeChange?: (pageSize: number) => void; siblings?: number
type DataTableQuery: search: string; filters: Record<string, unknown>; sort: readonly SortOrder[]
type DataTableScope: state: DataTableState; labels: DataTableLabels; locale: string; columns: readonly DataColumn<T>[]; visibleColumns: readonly DataColumn<T>[]; columnChoices: readonly DataTableColumnChoice<T>[]; matching: readonly T[]; rows: readonly T[]; totalItems: number; isServer: boolean
type DataTableScope: sort: readonly SortOrder[]; setSort: (sort: readonly SortOrder[]) => void; sortChoices: readonly DataTableSortChoice[]; paging: DataTablePaging | null; pageCheckbox: DataTableCheckbox; selection: DataTableSelection<T>; selectedCount: number; exportRows: (() => void) | null
type DataTableSelection: keys: readonly LazyItemKey[]; rows: readonly T[]; isAll: boolean; clear: () => void
type DataTableSelectionTools: count: number; selectAll: (() => void) | null; totalItems: number; copy: (() => Promise<void>) | null; keys: readonly LazyItemKey[]; rows: readonly T[]; isAll: boolean; clear: () => void
type DataTableSortChoice: value: string; label: string; column: string; descending: boolean
type DecayAnimationSpec: valueAt(elapsed: number, from: number, initialVelocity: number): { value: number; velocity: number }; durationOf(initialVelocity: number): number; targetOf(from: number, initialVelocity: number): number
type DecorationBox = (field: Content, state: S) => void
type DefinedTheme: theme: T & AppTheme<Copy>; ThemeScope: (changes: X & ScopeOptions, content: Content) => void; useTheme: () => T & AppTheme<Copy>
type DelayedVisibleOptions: delayMillis?: number; minVisibleMillis?: number
type DisclosureState: isExpanded: boolean; isEnabled: boolean
type DragAnnouncements: instructions?: string; pickedUp?: (label: string, targets: number) => string; over?: (label: string, target: string) => string; dropped?: (label: string, target: string) => string; cancelled?: (label: string) => string
type DragDetection: orientation?: "horizontal" | "vertical"; startImmediately?: boolean
type DragKind: name: string; data?: T
type DraggableAnchors = Partial<Record<T, number>>
type DraggableSheet: state: SheetState; panel: ModifierChain; scrim: ModifierChain; handle: ModifierChain; content: ModifierChain; onShown: (panel: HTMLElement) => () => void; toggle: () => void
type DrawBlock = (scope: DrawScope) => void
type DrawerMotion: duration?: string; easing?: string
type DropEvent: kind: AnyKind; position: PointerOffset; isFromOutside: boolean
type Easing: (fraction: number): number; readonly css?: string
type ElementAnimationSpec = AnimationSpec | ((element: HTMLElement) => AnimationSpec)
type ElementRef: current: E | null
type EmbedProps: src: string; title: string; allow?: string; sandbox?: string; modifier?
type ErrorListener = (report: ErrorReport) => void
type ErrorMoment = "compose" | "effect" | "event" | "load"
type ErrorReport: error: unknown; during: "compose" | "effect" | "event" | "load"; composables: readonly string[]; isHandled: boolean
type Expansion: isPresent: boolean; modifier: ModifierChain
type ExponentialDecayOptions: frictionMultiplier?: number; absVelocityThreshold?: number
type ExtendedModifier = ModifierChain & { [K in keyof M]: (...args: Rest<M[K]>) => ExtendedModifier<M> }
type FieldIds: id: string | null; labelId: string | null; messageId: string | null
type FieldOptions: label: string; error?: string | null; supportingText?: string | null
type FieldPath = PathOf<T, `${number}`>
type FocusState: isFocused: boolean; hasFocus: boolean
type FocusTarget = FocusRequester | "cancel"
type FontFamily: family: string; files?: readonly (string | FontFile)[]; fallback?: string; metrics?: FontMetrics
type FontFile: src: string | FontFile; weight?: number | string; style?: "normal" | "italic"; unicodeRange?: string; metrics?: FontMetrics
type FontMetrics: unitsPerEm: number; ascent: number; descent: number; lineGap: number; letterWidth?: number; boldLetterWidth?: number
type FormChanges = T extends readonly unknown[] | Date | Blob ? T : T extends object ? { [K in keyof T]?: FormChanges<T[K]> } : T
type FormConnection: submit: () => Promise<boolean>; leave: (name: string) => void; reset: () => void; wrongPaths: readonly string[]; errorSummary: string | null
type FormErrors = Readonly<Record<string, FormMessage | null | undefined>>
type FormFieldInfo: value: V; error: string | null; isTouched: boolean; isChanged: boolean; isChecking: boolean
type FormFieldProps: name: string; error: string | null; invalid: boolean; onBlur: () => void; required?: boolean
type FormMessage = string | (() => string)
type FormProps: onSubmit?: () => void; state?: FormConnection; label?: string; modifier?
type FormRules = { readonly [P in RulePath<T>]?: AnyRule<ValueAt<T, P>, T> | readonly AnyRule<ValueAt<T, P>, T>[] }
type FormSaving: except?: readonly FieldPath<T>[]; saver?: Saver<T, any>
type FormScope: launch(block: (signal: AbortSignal) => Promise<void> | void): { cancel(): void }
type FrameClock: requestFrame(callback: (time: number) => void): () => void
type GlobalStyles: [selector: string]: CssProperties | GlobalStyles
type GraphicsLayer: translationX?: Size; translationY?: Size; scaleX?: number; scaleY?: number; rotationX?: number; rotationY?: number; rotationZ?: number; alpha?: number; transformOrigin?: string; cameraDistance?: number; blur?: Size
type HeaderState: sorted: "ascending" | "descending" | null
type ImageSource: srcSet: string; type?: string; media?: string; sizes?: string
type InfiniteAnimationProps: animationSpec?; label?: string
type InputTransformation = (text: string) => string
type Interaction: kind: "drag" | "focus" | "hover" | "press"; active: boolean
type InteractionKind = "hover" | "focus" | "press" | "drag"
type ItemKey = string | number
type Job: cancel(): void
type KeyHandler = (event: KeyboardEvent) => boolean | void
type Keyframe: at: number; fraction?: number; value?: number; easing?: Easing
type KeyframesOptions: frames: Keyframe[]; durationMillis?: number; delayMillis?: number
type LaunchedScope: signal: AbortSignal
type LayoutCoordinates: size: LayoutSize; positionInWindow: { x: number; y: number }; positionInRoot: { x: number; y: number }
type LayoutProps: measurePolicy: MeasurePolicy; as?: TagName; modifier?
type LayoutSize: width: number; height: number
type LazyComposable: preload(): Promise<void>
type LazyGridItemOptions: span?: LazySpan; key?: LazyItemKey; contentType?: LazyItemKey
type LazyGridItemsOptions: span?: (item: T, index: number) => LazySpan; key?: (item: T, index: number) => LazyItemKey; contentType?: (item: T, index: number) => LazyItemKey | undefined
type LazyGridState = LazyListState
type LazyItemKey = string | number
type LazyItemOptions: key?: LazyItemKey; contentType?: LazyItemKey
type LazyItemsOptions: key?: (item: T, index: number) => LazyItemKey; contentType?: (item: T, index: number) => LazyItemKey | undefined
type LazyLayoutProps: state?: LazyListState; label?: string; contentPadding?; estimatedItemSize?: number; initialItemCount?: number; keepAllItems?: boolean; modifier?
type LazyListItemInfo: index: number; key: LazyItemKey; offset: number; size: number
type LazyListLayoutInfo: visibleItemsInfo: LazyListItemInfo[]; viewportSize: number; totalItemsCount: number
type LazyListScope: stickyHeader(content: Content): void; stickyHeader(options: LazyItemOptions, content: Content): void
type LazySpan = number | "full"
type LoadChildren = (node: TreeNode<T>, signal: AbortSignal) => Promise<readonly TreeNode<T>[]>
type LoadContext: params: Params; locale: string; signal: AbortSignal
type LoadState: status: "idle" or "loading" or "error"; error?: unknown
type LocalPaging: labels: PaginationLabels; pageSizes?: readonly number[]
type ManualFrameClock: advanceBy(millis: number): void; readonly isActive: boolean
type MarqueeOptions: velocity?: number; iterations?: number; delay?: number
type Measurable: element: HTMLElement; measure: (constraints?: Constraints) => Placeable
type MeasurePolicy = (measurables: Measurable[], constraints: { maxWidth: number }) => MeasureResult
type MeasureResult: width: number; height: number
type MenuItemState: isEnabled: boolean
type MutableState: value: T
type NativeMenuPlace = "fields" | "links" | "images"
type NavigationBlocker: pending: string | null; proceed?: () => void; stay?: () => void
type NavigationDirection = "forward" | "back" | "replace"
type NestedScrollSource = "wheel" | "touch" | "fling" | "other"
type NumberRange: min?: number; max?: number
type NumberRules: min?: number; max?: number; step?: number
type NumberTransformationOptions: locale: string; maximumFractionDigits?: number
type NumberedPage: items: T[]; page: number; pageSize: number; totalItems: number
type NumberedSource = (page: number, pageSize: number, signal: AbortSignal) => Promise<NumberedPage<T>>
type OffsetMapping: originalToTransformed(offset: number): number; transformedToOriginal(offset: number): number
type OnVisibleProps: watch: unknown; margin?: string
type OptionContent = (option: T, state: OptionState) => void
type OptionId = string | number
type OptionReaders: optionId?: (option: T) => Id; optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined
type OptionReaders: optionSearchText?: (option: T) => string
type OptionSource: options: readonly T[]; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void
type OptionState: isActive: boolean; isSelected: boolean; isEnabled: boolean; query: string
type Orientation = "horizontal" | "vertical"
type OtpCell: index: number; character: string; isActive: boolean; hasCaret: boolean; isEnabled: boolean; isInvalid: boolean
type OverlaySpec = ElementAnimationSpec
type OwnOptionReaders: optionId: (option: T) => Id; optionLabel: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined
type OwnOptionReaders: optionSearchText?: (option: T) => string
type PageMeta: title?: string; description?: string; image?: string; type?: "website" | "article"; noindex?: boolean; jsonLd?: object | object[]
type PageMetaBuilder = (props: PageProps<L>) => PageMeta
type PageProps: params: Params; locale: string; data: LoadedData<L>
type PageRendering = "export" | "server" | "browser"
type PageSlot = number | "gap"
type PageState: isCurrent: boolean; isEnabled: boolean
type PageStep = "first" | "previous" | "next" | "last"
type PageStyle: theme?: AppTheme<any>; themes?: AppTheme<any>[]; globalStyles?: GlobalStyles
type PageSwap = (swap: () => void, navigation: { direction: NavigationDirection }) => void
type PageTransitionKind = "none" | "fade" | "slide"
type PageTransitionProps: transition?: "fade" | "none" | "slide"; animationSpec?; modifier?
type PagerScope: launch(block: (signal: AbortSignal) => Promise<void> | void): { cancel(): void }
type PagerStateOptions: pageCount: number; initialPage?: number
type PaginationLabels: navigation: string; first: string; previous: string; next: string; last: string; page: (page: number) => string; position: (page: number, pageCount: number) => string; pageSize?: string; range?: (from: number, to: number, totalItems: number) => string
type PaginationState: page: number; pageSize: number; sort: SortOrder | null; hrefFor: (page: number) => string; onPageChange: (page: number) => void; onPageSizeChange: (pageSize: number) => void; onSortChange: (sort: SortOrder | null) => void; pageSizes?: readonly number[]
type PagingSource = (cursor: string | null, signal: AbortSignal) => Promise<CursorPage<T>>
type Params = Record<string, string>
type PhysicalSide = "top" | "bottom" | "left" | "right"
type PickerBehavior: label: string; options: readonly T[]; labelFor?: (id: Id) => string | undefined; clearable?: boolean; enabled?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; optionId?: (option: T) => Id; optionLabel?: (option: T) => string
type PickerBehavior: optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
type PickerBehavior: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void
type PickerFieldBox = (trigger: Content, state: PickerFieldState<T, Id>) => void
type PickerFieldState: chosen: readonly ChosenOption<T, Id>[]; text: string; isEmpty: boolean; isExpanded: boolean; isEnabled: boolean; isInvalid: boolean; boxModifier: ModifierChain; clear: () => void; labels: SelectLabels
type PickerListLook: statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void
type PickerPanelLook: panelModifier?: ModifierChain; sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">; searchModifier?: ModifierChain; searchBox?: (search: Content, state: PickerPanelState) => void
type PickerPanelLook: footer?: (state: PickerPanelState) => void; maxHeight?: number; statusContent?: (status: PickerStatus) => void; listModifier?: ModifierChain; optionModifier?: ModifierChain | ((option: T, state: OptionState) => ModifierChain); groupHeading?: (group: string) => void
type PickerPanelLook: enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?; side?: "bottom" | "end" | "start" | "top"; gap?: number
type PickerPanelState: isSheet: boolean; query: string; isLoading: boolean; isFull: boolean; chosenCount: number; addableCount: number; chooseShown: () => void; clear: () => void; clearQuery: () => void; close: () => void; labels: SelectLabels
type PickerStatus: kind: "loading" | "more" | "empty" | "failed"; text: string; query: string; labels: SelectLabels; retry?: () => void
type Placeable: width: number; height: number; place: (x: number, y: number) => void
type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other"
type PluralForms = { other: string } & { [C in PluralCategory]?: string }
type Point: x: number; y: number
type PointerInputScope: readonly element: HTMLElement; readonly size: LayoutSize; readonly signal: AbortSignal; on<K extends keyof HTMLElementEventMap>(type: K, handler: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions): void; capture(event: PointerEvent): void
type PointerInputScope: positionOf(event: MouseEvent): PointerOffset
type PointerOffset: x: number; y: number
type PopupAlign = "start" | "center" | "end"
type PopupAnchor: current?: E | null; x?: number; y?: number
type PopupMotion: enter?: EnterTransition | ((side: PhysicalSide) => EnterTransition); exit?: ExitTransition | ((side: PhysicalSide) => ExitTransition); animationSpec?
type PopupPlacement: side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number
type PopupSide = "top" | "bottom" | "start" | "end"
type ProduceStateScope: value: T; signal: AbortSignal
type RadioState: isSelected: boolean; isEnabled: boolean
type RangeThumb: end: "end" | "start"; isDragging: boolean; isEnabled: boolean; value: number; fraction: number
type RatingMark: place: number; fill: number
type RemoteOptions: options: readonly T[]; onQueryChange: (query: string) => void; loading: boolean; failed: boolean; onRetry: () => void; filter: "none"; onLoadMore?: () => void
type ReorderLabels: instructions?: string; pickedUp?: (item: T, position: number, count: number) => string; moved?: (item: T, position: number, count: number, list: string) => string; dropped?: (item: T, position: number, count: number, list: string) => string; cancelled?: (item: T) => string
type ReorderTransfer: item: T; from: { list: ListId; index: number }; to: { list: ListId; index: number }
type ReorderableContent = (item: T, scope: ReorderableItemScope) => void
type ReorderableItemScope: readonly index: number; readonly isDragging: boolean; dragHandle(label: string): ModifierChain; moveTo(index: number): void
type RepeatOptions: repeatMode?: "restart" | "reverse"; initialStartOffset?: number
type RetainOptions: onRelease?: (value: T) => void
type RouteMatch: path: string; locale: string; params: Params; route: Route | null; status: 200 | 404
type RowOrder: value?: (row: T) => SortValue; compare?: (a: T, b: T) => number; descending?: boolean
type RowState: isSelected: boolean
type Rule = (value: V, context: RuleContext<T>) => FormMessage | null | undefined | false
type RuleContext: values: T; path: string; sibling: (name: string) => unknown
type RulePath = PathOf<T, "*">
type SavedForm: values: T; touched: readonly string[]
type Saver: save(value: Original): Saved | undefined; restore(saved: Saved): Original | undefined
type SchemaIssue: message: string; path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined
type SchemaResult: value?: Output; issues?: undefined or readonly SchemaIssue[]
type ScopeOptions: mode?: "light" | "dark"; as?: TagName
type ScrollEnds: start: boolean; end: boolean
type ScrollEndsOptions: orientation?: "horizontal" | "vertical"; key?: unknown
type SearchableOption: id: Id; label: string; description?: string; icon?: Content; enabled?: boolean; group?: string
type SecureTextFieldState: isVisible: boolean; toggleVisibility: () => void; isFocused: boolean; isEnabled: boolean; isInvalid: boolean
type SelectLabels: search: string; clear: string; close: string; done: string; loading: string; empty: string; failed: string; retry: string; results: (count: number, hasMore: boolean) => string; chosen: (count: number) => string; remove: (label: string) => string; removed: (label: string) => string
type SelectLabels: chooseAll: (count: number) => string; limit: (max: number) => string
type SelectOption: value: string; label: string; enabled?: boolean
type SelectOptionGroup: label: string; options: readonly SelectOption[]; enabled?: boolean
type SelectState: label: string; isEnabled: boolean; selected?: SelectOption
type SemanticsProps: label?: string; description?: string; stateDescription?: string; role?: string; heading?: boolean | 1 | 2 | 3 | 4 | 5 | 6; liveRegion?: "polite" | "assertive"; selected?: boolean; checked?: boolean | "mixed"; disabled?: boolean; expanded?: boolean; hidden?: boolean
type SemanticsProps: invalid?: boolean; progress?: { value?: number; min?: number; max?: number }; actions?: string[]
type ServerLoadContext: request: Request; cookies: Cookies; response: { status: number; headers: Headers }; params: Params; locale: string; signal: AbortSignal
type ServerPaging: page: number; pageSize: number; totalItems: number; labels: PaginationLabels; hrefFor?: (page: number) => string; onPageChange?: (page: number) => void; pageSizes?: readonly number[]; onPageSizeChange?: (pageSize: number) => void; siblings?: number; sort?: SortOrder | null
type ServerPaging: onSortChange?: (sort: SortOrder | null) => void
type SeveralChoices: value: readonly Id[]; onValueChange: (ids: Id[], options: T[]) => void; maxChosen?: number
type SharedElementOptions: key: SharedKey; visible?: boolean; animationSpec?; zIndex?: number
type SharedTransitionLayoutProps: animationSpec?
type SheetEdge = "top" | "right" | "bottom" | "left"
type SheetValue = "hidden" | "partial" | "expanded"
type Sides: horizontal?: Size; vertical?: Size; top?: Size; right?: Size; bottom?: Size; left?: Size
type SingleChoice: value: Id | null; onValueChange: (id: Id | null, option: T | null) => void
type SiteConfig: name: string; url?: string; image?: string
type Size = number | string
type SizeTransform: animationSpec?; clip?: boolean
type SliderEnd = "start" | "end"
type SliderMark: isInside: boolean; value: number; fraction: number
type SliderOrientation = "horizontal" | "vertical"
type SliderPoint: value: number; fraction: number
type SliderRange: start: number; end: number
type SliderSlots: track?: Content; fill?: Content; thumb?: (state: Thumb) => void; mark?: (mark: SliderMark) => void; marks?: readonly number[]; thumbSize?: number
type SliderThumb: isDragging: boolean; isEnabled: boolean; value: number; fraction: number
type SnackbarActions: act: () => void; dismiss: () => void
type SnackbarMessage: text: string; action?: { label: string; onClick: () => void }; dismissLabel?: string
type SnapshotMutationPolicy: equivalent(current: T, next: T): boolean
type SnapshotStateList: addAll(items: Iterable<T>): void; replaceAll(items: Iterable<T>): void; remove(item: T): boolean; removeIf(predicate: (item: T, index: number) => boolean): number; clear(): void
type SortOrder: column: string; descending: boolean
type SortValue = string | number | boolean | Date | null | undefined
type SpeedDialDirection = "up" | "down" | "start" | "end"
type SpeedDialState: isExpanded: boolean
type SpringOptions: dampingRatio?: number; stiffness?: number; visibilityThreshold?: number
type StandardSchema: ~standard: { readonly version: 1; readonly vendor: string; readonly validate: (value: unknown) => SchemaResult<Output> | Promise<SchemaResult<Output>>; readonly types …
type State: value: T
type Step: label: string; id?: string; description?: string; optional?: boolean; status?: "current" | "done" | "error" | "upcoming"; enabled?: boolean
type StepButtonState: direction: "decrease" | "increase"; isEnabled: boolean
type StepDirection = "decrease" | "increase"
type StepLabels: done: string; error: string; optional: string
type StepNavigation = "back" | "free" | "none"
type StepState: index: number; count: number; status: "current" | "done" | "error" | "upcoming"; isCurrent: boolean; isClickable: boolean
type StepStatus = "done" | "current" | "upcoming" | "error"
type StringResources: stringResource: (key: KeysOf<T, string>, ...args: Args) => string; getString: (locale: string, key: KeysOf<T, string>, ...args: Args) => string; pluralStringResource: (key: KeysOf<T, PluralForms>, quantity: number, ...args: Args) => string
type StringResources: getPluralString: (locale: string, key: KeysOf<T, PluralForms>, quantity: number, ...args: Args) => string; stringArrayResource: (key: KeysOf<T, readonly string[]>) => readonly string[]; getStringArray: (locale: string, key: KeysOf<T, readonly string[]>) => readonly string[]
type SubcomposeMeasureScope: subcompose: (slotId: string | number, content: Content) => Measurable[]
type SubmitContext: signal: AbortSignal; changes: FormChanges<T>
type SubmitResult: errors?: FormErrors | null
type SubmittedChoiceProps: name?: string; value?: string; required?: boolean; enabled?: boolean; contentDescription?: string; inputModifier?: ModifierChain; modifier?
type Subscribable: subscribe(listener: (value: T) => void): (() => void) | { unsubscribe(): void }
type Suggestions: options: readonly T[]; isLoading: boolean; error: unknown
type TabState: isSelected: boolean; isEnabled: boolean
type TableDensity = "comfortable" | "compact"
type TableSort: column: string; descending: boolean
type TagName = keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap
type TextFieldState: isFocused: boolean; isEnabled: boolean; isInvalid: boolean
type TextInputBehavior: value: string; onValueChange: (value: string) => void; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean
type ThemeChanges: colors?: { [N in C]?: ColorValue<T> }; fonts?: { [N in F]?: Derived<T> | Font }; text?: { [N in keyof S]?: { [P in keyof S[N]]?: P extends TextPart ? TextValue<F, T>[P] : never } }; space?: { [N in Sp]?: SizeValue<T> }; corners?: { [N in Co]?: SizeValue<T> }
type ThemeChanges: shadows?: { [N in Sh]?: Derived<T> }; motion?: { [N in M]?: SizeValue<T> }; groups?: { [K in keyof G]?: { [N in keyof G[K]]?: OwnValue<T> } }
type ThemeTokens: colors: Named<C>; fonts: Named<F>; text: { readonly [N in keyof S]: PartsOf<S[N]> }; space: Named<Sp>; corners: Named<Co>; shadows: Named<Sh>; motion: Named<M>
type ToggleButtonState: isChecked: boolean; isEnabled: boolean; isLoading: boolean
type ToggleState: isChecked: boolean; isEnabled: boolean
type ToggleableState = "on" | "off" | "indeterminate"
type TransferColumn: label: string; count: number; checkedCount: number; allChecked: "indeterminate" | "off" | "on"; checkAll: (checked: boolean) => void
type TransferLabels: available: string; chosen: string; move?: (to: string, all: boolean) => string; moved?: (count: number, to: string) => string
type TransferOptionState: isChecked: boolean; isEnabled: boolean
type TransferSide = "available" | "chosen"
type TransferState = Record<TransferSide, TransferColumn>
type TransformChange: zoom: number; pan: PointerOffset; rotation: number; centroid: PointerOffset
type TransformedText: text: string; offsetMapping: OffsetMapping
type TransitionAnimationProps: transitionSpec?: (segment: TransitionSegment<S>) => AnimationSpec; label?: string
type TransitionSegment: initialState: S; targetState: S
type TreeBehavior: nodes: readonly TreeNode<T>[]; label: string; state?: TreeState<T>; selected?: readonly string[]; onSelectedChange?: (ids: string[]) => void; selectionMode?: "single" | "multiple"; checked?: readonly string[]; onCheckedChange?: (ids: string[]) => void
type TreeBehavior: onOpen?: (node: TreeNode<T>) => void; loadChildren?: LoadChildren<T>; onRename?: (node: TreeNode<T>, name: string) => void; onMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void
type TreeBehavior: canMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => boolean; expandOnClick?: boolean; scroll?: "page" | "self"; lazyFrom?: number; animationSpec?
type TreeLabels: rename: (name: string) => string; loading: string; loaded: (name: string, count: number) => string; failed: (name: string) => string; cut: (names: readonly string[]) => string; moved: (names: readonly string[], target: string | null) => string
type TreeNodeState: level: number; isBranch: boolean; isExpanded: boolean; isSelected: boolean; checked: "indeterminate" | "off" | "on"; isEnabled: boolean; isLoading: boolean; hasFailed: boolean; isRenaming: boolean; isDropTarget: boolean; isCut: boolean
type TreeStateOptions: initiallyExpanded?: readonly string[]
type TriState: isIndeterminate: boolean; isChecked: boolean; isEnabled: boolean
type TweenOptions: delayMillis?: number; easing?: Easing
type TwoWayConverter: convertToVector(value: T): number[]; convertFromVector(vector: number[]): T; reset?(): void
type ValueAt = P extends "" ? T : P extends `${infer K}.${infer Rest}` ? ValueAt<Part<T, K>, Rest> : Part<T, P>
type VisibleRange: from?: "lg" | "md" | "sm" | "xl"; until?: "lg" | "md" | "sm" | "xl"; display?: string
type VisualTransformation: filter(value: string): TransformedText; clean?(typed: string, atStart: boolean): string; limit?(value: string): string; isPassword?: boolean
type WithModifier: modifier?
type WithTag: as?: TagName; modifier?
```

Types of options that are written out above: AnchoredDraggableModifierOptions, AnchoredDraggableOptions, AnimateItemOptions, AnimatedContentProps, AnimatedItemsProps, AppOptions, Attachment, BarScrollOptions, BasicAvatarGroupProps, BasicAvatarProps, BasicBadgedBoxProps, BasicBreadcrumbsProps, BasicButtonProps, BasicCheckboxProps, BasicComboboxProps, BasicContextMenuProps, BasicDataTableProps, BasicDialogProps, BasicDisclosureProps, BasicDismissibleNavigationDrawerProps, BasicMenuItemProps, BasicMenuProps, BasicMenuRadioItemProps, BasicMenubarMenuProps, BasicModalNavigationDrawerProps, BasicMultiSelectProps, BasicNumberStepperProps, BasicOtpFieldProps, BasicPaginationProps, BasicPopupProps, BasicRadioGroupProps, BasicRadioProps, BasicRangeSliderProps, BasicRatingProps, BasicSearchableSelectProps, BasicSecureTextFieldProps, BasicSelectProps, BasicSliderProps, BasicSpeedDialProps, BasicStepperProps, BasicSubMenuProps, BasicSwitchProps, BasicTableProps, BasicTabsProps, BasicTextAreaProps, BasicTextCounterProps, BasicTextFieldProps, BasicTextProps, BasicToggleButtonGroupProps, BasicToggleButtonProps, BasicTooltipProps, BasicTransferListProps, BasicTreeViewProps, BasicTriStateCheckboxProps, BoxWithConstraintsProps, ClickableOptions, ColumnDrag, CombinedClickableOptions, DataTableStateOptions, DataTableView, DragAndDropSourceOptions, DragAndDropTargetOptions, DragGestures, Draggable2DOptions, DraggableOptions, DraggableSheetOptions, ElementProps, ErrorBoundaryProps, ExpandableContentProps, ExpansionOptions, Field, FocusGroupOptions, FocusProperties, FormOptions, GridProps, HostProps, IconProps, ImageProps, LazyColumnProps, LazyComposableOptions, LazyRowProps, LazyVerticalGridProps, LinkProps, NestedScrollConnection, PagerOptions, PagerProps, PaginationOptions, RememberFormOptions, RemoteOptionsConfig, ReorderableGridProps, ReorderableProps, RowProps, SaveableOptions, ScrollToTabOptions, SelectableGroupOptions, SelectableOptions, SharedBoundsOptions, StaggeredGridProps, SubcomposeLayoutProps, SuggestionOptions, TapGestures, TextStyle, ToggleableOptions, TransformGestures, TransformableOptions, TreeNode, TriStateToggleableOptions, VideoProps
