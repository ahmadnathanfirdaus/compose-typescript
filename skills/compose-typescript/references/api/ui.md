# compose-typescript/ui

## Composables

```text
Accordion(props, content: Content)
Accordion props: title: string; titleStyle?: TextStyle; group?: string; initiallyOpen?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, icon? }; parts?: { arrow?, content?, header?, title? }; animationSpec?
AlertDialog(props, content?: Content)
AlertDialog props: title: string; confirmLabel: string; onConfirm: () => void; open: boolean; onDismissRequest: () => void; text?: string; icon?: Content; dismissLabel?: string; onDismiss?: () => void; destructive?: boolean; pending?: boolean; confirmEnabled?: boolean
AlertDialog props: dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, icon? }; parts?: { actions?, icon?, scrim?, text?, title? }
AssistChip(p)
AssistChip p: label: string; leadingIcon?: Content; trailingIcon?: Content; elevated?: boolean; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?
AssistChip p: colors?: { border?, container?, content?, edge?, selected?, selectedContent? }; parts?: { check?, remove?, text? }
Autocomplete(props)
Autocomplete props: value: string; onValueChange: (value: string) => void; options: readonly T[]; onSelect: (option: T) => void; label: string; chips?: Content; optionContent?: (option: T, query: string) => void; placeholder?: string; autocomplete?: string; optionText?: (option: T) => string
Autocomplete props: optionKey?: (option: T) => string | number; optionEnabled?: (option: T) => boolean; isSelected?: (option: T) => boolean; accepts?: "any" | "listed" | "select"; chosenText?: string; filter?: "contains" | "none" | ((option: T, query: string) => boolean)
Autocomplete props: onQueryChange?: (query: string) => void; multiple?: boolean; onRemoveLast?: () => void; loading?: boolean; loadingText?: string; emptyText?: string; resultsText?: (count: number) => string; enabled?: boolean; readOnly?: boolean; onSubmit?: () => void; maxOptions?: number
Autocomplete props: modifier?; animationSpec?; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; name?: string; leadingIcon?: Content; trailingIcon?: Content; prefix?: string; suffix?: string; variant?: "filled" | "outlined"; shape?; textStyle?; contentPadding?
Autocomplete props: colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }; parts?: { arrow?, check?, counter?, field?, icon?, input?, label?, list?, message?, option?, prefix?, suffix? }; visualTransformation?: VisualTransformation
Autocomplete props: inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean
Avatar(props)
Avatar props: name: string; src?: string | null; srcSet?: string; sizes?: string; size?: AvatarSize | number; icon?: Content; status?: "away" | "busy" | "offline" | "online"; decorative?: boolean; priority?: boolean; labels?: Partial<AvatarLabels>; modifier?; shape?; textStyle?; contentPadding?
Avatar props: colors?: { border?, container?, content? }; parts?: { icon?, initials?, picture?, status? }
AvatarGroup(props)
AvatarGroup props: label: string; avatars: readonly Omit<AvatarProps, "size" | "decorative">[]; max?: number; total?: number; size?: AvatarSize | number; onMoreClick?: () => void; labels?: Partial<AvatarLabels>; modifier?; shape?; textStyle?; contentPadding?
AvatarGroup props: colors?: { border?, container?, content?, edge? }; parts?: { avatar?, more? }
Badge(props?)
Badge props: count?: number; max?: number; color?: string; contentColor?: string; label?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
BadgedBox(p: { badge: Content; modifier? }, content: Content)
BottomAppBar(props, actions: Content)
BottomAppBar props: label?: string; floatingActionButton?: Content; hideOnScroll?: boolean; color?: string; contentColor?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
BottomSheetScaffold(props, content: Content)
BottomSheetScaffold props: sheetContent: Content; sheetLabel: string; dragHandleLabel: string; sheetPeekHeight?: number; sheetModifier?: WithModifier["modifier"]; state?: SheetState; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, handle? }
BottomSheetScaffold props: parts?: { handle?, sheet? }
Breadcrumbs(props)
Breadcrumbs props: items: readonly BreadcrumbItem[]; label?: string; moreLabel?: string; separator?: Content; maxItems?: number; structuredData?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, icon?, link? }; parts?: { current?, link?, more?, separator? }
BulletList(props?, content: Content)
BulletList props: marker?: string; gap?: Size; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, icon? }
Button(props, content: Content)
Button props: variant?: "elevated" | "filled" | "outlined" | "text" | "tonal"; size?: "large" | "medium" | "small"; leadingIcon?: Content; trailingIcon?: Content; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?; shape?
Button props: textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { icon?, spinner? }
ButtonGroup(p: { label?: string; connected?: boolean; gap?: Size; modifier? }, content: Content)
Card(props?, content: Content)
Card props: variant?: "elevated" | "filled" | "outlined"; contentPadding?; verticalArrangement?: Arrangement; horizontalAlignment?: string; modifier?; as?: TagName; shape?; textStyle?; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean
Card props: contentDescription?: string; color?: string; contentColor?: string; border?: BorderStroke; shadowElevation?: Elevation; selected?: boolean; role?: string; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }
Carousel(props, item: (item: T) => void)
Carousel props: label: string; items: T[]; itemKey: (item: T) => string | number; previousLabel: string; nextLabel: string; variant?: "full-screen" | "hero" | "multi-browse" | "uncontained"; itemWidth?: Size; gap?: Size; itemShape?: Size; controls?: boolean; state?: CarouselState
Carousel props: indicatorLabel?: (position: number, count: number) => string; autoplay?: CarouselAutoplay; lazy?: boolean; modifier?; textStyle?; colors?: { content?, indicator?, selected? }; parts?: { controls?, indicator?, track? }
Checkbox(p)
Checkbox p: checked: boolean; onCheckedChange: (checked: boolean) => void; label: string; hideLabel?: boolean; enabled?: boolean; name?: string; value?: string; required?: boolean; modifier?; shape?; textStyle?; contentPadding?
Checkbox p: colors?: { border?, container?, error?, label?, selected?, selectedContent? }; parts?: { box?, label?, message? }; error?: string | null; supportingText?: string; animationSpec?
ChipGroup(p, content: Content)
ChipGroup p: label: string; selection?: "multiple" | "none" | "single"; scrollable?: boolean; gap?: Size; modifier?
CircularProgressIndicator(props)
CircularProgressIndicator props: label: string; size?: number; strokeWidth?: number; progress?: number; valueText?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { indicator?, track? }
CodeBlock(props)
CodeBlock props: code: string; title?: string; label?: string; language?: string; highlight?: (code: string, language: string | undefined) => void; wrap?: boolean; maxHeight?: number; copyLabel?: string; copiedLabel?: string; modifier?; shape?; textStyle?; contentPadding?
CodeBlock props: colors?: { border?, container?, content?, label? }; parts?: { code?, copy?, title? }
ComposeUiTheme(options, content: Content)
ComposeUiTheme options: colors?: { [N in C]?: ColorValue<T> }; fonts?: { [N in F]?: Derived<T> | Font }; text?: { [N in keyof S]?: { [P in keyof S[N]]?: P extends TextPart ? TextValue<F, T>[P] : never } }; space?: { [N in Sp]?: SizeValue<T> }; corners?: { [N in Co]?: SizeValue<T> }
ComposeUiTheme options: shadows?: { [N in Sh]?: Derived<T> }; motion?: { [N in M]?: SizeValue<T> }; groups?: { [K in keyof G]?: { [N in keyof G[K]]?: OwnValue<T> } }; mode?: "light" | "dark"; as?: TagName; density?: "comfortable" | "compact"; components?: Partial<ComponentLooks>
ContextMenuArea(p, content: Content)
ContextMenuArea p: label: string; menu: (target: ContextMenuTarget<T>) => void or (target: ContextMenuTarget<T | undefined>) => void; enabled?: boolean; allowNative?: readonly NativeMenuPlace[]; includeOuter?: boolean; as?: TagName; modifier?; shape?; textStyle?; contentPadding?
ContextMenuArea p: colors?: { border?, container?, content?, edge? }; parts?: {  }; menuModifier?: ModifierChain; onlyItems?: true or false
DataTable(props)
DataTable props: caption: string; columns: readonly DataColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => LazyItemKey; hideCaption?: boolean; pagination?: LocalPaging | (ServerPaging & PaginationLook); searchable?: boolean; selectionActions?: (selection: DataTableSelection<T>) => void
DataTable props: exportFileName?: string; hasViewMenu?: boolean; hasColumnMenu?: boolean; toolbar?: Content; onRetry?: () => void; verticalAlign?: "top" | "middle"; rowModifier?: (row: T, state: { isSelected: boolean }) => ModifierChain | undefined; labels?: Partial<DataTableLabels>
DataTable props: state?: DataTableState; onQueryChange?: (query: DataTableQuery) => void; selectable?: boolean; rowDetails?: (row: T) => void; rowLabel?: (row: T) => string; onExport?: (query: DataTableQuery) => void; loading?: boolean; loadingRows?: number; empty?: string | Content
DataTable props: failed?: string | Content | null; maxHeight?: Size; cardsBelow?: number | false; navigation?: "table" | "grid"; lazyFrom?: number; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, headerContainer?, indicator?, label?, selected? }
DataTable props: parts?: { caption?, cell?, filters?, footer?, frame?, group?, head?, headCell?, pagination?, row?, selectionBar?, sortButton?, toolbar? }; animationSpec?
Dialog(props, content: Content)
Dialog props: label: string; open: boolean; onDismissRequest: () => void; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { scrim? }
DismissibleNavigationDrawer(props, content: Content)
DismissibleNavigationDrawer props: open: boolean; label: string; width?: Size; color?: string; contentColor?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
Divider(p?: { color?: string; thickness?: Size; modifier?; colors?: { border? } })
Drawer(props, content: Content)
Drawer props: label: string; open: boolean; onDismissRequest: () => void; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { scrim? }
DropdownMenu(p, content: Content)
DropdownMenu p: expanded: boolean; onDismissRequest: () => void; label: string; align?: "start" | "end"; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }
DropdownMenuCheckboxItem(props, content: Content)
DropdownMenuCheckboxItem props: checked: boolean; onCheckedChange: (checked: boolean) => void; enabled?: boolean; leadingIcon?: Content; trailingIcon?: Content; shortcut?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, icon? }
DropdownMenuCheckboxItem props: parts?: { arrow?, check?, shortcut? }
DropdownMenuGroup(props, content: Content)
DropdownMenuGroup props: label: string; hideLabel?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { label? }; parts?: { label? }
DropdownMenuItem(props, content: Content)
DropdownMenuItem props: onClick: () => void; enabled?: boolean; leadingIcon?: Content; trailingIcon?: Content; shortcut?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, icon? }; parts?: { arrow?, check?, shortcut? }
DropdownMenuRadioItem(props, content: Content)
DropdownMenuRadioItem props: selected: boolean; onClick: () => void; enabled?: boolean; leadingIcon?: Content; trailingIcon?: Content; shortcut?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, icon? }; parts?: { arrow?, check?, shortcut? }
DropdownSubMenu(props, content: Content)
DropdownSubMenu props: label: string; enabled?: boolean; leadingIcon?: Content; trailingIcon?: Content; shortcut?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, icon? }; parts?: { arrow?, check?, shortcut? }
EmptyState(props)
EmptyState props: title?: string; text?: string | Content; icon?: Content; picture?: Content; actions?: Content; size?: "medium" | "small"; titleAs?: TagName; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, icon?, iconContainer?, label? }
EmptyState props: parts?: { actions?, icon?, text?, title? }
ExtendedFloatingActionButton(props)
ExtendedFloatingActionButton props: text: string; icon?: Content; expanded?: boolean; color?: string; contentColor?: string; shadowElevation?: Elevation; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?
ExtendedFloatingActionButton props: textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { label? }
FieldIconButton(props, icon: Content)
FieldIconButton props: contentDescription: string; onClick: () => void; enabled?: boolean; pressed?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
FilterChip(p)
FilterChip p: selected: boolean; label: string; selectedColor?: string; selectedContentColor?: string; showCheck?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }; parts?: { check?, remove?, text? }
FilterChip p: onClick?: () => void; locale?: string; enabled?: boolean; contentDescription?: string; leadingIcon?: Content; trailingIcon?: Content; elevated?: boolean
FloatingActionButton(props, icon: Content)
FloatingActionButton props: contentDescription: string; size?: "large" | "regular" | "small"; color?: string; contentColor?: string; shadowElevation?: Elevation; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean; modifier?; shape?; textStyle?; contentPadding?
FloatingActionButton props: colors?: { border?, container?, content?, edge? }
FullScreenDialog(props, content: Content)
FullScreenDialog props: label: string; open: boolean; onDismissRequest: () => void; onlyOnPhones?: boolean; onKeyEvent?: (event: KeyboardEvent) => boolean | void; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?
FullScreenDialog props: colors?: { border?, container?, content?, edge? }; parts?: { scrim? }
HighlightedText(text: string, props)
HighlightedText props: query: string; fontSize?: Size; fontWeight?: number; fontFamily?: string; letterSpacing?: Size; lineHeight?: number | string; modifier?; as?: TagName; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string
HighlightedText props: textAlign?: "start" | "center" | "end"; maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; selectable?: boolean; textStyle?; colors?: { content?, match? }; parts?: { match? }
HorizontalDivider(p?: { color?: string; thickness?: Size; modifier?; colors?: { border? } })
IconButton(props, content: Content)
IconButton props: contentDescription: string; variant?: "filled" | "outlined" | "standard" | "tonal"; size?: ButtonSize | number; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?; shape?; textStyle?; contentPadding?
IconButton props: colors?: { border?, container?, content?, edge? }; parts?: { icon?, spinner? }
IconToggleButton(props, content: Content)
IconToggleButton props: contentDescription: string; checked: boolean; onCheckedChange: (checked: boolean) => void; checkedVariant?: "filled" | "outlined" | "standard" | "tonal"; modifier?; enabled?: boolean; loading?: boolean; loadingLabel?: string; shape?; textStyle?; contentPadding?
IconToggleButton props: parts?: { icon?, spinner? }; variant?: "filled" | "outlined" | "standard" | "tonal"; size?: ButtonSize | number; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }
InfiniteList(props, itemContent: (item: T) => void)
InfiniteList props: pager: Pager<T>; labels: Partial<InfiniteListLabels> & Pick<InfiniteListLabels, "loadMore">; itemKey?: (item: T) => ItemKey; label?: string; gap?: Size; loading?: Content; loadingMore?: Content; empty?: Content; end?: Content
InfiniteList props: failed?: (error: unknown, retry: (() => void) | undefined, hasContent: boolean) => void; autoLoad?: boolean; lazy?: boolean; state?: LazyListState; estimatedItemSize?: number; modifier?; parts?: { end?, footer?, list?, more? }
InfiniteList props: columns?: Columns | { base?: Columns; sm?: Columns; md?: Columns; lg?: Columns; xl?: Columns }; minColumnWidth?: Size
InputChip(props)
InputChip props: label: string; selected?: boolean; onRemove?: () => void; removeLabel?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }; parts?: { check?, remove?, text? }; onClick?: () => void; locale?: string
InputChip props: enabled?: boolean; leadingIcon?: Content; elevated?: boolean
Kbd(keys: string | readonly string[], props?)
Kbd props: contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { key? }
LinearProgressIndicator(props)
LinearProgressIndicator props: label: string; progress?: number; valueText?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { indicator?, track? }
LinkButton(props, content: Content)
LinkButton props: href: string; onClick?: () => void; newTab?: boolean; locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { icon?, spinner? }
LinkButton props: variant?: "elevated" | "filled" | "outlined" | "text" | "tonal"; size?: "large" | "medium" | "small"; leadingIcon?: Content; trailingIcon?: Content
ListItem(props?, content: Content)
ListItem props: as?: "li" | "div"; overline?: string | Content; supporting?: string | Content; leading?: Content; trailing?: Content; trailingAction?: Content; selected?: boolean; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean; contentDescription?: string
ListItem props: modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, label?, selected?, selectedContent? }; parts?: { overline?, supporting? }
LoadingOverlay(props, content?: Content)
LoadingOverlay props: active: boolean; label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, scrim? }; parts?: { message? }; delayMillis?: number; minVisibleMillis?: number
ModalBottomSheet(props, content: Content)
ModalBottomSheet props: label: string; open: boolean; onDismissRequest: () => void; dragHandleLabel?: string; skipPartiallyExpanded?: boolean; onWideScreens?: "sheet" | "dialog"; state?: SheetState; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?
ModalBottomSheet props: contentPadding?; colors?: { border?, container?, content?, edge?, handle? }; parts?: { content?, handle?, scrim? }
ModalNavigationDrawer(props, content: Content)
ModalNavigationDrawer props: onDismissRequest: () => void; label: string; open: boolean; modifier?; shape?; textStyle?; contentPadding?; color?: string; contentColor?: string; width?: Size; colors?: { border?, container?, content?, edge?, scrim? }
MultiChoiceSegmentedButtonRow(p: { label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container? } }, content: Content)
MultiSelect(p)
MultiSelect p: label: string; options: readonly T[]; value: readonly Id[]; onValueChange: (ids: Id[], options: T[]) => void; optionContent?: (option: T, state: OptionState) => void; emptyContent?: (query: string) => void; shape?; textStyle?; contentPadding?
MultiSelect p: colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }; parts?: { arrow?, check?, clear?, field?, group?, icon?, input?, label?, message?, option?, panel?, search? }; hideLabel?: boolean; supportingText?: string; error?: string | null
MultiSelect p: required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content; trailingIcon?: Content; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void
MultiSelect p: failed?: boolean; onRetry?: () => void; labelFor?: (id: Id) => string | undefined; clearable?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; placeholder?: string; optionId?: (option: T) => Id; optionLabel?: (option: T) => string
MultiSelect p: optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string; maxChosen?: number; showChooseAll?: boolean
MultiSelect p: summary?: "chips" | "count"; maxChips?: number
MultiSelect p (shape 2): label: string; options: readonly T[]; optionId: (option: T) => Id; optionLabel: (option: T) => string; value: readonly Id[]; onValueChange: (ids: Id[], options: T[]) => void; optionContent?: (option: T, state: OptionState) => void; emptyContent?: (query: string) => void; shape?
MultiSelect p (shape 2): textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }; parts?: { arrow?, check?, clear?, field?, group?, icon?, input?, label?, message?, option?, panel?, search? }; hideLabel?: boolean; supportingText?: string
MultiSelect p (shape 2): error?: string | null; required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content; trailingIcon?: Content; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean
MultiSelect p (shape 2): onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; labelFor?: (id: Id) => string | undefined; clearable?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; placeholder?: string
MultiSelect p (shape 2): optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string; maxChosen?: number; showChooseAll?: boolean
MultiSelect p (shape 2): summary?: "chips" | "count"; maxChips?: number
NavigationBar(props, content: Content)
NavigationBar props: label: string; color?: string; contentColor?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
NavigationBarItem(props)
NavigationBarItem props: label: string; icon: Content; selectedIcon?: Content; selected?: boolean; badge?: Content; labelVisibility?: "always" | "selected" | "never"; color?: string; selectedColor?: string; indicatorColor?: string; onClick?: () => void; href?: string; newTab?: boolean
NavigationBarItem props: locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, content?, edge?, icon?, selected?, selectedContent? }; parts?: { icon?, label? }
NavigationDrawerItem(props)
NavigationDrawerItem props: label: string; icon: Content; selectedIcon?: Content; selected?: boolean; badge?: Content; labelVisibility?: "always" | "selected" | "never"; color?: string; selectedColor?: string; indicatorColor?: string; onClick?: () => void; href?: string; newTab?: boolean
NavigationDrawerItem props: locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, content?, edge?, icon?, selected?, selectedContent? }; parts?: { icon?, label? }
NavigationProgress(props)
NavigationProgress props: label: string; height?: number; color?: string; delayMillis?: number; modifier?; shape?; textStyle?; contentPadding?; colors?: { indicator? }
NavigationRail(props, content: Content)
NavigationRail props: label: string; header?: Content; color?: string; contentColor?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
NavigationRailItem(props)
NavigationRailItem props: label: string; icon: Content; selectedIcon?: Content; selected?: boolean; badge?: Content; labelVisibility?: "always" | "selected" | "never"; color?: string; selectedColor?: string; indicatorColor?: string; onClick?: () => void; href?: string; newTab?: boolean
NavigationRailItem props: locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, content?, edge?, icon?, selected?, selectedContent? }; parts?: { icon?, label? }
NavigationSuiteScaffold(p, content: Content)
NavigationSuiteScaffold p: navigationLabel: string; items: NavigationSuiteItem[]; railFrom?: "lg" | "md" | "sm" | "xl"; drawerFrom?: "lg" | "md" | "sm" | "xl"; railHeader?: Content; drawerHeader?: Content; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
NavigationSuiteScaffold p: parts?: { content?, skipLink? }; topBar?: Content; floatingActionButton?: Content; floatingActionButtonPosition?: "start" | "center" | "end"; snackbarHost?: Content; topBarHeight?: Size; bottomBarHeight?: Size; sidePlacement?: "fullHeight" | "belowTopBar"
NavigationSuiteScaffold p: skipLinkLabel?: string; color?: string; contentColor?: string; contentAs?: "main" | "div" | "section"; contentId?: string; contentModifier?: ModifierChain
NavigationTabs(props)
NavigationTabs props: label: string; tabs: NavigationTab[]; modifier?; variant?: "primary" | "secondary"; fill?: boolean; iconPosition?: "start" | "top"; hideLabels?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }
NavigationTabs props: parts?: { tab? }
NumberStepper(props)
NumberStepper props: label: string; value: number; onValueChange: (value: number) => void; decreaseLabel?: string; increaseLabel?: string; suffix?: string; fill?: boolean; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; name?: string
NumberStepper props: modifier?; animationSpec?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, key?, label?, message? }; parts?: { decrease?, field?, icon?, increase?, input?, label?, message?, suffix? }; min?: number; max?: number; step?: number
NumberStepper props: largeStep?: number; locale?: string; valueText?: (value: number) => string; readOnly?: boolean
NumberedList(props?, content: Content)
NumberedList props: marker?: string; gap?: Size; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, icon? }
OtpField(props)
OtpField props: label: string; value: string; onValueChange: (value: string) => void; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; shape?; textStyle?; contentPadding?
OtpField props: colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { cell?, field?, label?, message?, separator? }; length?: number; accepts?: "digits" | "letters" | InputTransformation; onComplete?: (value: string) => void; groups?: readonly number[]
OtpField props: separator?: Content; masked?: boolean; autofocus?: boolean; autocomplete?: string
PagerIndicator(props)
PagerIndicator props: state: PagerState; label: (page: number, pageCount: number) => string; maxDots?: number; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, indicator?, selected? }; parts?: { indicator? }
Pagination(props)
Pagination props: page: number; pageSize: number; totalItems: number; labels: PaginationLabels; hrefFor?: (page: number) => string; onPageChange?: (page: number) => void; pageSizes?: readonly number[]; onPageSizeChange?: (pageSize: number) => void; siblings?: number; modifier?; shape?; textStyle?
Pagination props: contentPadding?; colors?: { container?, content?, edge?, label?, selected?, selectedContent? }; parts?: { arrow?, item?, pageSize?, range?, tray? }
PermanentNavigationDrawer(props, content: Content)
PermanentNavigationDrawer props: label: string; width?: Size; color?: string; contentColor?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
PermissionGate(props, content: Content)
PermissionGate props: state: PermissionState; title: string; reason: string; askLabel: string; deniedText: string; unsupportedText: string; icon?: Content; failedText?: (error: DeviceError) => string; alternative?: Content; modifier?; shape?; textStyle?; contentPadding?
PermissionGate props: colors?: { container?, content?, error?, icon?, label? }; parts?: { button?, error?, icon?, text?, title? }; animationSpec?
Popup(p, content: Content)
Popup p: expanded: boolean; onDismissRequest: () => void; label: string; anchor?: ElementRef; focus?: "dialog" | "none"; matchAnchorWidth?: boolean; maxHeight?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; shape?; textStyle?
Popup p: contentPadding?; colors?: { border?, container?, content?, edge? }
PullToRefreshBox(props, content: Content)
PullToRefreshBox props: isRefreshing: boolean; onRefresh: () => void; labels: PullToRefreshLabels; state?: PullToRefreshState; enabled?: boolean; threshold?: number; indicator?: (state: PullToRefreshState, isRefreshing: boolean) => void; button?: "focus" | "always" | "none"; modifier?; shape?
PullToRefreshBox props: textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { button?, indicator? }
RadioGroup(props)
RadioGroup props: label: string; value: string; onValueChange: (value: string) => void; options: readonly Option[]; enabled?: boolean; name?: string; required?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, error?, label?, selected?, selectedContent? }
RadioGroup props: parts?: { box?, label?, message?, option?, options? }; error?: string | null; supportingText?: string; animationSpec?
RangeSlider(props)
RangeSlider props: label: string; value: Range; onValueChange: (value: Range) => void; startLabel: string; endLabel: string; onValueChangeFinished?: (value: Range) => void; minDistance?: number; min?: number; max?: number; step?: number; valueText?: (value: number) => string; enabled?: boolean
RangeSlider props: startName?: string; endName?: string; modifier?; shape?; textStyle?; colors?: { edge?, error?, indicator?, label?, mark?, thumb?, track? }; parts?: { indicator?, label?, mark?, message?, thumb?, track?, value? }; showSteps?: boolean; marks?: readonly number[]
Rating(props)
Rating props: label: string; value: number; onValueChange?: (value: number) => void; max?: number; hideLabel?: boolean; size?: number; valueText?: (value: number, max: number) => string; enabled?: boolean; required?: boolean; name?: string; modifier?; textStyle?
Rating props: colors?: { border?, label?, selected? }; parts?: { label?, star? }
RichText(props?, content: Content)
RichText props: fontSize?: Size; fontWeight?: number; fontFamily?: string; letterSpacing?: Size; lineHeight?: number | string; modifier?; as?: TagName; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"
RichText props: maxLines?: number; minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; selectable?: boolean
RichTooltip(props, content: Content)
RichTooltip props: text: string; title?: string; action?: Content; openDelayMillis?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }
RichTooltip props: parts?: { action?, text?, title? }
Scaffold(props, content: Content)
Scaffold props: topBar?: Content; bottomBar?: Content; navigationRail?: Content; drawer?: Content; floatingActionButton?: Content; floatingActionButtonPosition?: "start" | "center" | "end"; snackbarHost?: Content; topBarHeight?: Size; bottomBarHeight?: Size
Scaffold props: sidePlacement?: "fullHeight" | "belowTopBar"; skipLinkLabel?: string; color?: string; contentColor?: string; contentAs?: "main" | "div" | "section"; contentId?: string; contentModifier?: ModifierChain; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
Scaffold props: parts?: { content?, skipLink? }
SearchBar(props, content: Content)
SearchBar props: value: string; onValueChange: (value: string) => void; onSearch: (query: string) => void; expanded: boolean; onExpandedChange: (expanded: boolean) => void; label: string; clearLabel: string; closeLabel: string; placeholder?: string; maxLength?: number
SearchBar props: variant?: "filled" | "outlined"; inlineFrom?: "lg" | "md" | "sm"; panelWidth?: Size; collapsedToIcon?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, icon? }; parts?: { field?, icon?, input?, panel? }
SearchSuggestion(props, content: Content)
SearchSuggestion props: onClick: () => void; leadingIcon?: Content; modifier?; shape?; textStyle?; contentPadding?; colors?: { active?, content? }
SearchSuggestionList(p: { label: string; modifier? }, content: Content)
SearchableSelect(p)
SearchableSelect p: label: string; options: readonly T[]; value: Id | null; onValueChange: (id: Id | null, option: T | null) => void; optionContent?: (option: T, state: OptionState) => void; emptyContent?: (query: string) => void; shape?; textStyle?; contentPadding?
SearchableSelect p: colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }; parts?: { arrow?, check?, clear?, field?, group?, icon?, input?, label?, message?, option?, panel?, search? }; hideLabel?: boolean; supportingText?: string; error?: string | null
SearchableSelect p: required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content; trailingIcon?: Content; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean
SearchableSelect p: onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; labelFor?: (id: Id) => string | undefined; clearable?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; placeholder?: string; optionId?: (option: T) => Id
SearchableSelect p: optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
SearchableSelect p (shape 2): label: string; options: readonly T[]; optionId: (option: T) => Id; optionLabel: (option: T) => string; value: Id | null; onValueChange: (id: Id | null, option: T | null) => void; optionContent?: (option: T, state: OptionState) => void; emptyContent?: (query: string) => void
SearchableSelect p (shape 2): shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }; parts?: { arrow?, check?, clear?, field?, group?, icon?, input?, label?, message?, option?, panel?, search? }; hideLabel?: boolean
SearchableSelect p (shape 2): supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content; trailingIcon?: Content; filter?: "contains" | "none" | ((option: T, query: string) => boolean)
SearchableSelect p (shape 2): onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; labelFor?: (id: Id) => string | undefined; clearable?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>
SearchableSelect p (shape 2): placeholder?: string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
SecureTextField(p)
SecureTextField p: showLabel: string; value: string; onValueChange: (value: string) => void; label: string; modifier?; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean; autocomplete?: string
SecureTextField p: inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url"; onSubmit?: () => void; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, icon?, label?, message? }
SecureTextField p: parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }; animationSpec?; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; name?: string; leadingIcon?: Content; prefix?: string; suffix?: string
SecureTextField p: variant?: "filled" | "outlined"; placeholder?: string; readOnly?: boolean; showCounter?: boolean; counterLabel?: (used: number, max: number) => string; onFocus?: () => void; onBlur?: () => void
SegmentedButton(props, content: Content)
SegmentedButton props: selected: boolean; onClick: () => void; enabled?: boolean; icon?: Content; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, edge?, selected?, selectedContent? }; parts?: { icon? }
Select(props)
Select props: value: string; onValueChange: (value: string) => void; options: readonly (Option | SelectOptionGroup)[]; label: string; placeholder?: string; leadingIcon?: Content; trailingIcon?: Content; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean
Select props: enabled?: boolean; name?: string; modifier?; animationSpec?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, label?, message? }; parts?: { arrow?, counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }
SingleChoiceSegmentedButtonRow(p: { label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container? } }, content: Content)
Skeleton(props?)
Skeleton props: width?: Size; height?: Size; modifier?; shape?; textStyle?; contentPadding?; colors?: { container? }
SkeletonAvatar(p?: { modifier?; size?: number })
SkeletonCard(props?)
SkeletonCard props: mediaHeight?: Size; hasHeader?: boolean; lines?: number; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container? }
SkeletonListItem(p?: { count?: number; avatarSize?: number; lines?: number; modifier? })
SkeletonTable(p?: { rows?: number; columns?: number; modifier? })
SkeletonText(p?: { lines?: number; lineHeight?: Size; gap?: Size; modifier? })
Slider(props)
Slider props: label: string; value: number; onValueChange: (value: number) => void; onValueChangeFinished?: (value: number) => void; min?: number; max?: number; step?: number; valueText?: string; enabled?: boolean; name?: string; modifier?; shape?; textStyle?
Slider props: colors?: { edge?, error?, indicator?, label?, mark?, thumb?, track? }; parts?: { indicator?, label?, mark?, message?, thumb?, track?, value? }; showSteps?: boolean; marks?: readonly number[]; error?: string | null; supportingText?: string; animationSpec?
SnackbarHost(state: SnackbarHostState, props?)
SnackbarHost props: modifier?; shape?; textStyle?; contentPadding?; colors?: { action?, border?, container?, content?, edge? }; parts?: { action?, dismiss?, message? }
SplitButton(props, content: Content)
SplitButton props: onClick: () => void; menuExpanded: boolean; onMenuExpandedChange: (expanded: boolean) => void; menuLabel: string; menu: Content; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { arrow?, icon?, spinner? }
SplitButton props: enabled?: boolean; loading?: boolean; loadingLabel?: string; variant?: "elevated" | "filled" | "outlined" | "text" | "tonal"; size?: "large" | "medium" | "small"; leadingIcon?: Content
Stepper(props, content?: (index: number) => void)
Stepper props: steps: readonly StepItem[]; current: number; label: string; onStepClick?: (index: number, step: StepItem) => void; navigation?: "back" | "free" | "none"; orientation?: "horizontal" | "vertical"; compact?: boolean | "auto"; labels?: Partial<StepperLabels>; modifier?; shape?; textStyle?
Stepper props: contentPadding?; colors?: { border?, container?, content?, current?, currentContent?, done?, doneContent?, edge?, error?, label?, line? }; parts?: { description?, label?, line?, mark?, step?, summary? }; animationSpec?
SuggestionChip(p)
SuggestionChip p: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }; parts?: { check?, remove?, text? }; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean
SuggestionChip p: contentDescription?: string; leadingIcon?: Content; elevated?: boolean
Surface(props?, content: Content)
Surface props: color?: string; contentColor?: string; border?: BorderStroke; shadowElevation?: Elevation; selected?: boolean; role?: string; as?: TagName; modifier?; onClick?: () => void; href?: string; newTab?: boolean; locale?: string; enabled?: boolean; contentDescription?: string; shape?
Surface props: textStyle?; contentPadding?; colors?: { border?, container?, content? }
SwipeToDismissBox(props, content: Content)
SwipeToDismissBox props: startToEnd?: SwipeAction; endToStart?: SwipeAction; state?: SwipeToDismissState; enabled?: boolean; positionalThreshold?: number; velocityThreshold?: number; actions?: ((state: SwipeToDismissState) => void) | null; modifier?; shape?; textStyle?; contentPadding?
SwipeToDismissBox props: colors?: { container? }; parts?: { actions?, item? }
Switch(props)
Switch props: checked: boolean; onCheckedChange: (checked: boolean) => void; label: string; hideLabel?: boolean; enabled?: boolean; name?: string; value?: string; required?: boolean; modifier?; shape?; textStyle?; contentPadding?
Switch props: colors?: { border?, edge?, error?, label?, selected?, thumb?, track? }; parts?: { label?, message?, thumb?, track? }; error?: string | null; supportingText?: string; animationSpec?
Table(props)
Table props: caption: string; columns: TableColumn<T>[]; rows: T[]; rowKey: (row: T) => string | number; sort?: SortOrder | null; initialSort?: SortOrder | null; onSortChange?: (sort: SortOrder) => void
Table props: pagination?: Omit<PaginationProps, "modifier"> & { sort?: SortOrder | null; onSortChange?: (sort: SortOrder | null) => void }; loading?: boolean; loadingRows?: number; empty?: string | Content; verticalAlign?: "bottom" | "middle" | "top"
Table props: rowModifier?: (row: T) => ModifierChain | undefined; labels?: Pick<LoadingLabels, "loading">; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, headerContainer?, label? }; parts?: { caption?, cell?, frame?, head?, headCell?, row?, sortButton? }
Tabs(props, panel: (id: Id) => void)
Tabs props: label: string; tabs: TabItem<Id>[]; selected: Id; onSelect: (id: Id) => void; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }; variant?: "primary" | "secondary"; fill?: boolean; iconPosition?: "start" | "top"
Tabs props: hideLabels?: boolean; parts?: { panel?, tab? }
Text(text: string | number, props?)
Text props: fontSize?: Size; fontWeight?: number; fontFamily?: string; letterSpacing?: Size; lineHeight?: number | string; modifier?; as?: TagName; style?: TextStyle; color?: string; fontStyle?: "normal" | "italic"; textDecoration?: string; textAlign?: "start" | "center" | "end"; maxLines?: number
Text props: minLines?: number; overflow?: "clip" | "ellipsis" | "visible"; softWrap?: boolean; selectable?: boolean
TextArea(props)
TextArea props: label: string; value: string; onValueChange: (value: string) => void; rows?: number; autoGrow?: boolean; maxRows?: number; placeholder?: string; readOnly?: boolean; showCounter?: boolean; counterLabel?: (used: number, max: number) => string; onFocus?: () => void; onBlur?: () => void
TextArea props: hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content; trailingIcon?: Content; prefix?: string; suffix?: string; variant?: "filled" | "outlined"; shape?; textStyle?
TextArea props: contentPadding?; colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation
TextArea props: onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean
TextField(props)
TextField props: label: string; value: string; onValueChange: (value: string) => void; placeholder?: string; readOnly?: boolean; showCounter?: boolean; counterLabel?: (used: number, max: number) => string; onFocus?: () => void; onBlur?: () => void; hideLabel?: boolean; supportingText?: string
TextField props: error?: string | null; required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content; trailingIcon?: Content; prefix?: string; suffix?: string; variant?: "filled" | "outlined"; shape?; textStyle?; contentPadding?
TextField props: colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation
TextField props: onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean; type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number" | "date" | "time"; autocomplete?: string
TextField props: inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url"; onSubmit?: () => void
Timeline(props)
Timeline props: label: string; items: readonly TimelineItem[]; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, icon?, label?, line?, mark? }; parts?: { item?, line?, mark?, time?, title? }
ToggleButton(props, content: Content)
ToggleButton props: checked: boolean; onCheckedChange: (checked: boolean) => void; checkedVariant?: "elevated" | "filled" | "outlined" | "text" | "tonal"; modifier?; enabled?: boolean; loading?: boolean; loadingLabel?: string; shape?; textStyle?; contentPadding?; parts?: { icon?, spinner? }
ToggleButton props: variant?: "elevated" | "filled" | "outlined" | "text" | "tonal"; size?: "large" | "medium" | "small"; leadingIcon?: Content; trailingIcon?: Content; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }
Tooltip(props, content: Content)
Tooltip props: text: string; openDelayMillis?: number; modifier?; side?: "bottom" | "end" | "start" | "top"; align?: "center" | "end" | "start"; gap?: number; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TopAppBar(props)
TopAppBar props: title: string | Content; titleAs?: TagName; titleStyle?: TextStyle; navigationIcon?: Content; actions?: Content; variant?: "centerAligned" | "large" | "medium" | "small"; scrollBehavior?: "enterAlways" | "exitUntilCollapsed" | "none" | "pinned"; color?: string; contentColor?: string
TopAppBar props: scrolledColor?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, scrolled? }; parts?: { actions?, navigationIcon?, title? }
TreeView(props)
TreeView props: nodes: readonly TreeNode<T>[]; label: string; icon?: (node: TreeNode<T>, state: TreeNodeState) => void; trailing?: (node: TreeNode<T>, state: TreeNodeState) => void; labels?: Partial<TreeLabels>; state?: TreeState<T>; selected?: readonly string[]
TreeView props: onSelectedChange?: (ids: string[]) => void; selectionMode?: "single" | "multiple"; checked?: readonly string[]; onCheckedChange?: (ids: string[]) => void; onOpen?: (node: TreeNode<T>) => void; loadChildren?: LoadChildren<T>; onRename?: (node: TreeNode<T>, name: string) => void
TreeView props: onMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void; canMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => boolean; expandOnClick?: boolean; scroll?: "page" | "self"; lazyFrom?: number; animationSpec?; modifier?; indent?: number; shape?
TreeView props: textStyle?; contentPadding?; colors?: { container?, content?, error?, icon?, selected?, selectedContent? }; parts?: { check?, icon?, label?, nameField?, row?, toggle? }
TriStateCheckbox(p)
TriStateCheckbox p: state: "indeterminate" | "off" | "on"; onClick: () => void; label: string; hideLabel?: boolean; enabled?: boolean; name?: string; value?: string; required?: boolean; modifier?; shape?; textStyle?; contentPadding?
TriStateCheckbox p: colors?: { border?, container?, error?, label?, selected?, selectedContent? }; parts?: { box?, label?, message? }; error?: string | null; supportingText?: string; animationSpec?
UiStateContent(p, content: (data: T) => void)
UiStateContent p: state: UiState<T>; loading?: Content; empty?: Content; isEmpty?: (data: T) => boolean; failed?: (error: unknown, retry: (() => void) | undefined, hasContent: boolean) => void; onRetry?: () => void; labels?: Partial<LoadingLabels>; modifier?; delayMillis?: number
UiStateContent p: minVisibleMillis?: number; animationSpec?
VerticalDivider(p?: { color?: string; thickness?: Size; modifier?; colors?: { border? } })
VerticalSlider(props)
VerticalSlider props: label: string; value: number; onValueChange: (value: number) => void; height?: Size; hideLabel?: boolean; onValueChangeFinished?: (value: number) => void; min?: number; max?: number; step?: number; valueText?: string; enabled?: boolean; name?: string; modifier?; shape?
VerticalSlider props: textStyle?; colors?: { edge?, error?, indicator?, label?, mark?, thumb?, track? }; parts?: { indicator?, label?, mark?, message?, thumb?, track?, value? }; showSteps?: boolean; marks?: readonly number[]; error?: string | null; supportingText?: string; animationSpec?
```

## Composables that return a value

```text
rememberCarouselState(initialItem?: number): CarouselState
rememberPullToRefreshState(): PullToRefreshState
rememberSwipeToDismissState(): SwipeToDismissState
```

## Functions, classes, and constants

```text
ButtonDefaults.modifier(variant?: "elevated" | "filled" | "outlined" | "text" | "tonal", enabled?: boolean, size?: "large" | "medium" | "small", look?)
ButtonDefaults.modifier look: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { icon?, spinner? }
CarouselState = class (initialItem?: number)
CarouselState: currentItem, stopCount, element
CarouselState.scrollToItem(index: number)
CarouselState.next()
CarouselState.previous()
CarouselState.advance()
CarouselState.attach(track: HTMLElement, read: () => TrackOptions): () => void
CarouselState.measure()
Colors: background, controlOutline, error, errorContainer, inversePrimary, inverseSurface, key, keyEdge, muted, off, onError, onErrorContainer, onInverseSurface, onPrimary, onPrimaryContainer, onSecondary, onSecondaryContainer, onSuccess, onSuccessContainer, onSurface, onWarning, onWarningContainer
Colors: outline, outlineVariant, primary, primaryContainer, primaryEdge, primaryText, scrim, secondary, secondaryContainer, selected, success, successContainer, surface, surfaceContainer, surfaceContainerHigh, surfaceRaised, surfaceVariant, thumb, tray, warning, warningContainer, well
Elevation: level1, level2, level3, level4, level5, well
LocalAvatarLabels: madeAt, isStatic, current
LocalAvatarLabels.provides(value: T): ProvidedValue
LocalLoadingLabels: madeAt, isStatic, current
LocalLoadingLabels.provides(value: { loading?: string; loaded?: string; empty?: string; failed?: string; retry?: string }): ProvidedValue
LocalStepperLabels: madeAt, isStatic, current
LocalStepperLabels.provides(value): ProvidedValue
LocalStepperLabels.provides value: done?: string; error?: string; optional?: string; progress?: (step: number, count: number) => string
LocalTreeLabels: madeAt, isStatic, current
LocalTreeLabels.provides(value): ProvidedValue
LocalTreeLabels.provides value: rename?: (name: string) => string; loading?: string; loaded?: (name: string, count: number) => string; failed?: (name: string) => string; cut?: (names: readonly string[]) => string; moved?: (names: readonly string[], target: string | null) => string
Motion: emphasized, fast, medium, press, slow, standard, travel
PullToRefreshState = class ()
PullToRefreshState: offset, distanceFraction, isPulling
PullToRefreshState.setThreshold(px: number)
PullToRefreshState.pullTo(distance: number)
PullToRefreshState.settle(isRefreshing: boolean)
ScaffoldDefaults: snackbar
Shapes: none, full, extraLarge, extraSmall, large, medium, small
Sizes: control, edge, edgeLarge, edgeSmall, large, row, small, touch
Spacing: extraLarge, extraSmall, large, medium, small
SwipeToDismissState = class ()
SwipeToDismissState: offset, direction, isPastThreshold, isDismissed
SwipeToDismissState.dismiss(direction: "endToStart" | "startToEnd"): Promise<boolean>
SwipeToDismissState.reset()
SwipeToDismissState.attach(element: HTMLElement, read: () => Latest): () => void
SwipeToDismissState.onDragStarted()
SwipeToDismissState.layer(): { translationX: number; }
SwipeToDismissState.onDelta(delta: number)
SwipeToDismissState.onDragStopped(velocity: number)
TextFieldDefaults: shape, contentPadding
TextFieldDefaults.modifier(variant?: "filled" | "outlined", state?: { isInvalid?: boolean; isEnabled?: boolean; isReadOnly?: boolean }, look?)
TextFieldDefaults.modifier look: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }
Typography: displayLarge, displayMedium, displaySmall, headline, headlineSmall, title, titleSmall, bodyLarge, body, bodySmall, labelLarge, label, labelSmall
asText(color: string): string
choiceInput: ModifierChain
choiceRow: ModifierChain
classicLook: colors, text, corners, shadows, motion, groups
composeUiTheme(options?): { readonly colors: Named<"background" | "controlOutline" | "error" | "errorContainer" | "inversePrimary" | "inverseSurface" | "key" | "keyEdge" | "muted …
composeUiTheme options: colors?: { [N in C]?: ColorValue<T> }; fonts?: { [N in F]?: Derived<T> | Font }; text?: { [N in keyof S]?: { [P in keyof S[N]]?: P extends TextPart ? TextValue<F, T>[P] : never } }; space?: { [N in Sp]?: SizeValue<T> }; corners?: { [N in Co]?: SizeValue<T> }
composeUiTheme options: shadows?: { [N in Sh]?: Derived<T> }; motion?: { [N in M]?: SizeValue<T> }; groups?: { [K in keyof G]?: { [N in keyof G[K]]?: OwnValue<T> } }; page?: ThemeData["page"]; moreContrast?: T extends AppTheme<infer X> ? X : never; density?: "comfortable" | "compact"
composeUiTheme options: components?: Partial<ComponentLooks>
contentColorFor(color: string): string | undefined
edgeOf(color: string): string
floating(color?: string, shape?: Size): ModifierChain
heldDown(color?: string, contentColor?: string): ModifierChain
plate(color?: string, shape?: Size): ModifierChain
quiet(color?: string): ModifierChain
raised(options?): ModifierChain
raised options: color?: string; contentColor?: string; edge?: string; height?: Size; shape?; shadow?: string
readableOn(color: string): string
stateLayer(enabled?: boolean, shadow?: string): ModifierChain
sunken(color?: string, shape?: Size): ModifierChain
tray(color?: string, shape?: Size): ModifierChain
trayKey(options: { selected: boolean; color?: string; contentColor?: string; edge?: string; shape? }): ModifierChain
```

## Types

```text
type AvatarLabels: more: (count: number, names: readonly string[]) => string
type AvatarSize = "extraSmall" | "small" | "medium" | "large" | "extraLarge"
type AvatarStatus = "online" | "away" | "busy" | "offline"
type BadgedBoxProps: badge: Content; modifier?
type BorderStroke: color: string; width?: Size
type BreadcrumbItem: label: string; icon?: Content; hideLabel?: boolean; href?: string
type ButtonColors = "container" | "content" | "edge" | "border"
type ButtonGroupProps: label?: string; connected?: boolean; gap?: Size; modifier?
type ButtonSize = "small" | "medium" | "large"
type ButtonVariant = "filled" | "tonal" | "elevated" | "outlined" | "text"
type CardVariant = "filled" | "elevated" | "outlined"
type CarouselAutoplay: pauseLabel: string; playLabel: string; intervalMillis?: number
type CarouselVariant = "uncontained" | "multi-browse" | "hero" | "full-screen"
type CellAlign = "start" | "center" | "end"
type CellVerticalAlign = "top" | "middle" | "bottom"
type ChipLook: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, selected?, selectedContent? }; parts?: { check?, remove?, text? }
type ChipSelection = "none" | "single" | "multiple"
type ChoiceColors = "container" | "selected" | "selectedContent" | "border" | "label" | "error"
type ChoiceSummary: summary?: "chips" | "count"; maxChips?: number
type ColorRole = keyof typeof Colors
type ComponentLooks: scaffold: ScaffoldLook; topAppBar: TopAppBarLook; badge: BadgeLook; navigationBarItem: NavigationItemLook; navigationRailItem: NavigationItemLook; navigationDrawerItem: NavigationItemLook; navigationBar: NavigationContainerLook; bottomAppBar: NavigationContainerLook
type ComponentLooks: navigationRail: NavigationContainerLook; permanentNavigationDrawer: NavigationContainerLook; dismissibleNavigationDrawer: NavigationContainerLook; surface: SurfaceLook; card: CardLook; divider: DividerLook; chip: ChipLook; list: ListLook; listItem: ListItemLook
type ComponentLooks: button: ButtonLook; iconButton: ButtonLook; toggleButton: ToggleButtonLook; iconToggleButton: ToggleButtonLook; segmentedButtonRow: SegmentedButtonRowLook; segmentedButton: SegmentedButtonLook; dropdownMenu: DropdownMenuLook; splitButton: SplitButtonLook
type ComponentLooks: floatingActionButton: FloatingActionButtonLook; extendedFloatingActionButton: ExtendedFloatingActionButtonLook; fieldIconButton: FieldIconButtonLook; textField: FieldLook; textArea: FieldLook; secureTextField: FieldLook; select: SelectLook; checkbox: CheckboxLook
type ComponentLooks: radioGroup: RadioGroupLook; switch: SwitchLook; slider: SliderLook; rangeSlider: SliderLook; skeleton: SkeletonLook; circularProgressIndicator: ProgressLook; linearProgressIndicator: ProgressLook; highlightedText: HighlightedTextLook; autocomplete: AutocompleteLook
type ComponentLooks: searchBar: SearchBarLook; searchSuggestion: SearchSuggestionLook; searchableSelect: SearchableSelectLook; multiSelect: MultiSelectLook; tabs: Look<TabsColors, Parts>; navigationTabs: Look<TabsColors, "tab">; accordion: AccordionLook
type ComponentLooks: modalNavigationDrawer: ModalNavigationDrawerLook; dialog: DialogLook; drawer: DialogLook; fullScreenDialog: DialogLook; alertDialog: AlertDialogLook; popup: PopupLook; dropdownMenuItem: DropdownMenuItemLook; dropdownMenuGroup: DropdownMenuGroupLook; tooltip: TooltipLook
type ComponentLooks: richTooltip: RichTooltipLook; modalBottomSheet: ModalBottomSheetLook; bottomSheetScaffold: BottomSheetScaffoldLook; emptyState: EmptyStateLook; loadingOverlay: LoadingOverlayLook; navigationProgress: NavigationProgressLook; skeletonCard: SkeletonCardLook; snackbar: SnackbarLook
type ComponentLooks: pagerIndicator: PagerIndicatorLook; carousel: CarouselLook; pagination: PaginationLook; table: TableLook; dataTable: DataTableLook; pullToRefreshBox: PullToRefreshLook; swipeToDismissBox: SwipeToDismissLook; infiniteList: InfiniteListLook; permissionGate: PermissionGateLook
type ComponentLooks: avatar: AvatarLook; avatarGroup: AvatarGroupLook; breadcrumbs: BreadcrumbsLook; stepper: StepperLook; numberStepper: NumberStepperLook; otpField: OtpFieldLook; treeView: TreeViewLook; rating: RatingLook; timeline: TimelineLook; kbd: KbdLook; codeBlock: CodeBlockLook
type ComponentLooks: seekBar: SeekBarLook; waveformBar: WaveformBarLook; audioPlayer: AudioPlayerLook; chart: ChartLook; comboChart: ComboChartLook; areaChart: AreaChartLook; barChart: BarChartLook; gauge: GaugeLook; lineChart: LineChartLook; scatterChart: ScatterChartLook; pieChart: PieChartLook
type ComponentLooks: radarChart: RadarChartLook; sparkline: SparklineLook; calendar: CalendarLook; datePickerDialog: DatePickerDialogLook; timePicker: TimePickerLook; datePickerField: FieldLook; timePickerField: FieldLook; dateTimePickerField: FieldLook; fileDropZone: FileDropZoneLook
type ComponentLooks: fileThumbnail: FileThumbnailLook; uploadItem: UploadItemLook; uploadSummary: UploadSummaryLook; imageCropper: ImageCropperLook; imageQualityPicker: ImageQualityPickerLook; imageViewer: ImageViewerLook; qrScanner: QrScannerLook; videoPlayer: VideoPlayerLook
type ComponentName = keyof ComponentLooks
type DataTableColors = TableColors | "selected" | "indicator"
type DataTableParts = TableParts | "sortButton" | "footer" | "toolbar" | "group" | "filters" | "selectionBar" | "pagination"
type DividerProps: color?: string; thickness?: Size; modifier?; colors?: { border? }
type FieldColors = "container" | "content" | "border" | "error" | "label" | "message" | "icon"
type FieldDecoration: leadingIcon?: Content; trailingIcon?: Content; prefix?: string; suffix?: string; variant?: "filled" | "outlined"
type FieldParts = "field" | "input" | "label" | "message" | "counter" | "icon" | "prefix" | "suffix"
type FieldState: isInvalid?: boolean; isEnabled?: boolean; isReadOnly?: boolean
type FieldVariant = "outlined" | "filled"
type FloatingColors = "container" | "content" | "edge" | "border"
type IconButtonVariant = "standard" | "filled" | "tonal" | "outlined"
type InfiniteListLabels: loadMore: string; loading: string; failed: string; retry: string; end?: string; loadedMore?: (count: number) => string; loaded?: string; empty?: string
type KeyFieldLook: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, label?, message? }; parts?: { arrow?, counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }
type ListLook: shape?; textStyle?; contentPadding?; colors?: { content?, icon? }
type LoadingLabels: loading: string; failed: string; retry: string; loaded?: string; empty?: string
type Look: shape?; textStyle?; contentPadding?
type MenuItemLook: enabled?: boolean; leadingIcon?: Content; trailingIcon?: Content; shortcut?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, icon? }; parts?: { arrow?, check?, shortcut? }
type NavigationContainerLook: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type NavigationItemLook: shape?; textStyle?; contentPadding?; colors?: { border?, content?, edge?, icon?, selected?, selectedContent? }; parts?: { icon?, label? }
type NavigationSuiteItem: label: string; icon: Content; id?: string; selectedIcon?: Content; selected?: boolean; badge?: Content; labelVisibility?: "always" | "selected" | "never"; color?: string; selectedColor?: string; indicatorColor?: string; onClick?: () => void; href?: string; newTab?: boolean
type NavigationSuiteItem: locale?: string; enabled?: boolean; contentDescription?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, content?, edge?, icon?, selected?, selectedContent? }; parts?: { icon?, label? }
type NavigationTab: href: string; label: string; selected?: boolean; enabled?: boolean; icon?: Content; badge?: Content; contentDescription?: string
type Option: value: string; label: string; enabled?: boolean
type PaginationColors = "container" | "content" | "selected" | "selectedContent" | "edge" | "label"
type PaginationParts = "tray" | "item" | "arrow" | "range" | "pageSize"
type PermissionGateColors = "container" | "content" | "label" | "icon" | "error"
type PickerLook: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }; parts?: { arrow?, check?, clear?, field?, group?, icon?, input?, label?, message?, option?, panel?, search? }
type PickerProps: label: string; options: readonly T[]; optionContent?: (option: T, state: OptionState) => void; emptyContent?: (query: string) => void; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge?, error?, icon?, label?, message?, selected? }
type PickerProps: parts?: { arrow?, check?, clear?, field?, group?, icon?, input?, label?, message?, option?, panel?, search? }; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; name?: string; modifier?; animationSpec?; leadingIcon?: Content
type PickerProps: trailingIcon?: Content; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean; onRetry?: () => void; labelFor?: (id: Id) => string | undefined
type PickerProps: clearable?: boolean; readOnly?: boolean; opensAs?: "auto" | "popup" | "sheet"; labels?: Partial<SelectLabels>; placeholder?: string; optionId?: (option: T) => Id; optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined
type PickerProps: optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
type PlaceColors = "content" | "selected" | "selectedContent" | "edge" | "border"
type ProgressLook: shape?; textStyle?; contentPadding?; colors?: { indicator?, track? }
type PullToRefreshLabels: refresh: string; refreshing: string; refreshed?: string
type PullToRefreshLook: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, edge? }; parts?: { button?, indicator? }
type SegmentedButtonRowLook: shape?; textStyle?; contentPadding?; colors?: { container? }
type SegmentedButtonRowProps: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container? }
type SeveralLook: showChooseAll?: boolean; summary?: "chips" | "count"; maxChips?: number
type SheetColors = FloatingColors | "handle"
type SkeletonListItemProps: count?: number; avatarSize?: number; lines?: number; modifier?
type SkeletonTableProps: rows?: number; columns?: number; modifier?
type SkeletonTextProps: lines?: number; lineHeight?: Size; gap?: Size; modifier?
type SliderColors = "track" | "indicator" | "thumb" | "edge" | "mark" | "label" | "error"
type SliderMarks: showSteps?: boolean; marks?: readonly number[]
type SnackbarLook: shape?; textStyle?; contentPadding?; colors?: { action?, border?, container?, content?, edge? }; parts?: { action?, dismiss?, message? }
type StepItem: label: string; icon?: Content; id?: string; description?: string; optional?: boolean; status?: "current" | "done" | "error" | "upcoming"; enabled?: boolean
type StepperColors = "current" | "currentContent" | "done" | "doneContent" | "error" | "container" | "content" | "border" | "edge" | "line" | "label"
type StepperLabels: progress: (step: number, count: number) => string; done: string; error: string; optional: string
type SwipeAction: label: string; background: (state: SwipeToDismissState) => void; onDismiss: () => void; confirm?: () => boolean | Promise<boolean>; removes?: boolean
type SwipeDirection = "startToEnd" | "endToStart"
type SwipeToDismissLook: shape?; textStyle?; contentPadding?; colors?: { container? }; parts?: { actions?, item? }
type SwitchColors = "track" | "selected" | "border" | "thumb" | "edge" | "label" | "error"
type TabContent: label: string; icon?: Content; badge?: Content; contentDescription?: string
type TabItem: id: Id; label: string; enabled?: boolean; icon?: Content; badge?: Content; contentDescription?: string
type TableColors = "container" | "content" | "label" | "headerContainer" | "border"
type TableColumn: header: string; cell: (row: T) => string | number | void; id?: string; headerContent?: Content; sortBy?: (row: T) => SortValue; sortable?: boolean; descendingFirst?: boolean; align?: "center" | "end" | "start"; headerModifier?: ModifierChain
type TableColumn: cellModifier?: ModifierChain | ((row: T) => ModifierChain | undefined)
type TableParts = "frame" | "caption" | "head" | "headCell" | "sortButton" | "row" | "cell"
type TabsColors = "container" | PlaceColors
type TabsVariant = "primary" | "secondary"
type TimelineItem: title: string; id?: string; time?: string; dateTime?: string; icon?: Content; color?: string; content?: Content
type TopAppBarScrollBehavior = "none" | "pinned" | "enterAlways" | "exitUntilCollapsed"
type TopAppBarVariant = "small" | "centerAligned" | "medium" | "large"
type TrayKeyOptions: selected: boolean; color?: string; contentColor?: string; edge?: string; shape?
type TreeViewColors = "container" | "content" | "icon" | "selected" | "selectedContent" | "error"
```

Types of options that are written out above: AccordionLook, AccordionProps, AlertDialogLook, AlertDialogProps, AutocompleteLook, AutocompleteProps, AvatarGroupLook, AvatarGroupProps, AvatarLook, AvatarProps, BadgeLook, BadgeProps, BottomAppBarProps, BottomSheetScaffoldLook, BottomSheetScaffoldProps, BreadcrumbsLook, BreadcrumbsProps, ButtonLook, ButtonProps, CardLook, CardProps, CarouselLook, CarouselProps, CheckboxLook, CheckboxProps, ChipGroupProps, ChipProps, CircularProgressIndicatorProps, CodeBlockLook, CodeBlockProps, ComposeUiChanges, ComposeUiThemeProps, ContextMenuAreaProps, DataTableLook, DataTableProps, DialogLook, DialogProps, DismissibleNavigationDrawerProps, DividerLook, DropdownMenuCheckboxItemProps, DropdownMenuGroupLook, DropdownMenuGroupProps, DropdownMenuItemLook, DropdownMenuItemProps, DropdownMenuLook, DropdownMenuProps, DropdownMenuRadioItemProps, DropdownSubMenuProps, EmptyStateLook, EmptyStateProps, ExtendedFloatingActionButtonLook, ExtendedFloatingActionButtonProps, FieldIconButtonLook, FieldIconButtonProps, FieldLook, FilterChipProps, FloatingActionButtonLook, FloatingActionButtonProps, FullScreenDialogProps, HighlightedTextLook, HighlightedTextProps, IconButtonProps, IconToggleButtonProps, InfiniteListLook, InfiniteListProps, InputChipProps, KbdLook, KbdProps, LinkButtonProps, ListItemLook, ListItemProps, ListProps, LoadingOverlayLook, LoadingOverlayProps, ModalBottomSheetLook, ModalBottomSheetProps, ModalNavigationDrawerLook, ModalNavigationDrawerProps, MultiSelectLook, MultiSelectProps, NavigationContainerProps, NavigationItemProps, NavigationProgressLook, NavigationProgressProps, NavigationRailProps, NavigationSuiteScaffoldProps, NavigationTabsProps, NumberStepperLook, NumberStepperProps, OtpFieldLook, OtpFieldProps, PagerIndicatorLook, PagerIndicatorProps, PaginationLook, PaginationProps, PermanentNavigationDrawerProps, PermissionGateLook, PermissionGateProps, PopupLook, PopupProps, ProgressIndicatorProps, PullToRefreshBoxProps, RadioGroupLook, RadioGroupProps, RaisedOptions, RangeSliderProps, RatingLook, RatingProps, RichTooltipLook, RichTooltipProps, ScaffoldLook, ScaffoldProps, SearchBarLook, SearchBarProps, SearchSuggestionLook, SearchSuggestionProps, SearchableSelectLook, SearchableSelectProps, SecureTextFieldProps, SegmentedButtonLook, SegmentedButtonProps, SelectLook, SelectProps, SkeletonCardLook, SkeletonCardProps, SkeletonLook, SkeletonProps, SliderLook, SliderProps, SnackbarHostProps, SplitButtonLook, SplitButtonProps, StepperLook, StepperProps, SurfaceLook, SurfaceProps, SwipeToDismissBoxProps, SwitchLook, SwitchProps, TableLook, TableProps, TabsLook, TabsProps, TextAreaProps, TextFieldProps, TextProps, TimelineLook, TimelineProps, ToggleButtonLook, ToggleButtonProps, TooltipLook, TooltipProps, TopAppBarLook, TopAppBarProps, TreeViewLook, TreeViewProps, TriStateCheckboxProps, UiStateContentProps, VerticalSliderProps
