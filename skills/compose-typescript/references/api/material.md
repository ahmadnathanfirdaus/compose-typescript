# compose-typescript/material

## Composables

```text
Accordion(props, content: Content)
Accordion props: summary: string | Content; expanded?: boolean; onExpandedChange?: (expanded: boolean) => void; initiallyExpanded?: boolean; enabled?: boolean; group?: string; modifier?; disableGutters?: boolean; timeout?: number | "auto"; variant?: "elevation" | "outlined"; elevation?: Elevation
Accordion props: square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
AccordionActions(props?, content: Content)
AccordionActions props: disableSpacing?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; as?: TagName; modifier?
AccordionDetails(props?, content: Content)
AccordionDetails props: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; as?: TagName; modifier?
AccordionGroup(p: { allowMultiple?: boolean; modifier? }, content: Content)
AccordionSummary(text?: string, props?)
AccordionSummary props: modifier?; expandIcon?: Content; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, icon? }; parts?: { content?, expandIconWrapper? }
AccordionSummary(props, content: Content)
AccordionSummary(content: Content)
Alert(props, content: Content)
Alert props: icon?: Content | false; action?: Content; onClose?: () => void; modifier?; severity?: "error" | "info" | "success" | "warning"; variant?: "standard" | "outlined" | "filled"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; closeText?: string
Alert props: role?: "alert" | "status" | "none"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, icon? }; parts?: { action?, closeButton?, icon?, message? }
AlertTitle(text: string | Content, props?)
AlertTitle props: color?: TextColor; align?: "left" | "center" | "right" | "justify" | "start" | "end" | "inherit"; noWrap?: boolean; gutterBottom?: boolean; as?: TagName; modifier?; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
AppBar(props?, content: Content)
AppBar props: as?: TagName; modifier?; position?: "absolute" | "fixed" | "relative" | "static" | "sticky"; color?: "default" | "error" | "info" | "inherit" | "primary" | "secondary" | "success" | "transparent" | "warning"; enableColorOnDark?: boolean; elevation?: Elevation; anchor?: "top" | "bottom"
AppBar props: hideOnScroll?: boolean; elevateOnScroll?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
Autocomplete(p)
Autocomplete p: multiple: true; value: readonly Id[]; onValueChange: (ids: Id[]) => void; label: string; optionId: (option: T) => Id; optionLabel: (option: T) => string; options: readonly T[]; freeSolo?: false; placeholder?: string; labelFor?: (id: Id) => string | undefined
Autocomplete p: disableClearable?: boolean; optionContent?: (option: T, state: OptionState) => void; maxOptions?: number; labels?: Partial<AutocompleteLabels>; readOnly?: boolean; autofocus?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?
Autocomplete p: error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean
Autocomplete p: disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number
Autocomplete p: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }; parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }
Autocomplete p: optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
Autocomplete p: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean
Autocomplete p (shape 2): value: string or readonly string[] or Id | null or readonly Id[]; onValueChange: (text: string, option: T | null) => void or (texts: string[]) => void or (id: Id | null, option: T | null) => void or (ids: Id[]) => void; label: string; optionId: (option: T) => Id
Autocomplete p (shape 2): optionLabel: (option: T) => string; options: readonly T[]; multiple?: false or true; freeSolo?: true or false; placeholder?: string; labelFor?: (id: Id) => string | undefined; disableClearable?: boolean; optionContent?: (option: T, state: OptionState) => void; maxOptions?: number
Autocomplete p (shape 2): labels?: Partial<AutocompleteLabels>; readOnly?: boolean; autofocus?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"
Autocomplete p (shape 2): size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean
Autocomplete p (shape 2): startAdornment?: string | Content; endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
Autocomplete p (shape 2): parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined
Autocomplete p (shape 2): optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string; filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean
Autocomplete p (shape 2): onLoadMore?: () => void; failed?: boolean
Autocomplete p (shape 3): value: string or readonly string[] or Id | null or readonly Id[]; onValueChange: (text: string, option: T | null) => void or (texts: string[]) => void or (id: Id | null, option: T | null) => void or (ids: Id[]) => void; label: string; options: readonly T[]; multiple?: false or true
Autocomplete p (shape 3): freeSolo?: true or false; placeholder?: string; labelFor?: (id: Id) => string | undefined; disableClearable?: boolean; optionContent?: (option: T, state: OptionState) => void; maxOptions?: number; labels?: Partial<AutocompleteLabels>; readOnly?: boolean; autofocus?: boolean
Autocomplete p (shape 3): name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"
Autocomplete p (shape 3): color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content
Autocomplete p (shape 3): endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
Autocomplete p (shape 3): parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; optionId?: (option: T) => Id; optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined
Autocomplete p (shape 3): optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string; filter?: "contains" | "none" | ((option: T, query: string) => boolean)
Autocomplete p (shape 3): onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean
Avatar(props, content?: Content)
Avatar props: contentDescription: string; src?: string | null; srcSet?: string; sizes?: string; priority?: boolean; modifier?; variant?: "circular" | "rounded" | "square"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { fallback?, img? }
AvatarGroup(props, content: (item: T, index: number) => void)
AvatarGroup props: contentDescription: string; items: readonly T[]; itemKey?: (item: T, index: number) => string | number; total?: number; surplus?: (rest: number) => void; modifier?; max?: number; spacing?: "small" | "medium" | number; variant?: "circular" | "rounded" | "square"
AvatarGroup props: surplusLabel?: (rest: number) => string; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { surplus? }
Backdrop(props, content?: Content)
Backdrop props: open: boolean; onClick?: () => void; modifier?; invisible?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content? }; timeout?: Timeout; easing?: TimeoutEasing
Badge(props, content: Content)
Badge props: badgeContent?: number | string | Content; invisible?: boolean; contentDescription?: string; modifier?; variant?: "standard" | "dot"; color?: "default" | ColorName; max?: number; overlap?: "rectangular" | "circular"
Badge props: anchorOrigin?: { vertical?: "top" | "bottom"; horizontal?: "start" | "end" }; showZero?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { badge? }
BottomNavigation(props, content: Content)
BottomNavigation props: contentDescription: string; value?: string; onValueChange?: (value: string) => void; modifier?; showLabels?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
BottomNavigationAction(props)
BottomNavigationAction props: label: string; icon: Content; value?: string; href?: string; newTab?: boolean; locale?: string; contentDescription?: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?; showLabel?: boolean
BottomNavigationAction props: shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected? }; parts?: { label? }; disableRipple?: boolean
Box(props?: { as?: TagName; modifier? }, content?: Content)
Breadcrumbs(props, content?: (item: T, state: BreadcrumbState) => void)
Breadcrumbs props: items: readonly T[]; contentDescription?: string; structuredData?: boolean; modifier?; maxItems?: number; itemsBeforeCollapse?: number; itemsAfterCollapse?: number; expandText?: string; separator?: string | Content; underline?: "always" | "hover" | "none"; shape?; textStyle?
Breadcrumbs props: contentPadding?; colors?: { content?, current?, separator? }; parts?: { current?, link?, more?, separator? }
Button(props, content: Content)
Button props: startIcon?: Content; endIcon?: Content; loadingPosition?: "start" | "center" | "end"; href?: string; newTab?: boolean; locale?: string; contentDescription?: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?
Button props: variant?: "contained" | "outlined" | "text"; size?: "large" | "medium" | "small"; color?: "error" | "info" | "inherit" | "primary" | "secondary" | "success" | "warning"; disableElevation?: boolean; fullWidth?: boolean; shape?; textStyle?; contentPadding?
Button props: colors?: { border?, container?, content? }; parts?: { endIcon?, loadingIndicator?, startIcon? }; disableRipple?: boolean
ButtonGroup(props?, content: Content)
ButtonGroup props: contentDescription?: string; modifier?; variant?: "contained" | "outlined" | "text"; orientation?: "horizontal" | "vertical"; size?: "large" | "medium" | "small"; color?: "error" | "info" | "inherit" | "primary" | "secondary" | "success" | "warning"; disableElevation?: boolean
ButtonGroup props: fullWidth?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { endIcon?, loadingIndicator?, startIcon? }; disableRipple?: boolean
Card(props?, content: Content)
Card props: as?: TagName; modifier?; raised?: boolean; variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
CardActionArea(props, content: Content)
CardActionArea props: href?: string; newTab?: boolean; locale?: string; contentDescription?: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
CardActionArea props: parts?: { focusHighlight? }; disableRipple?: boolean
CardActions(props?, content: Content)
CardActions props: disableSpacing?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; as?: TagName; modifier?
CardContent(props?, content: Content)
CardContent props: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; as?: TagName; modifier?
CardHeader(props)
CardHeader props: title: string | Content; subheader?: string | Content; avatar?: Content; action?: Content; as?: TagName; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, subheader? }; parts?: { action?, avatar?, content?, subheader?, title? }
CardMedia(props, content?: Content)
CardMedia props: image?: string; contentDescription?: string; modifier?; height?: Size; shape?; contentPadding?; srcSet?: string; sizes?: string; sources?: ImageSource[]; priority?: boolean
Checkbox(props)
Checkbox props: checked: boolean; onCheckedChange: (checked: boolean) => void; indeterminate?: boolean; icon?: Content; checkedIcon?: Content; indeterminateIcon?: Content; label?: string; contentDescription?: string; enabled?: boolean; name?: string; value?: string; required?: boolean; modifier?
Checkbox props: error?: string | null; helperText?: string; animationSpec?; shape?; textStyle?; contentPadding?; colors?: { checked?, error?, helperText?, label?, unchecked? }; parts?: { control?, helperText?, icon?, input?, label? }; size?: "small" | "medium"; color?: "default" | ColorName
Checkbox props: labelPlacement?: "bottom" | "end" | "start" | "top"; edge?: "start" | "end"; disableRipple?: boolean
Chip(props)
Chip props: label: string; avatar?: Content; icon?: Content; onDelete?: () => void; deleteIcon?: Content; modifier?; onClick?: () => void; enabled?: boolean; href?: string; newTab?: boolean; locale?: string; contentDescription?: string; variant?: "filled" | "outlined"; size?: "small" | "medium"
Chip props: color?: "default" | ColorName; deleteLabel?: string | ((label: string) => string); shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { avatar?, deleteIcon?, icon?, label? }; disableRipple?: boolean
CircularProgress(props)
CircularProgress props: contentDescription: string; variant?: "determinate" | "indeterminate"; modifier?; size?: Size; thickness?: number; color?: ColorName | "inherit"; enableTrackSlot?: boolean; disableShrink?: boolean; colors?: { indicator?, track? }; parts?: { circle?, svg?, track? }
CircularProgress props: value?: number; min?: number; max?: number; valueText?: string
Collapse(open: boolean, content: Content, p?)
Collapse p: timeout?: number | "auto"; easing?: string; orientation?: "vertical" | "horizontal"; as?: TagName; modifier?
Container(props?, content: Content)
Container props: as?: TagName; modifier?; maxWidth?: ContainerWidth | false | (string & {}); fixed?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?
ContextMenu(p, content: Content)
ContextMenu p: contentDescription: string; menu: (target: ContextMenuTarget<T>) => void or (target: ContextMenuTarget<T | undefined>) => void; modifier?; as?: TagName; enabled?: boolean; allowNative?: readonly NativeMenuPlace[]; includeOuter?: boolean; dense?: boolean; elevation?: Elevation; shape?
ContextMenu p: textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: {  }; menuModifier?: ModifierChain; onlyItems?: true or false
CssBaseline()
DataGrid(props)
DataGrid props: caption: string; columns: readonly DataColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => LazyItemKey; showCaption?: boolean; pagination?: Partial<LocalPaging> | (Omit<ServerPaging, "labels"> & Partial<Pick<ServerPaging, "labels">>); toolbar?: Content
DataGrid props: selectionActions?: (selection: DataTableSelection<T>) => void; onRetry?: () => void; rowModifier?: (row: T, state: { isSelected: boolean }) => ModifierChain | undefined; animationSpec?; state?: DataTableState; onQueryChange?: (query: DataTableQuery) => void; selectable?: boolean
DataGrid props: rowDetails?: (row: T) => void; rowLabel?: (row: T) => string; exportFileName?: string; onExport?: (query: DataTableQuery) => void; loading?: boolean; loadingRows?: number; empty?: string | Content; failed?: string | Content | null; maxHeight?: Size; cardsBelow?: number | false
DataGrid props: navigation?: "table" | "grid"; lazyFrom?: number; modifier?; showToolbar?: boolean; disableColumnSelector?: boolean; disableDensitySelector?: boolean; disableQuickFilter?: boolean; disableColumnMenu?: boolean; rowHeight?: number | "auto"; labels?: Partial<DataGridLabels>; shape?
DataGrid props: textStyle?; contentPadding?; colors?: { border?, container?, content?, header?, selected? }; parts?: { cell?, columnHeader?, columnHeaders?, footerContainer?, groupRow?, main?, panel?, row?, selectionBar?, summary?, toolbar? }
Dialog(props, content: Content)
Dialog props: open: boolean; onDismissRequest: () => void; contentDescription?: string; role?: "dialog" | "alertdialog"; initialFocus?: () => HTMLElement | null | undefined; dismissible?: boolean; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?
Dialog props: maxWidth?: ContainerWidth | false | (string & {}); fullWidth?: boolean; fullScreen?: Responsive<boolean>; scroll?: "paper" | "body"; transition?: "fade" | "grow" | "slide" | "zoom"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { backdrop? }
DialogActions(props?, content: Content)
DialogActions props: disableSpacing?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; as?: TagName; modifier?
DialogContent(props?, content: Content)
DialogContent props: dividers?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; as?: TagName; modifier?
DialogContentText(text: string | Content, props?)
DialogContentText props: color?: TextColor; align?: "left" | "center" | "right" | "justify" | "start" | "end" | "inherit"; noWrap?: boolean; gutterBottom?: boolean; as?: TagName; modifier?; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
DialogTitle(text: string | Content, props?)
DialogTitle props: as?: TagName; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
Divider(props?, content?: Content)
Divider props: orientation?: "horizontal" | "vertical"; flexItem?: boolean; modifier?; variant?: "fullWidth" | "inset" | "middle"; textAlign?: "start" | "center" | "end"; shape?; textStyle?; contentPadding?; colors?: { border?, content? }; parts?: { wrapper? }
Drawer(props, content: Content)
Drawer props: contentDescription: string; open?: boolean; onDismissRequest?: () => void; modifier?; variant?: "temporary" | "persistent" | "permanent" | "mini"; anchor?: "bottom" | "end" | "start" | "top"; width?: Size; miniWidth?: Size; elevation?: Elevation; hideBackdrop?: boolean; shape?
Drawer props: textStyle?; contentPadding?; colors?: { backdrop?, border?, container?, content? }
Fab(props, content: Content)
Fab props: variant?: "circular" or "extended"; contentDescription?: string; href?: string; newTab?: boolean; locale?: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?; size?: "large" | "medium" | "small"
Fab props: color?: "default" | "inherit" | ColorName; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { loadingIndicator? }; disableRipple?: boolean
Fade(open: boolean, content: Content, p?: { modifier?; timeout?: Timeout; easing?: TimeoutEasing })
FormControlLabel(props, control: Content)
FormControlLabel props: label: string | Content; enabled?: boolean; required?: boolean; invalid?: boolean; modifier?; labelPlacement?: "bottom" | "end" | "start" | "top"; shape?; textStyle?; contentPadding?; colors?: { content?, error? }; parts?: { label? }
FormGroup(props?, content: Content)
FormGroup props: contentDescription?: string; enabled?: boolean; modifier?; label?: string; required?: boolean; row?: boolean; shape?; textStyle?; contentPadding?; colors?: { error?, helperText?, label? }; parts?: { helperText?, label?, options? }; error?: string | null; helperText?: string
FormGroup props: animationSpec?
FormHelperText(text: string | null | undefined, props?)
FormHelperText props: field?: FieldIds; invalid?: boolean; enabled?: boolean; contained?: boolean; size?: "small" | "medium"; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, error? }; animationSpec?
FormLabel(text: string, props?)
FormLabel props: as?: "label" | "legend" | "span"; field?: FieldIds; required?: boolean; enabled?: boolean; invalid?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { content?, error? }
Grid(props?, content: Content)
Grid props: container?: boolean; size?: Responsive<number | "auto" | "grow">; offset?: Responsive<number | "auto">; direction?: Responsive<"row" | "row-reverse" | "column" | "column-reverse">; wrap?: "wrap" | "nowrap" | "wrap-reverse"; justifyContent?: Responsive<string>
Grid props: alignItems?: Responsive<string>; as?: TagName; modifier?; spacing?: Responsive<number | string>; rowSpacing?: Responsive<number | string>; columnSpacing?: Responsive<number | string>; columns?: Responsive<number>
Grow(open: boolean, content: Content, p?)
Grow p: timeout?: MotionOptions["timeout"] | "auto"; transformOrigin?: string; modifier?; easing?: TimeoutEasing
IconButton(props, content: Content)
IconButton props: contentDescription: string; modifier?; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; href?: string; newTab?: boolean; locale?: string; size?: "large" | "medium" | "small"; color?: "default" | "inherit" | ColorName
IconButton props: edge?: "start" | "end"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { loadingIndicator? }; disableRipple?: boolean
ImageList(props?, content: Content)
ImageList props: contentDescription?: string; as?: TagName; modifier?; variant?: "masonry" | "quilted" | "standard" | "woven"; cols?: Responsive<number>; gap?: number; rowHeight?: number | "auto"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
ImageListItem(props?, content: Content)
ImageListItem props: cols?: number; rows?: number; as?: TagName; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
ImageListItemBar(props)
ImageListItemBar props: title: string; subtitle?: string; actionIcon?: Content; modifier?; position?: "bottom" | "top" | "below"; actionPosition?: "start" | "end"; shape?; textStyle?; contentPadding?; colors?: { container?, content? }; parts?: { actionIcon?, subtitle?, title?, titleWrap? }
LinearProgress(props)
LinearProgress props: contentDescription: string; valueBuffer?: number; variant?: "determinate" | "indeterminate" | "buffer" | "query"; modifier?; color?: ColorName | "inherit"; shape?; textStyle?; contentPadding?; colors?: { indicator?, track? }; parts?: { bar1?, bar2?, dashed? }; value?: number
LinearProgress props: min?: number; max?: number; valueText?: string
Link(props, content: Content)
Link props: href?: string; newTab?: boolean; locale?: string; onClick?: () => void; contentDescription?: string; modifier?; underline?: "always" | "hover" | "none"; color?: TextColor; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
List(props?, content: Content)
List props: contentDescription?: string; subheader?: Content; as?: TagName; modifier?; dense?: boolean; disablePadding?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
ListItem(props?, content: Content)
ListItem props: secondaryAction?: Content; as?: TagName; modifier?; disablePadding?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { secondaryAction? }; alignItems?: "center" | "flex-start"; dense?: boolean; disableGutters?: boolean
ListItem props: divider?: boolean
ListItemAvatar(props?: { modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? } }, content: Content)
ListItemButton(props, content: Content)
ListItemButton props: selected?: boolean; expanded?: boolean; expandIcon?: Content; href?: string; newTab?: boolean; locale?: string; contentDescription?: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string; modifier?; shape?
ListItemButton props: textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { expandIcon? }; alignItems?: "center" | "flex-start"; dense?: boolean; disableGutters?: boolean; divider?: boolean; disableRipple?: boolean
ListItemIcon(props?: { modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? } }, content: Content)
ListItemText(primary: string | Content, props?)
ListItemText props: secondary?: string | Content; modifier?; inset?: boolean; shape?; textStyle?; contentPadding?; colors?: { content?, secondary? }; parts?: { primary?, secondary? }
ListSubheader(text: string | Content, props?)
ListSubheader props: as?: TagName; modifier?; color?: "default" | "inherit" | "primary"; disableGutters?: boolean; disableSticky?: boolean; inset?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
Masonry(props, content: (item: T, index: number) => void)
Masonry props: items: readonly T[]; contentDescription?: string; columns?: Responsive<number>; spacing?: number | string; modifier?; itemKey?: (item: T, index: number) => string | number
MaterialTheme(options, content: Content)
MaterialTheme options: colors?: { [N in C]?: ColorValue<T> }; fonts?: { [N in F]?: Derived<T> | Font }; text?: { [N in keyof S]?: { [P in keyof S[N]]?: P extends TextPart ? TextValue<F, T>[P] : never } }; space?: { [N in Sp]?: SizeValue<T> }; corners?: { [N in Co]?: SizeValue<T> }
MaterialTheme options: shadows?: { [N in Sh]?: Derived<T> }; motion?: { [N in M]?: SizeValue<T> }; groups?: { [K in keyof G]?: { [N in keyof G[K]]?: OwnValue<T> } }; mode?: "light" | "dark"; as?: TagName; density?: "comfortable" | "compact"; components?: Partial<MaterialComponents>
Menu(p, content: Content)
Menu p: open: boolean; onDismissRequest: () => void; contentDescription: string; anchor?: PopupAnchor; placement?: "bottom" | "bottom-end" | "bottom-start" | "end" | "end-end" | "end-start" | "start" | "start-end" | "start-start" | "top" | "top-end" | "top-start"; maxHeight?: number; modifier?
Menu p: dense?: boolean; elevation?: Elevation; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
MenuCheckboxItem(props, content: Content)
MenuCheckboxItem props: checked: boolean; onCheckedChange: (checked: boolean) => void; enabled?: boolean; hint?: string; modifier?; dense?: boolean; divider?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }
MenuCheckboxItem props: parts?: { arrow?, check?, hint? }; disableRipple?: boolean
MenuGroup(options: { label: string; hideLabel?: boolean; modifier? }, content: Content)
MenuItem(props, content: Content)
MenuItem props: enabled?: boolean; hint?: string; modifier?; dense?: boolean; divider?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { arrow?, check?, hint? }; disableRipple?: boolean; selected?: boolean
MenuItem props: onClick?: () => void; href?: undefined or string; newTab?: boolean
MenuList(p, content: Content)
MenuList p: contentDescription: string; modifier?; dense?: boolean; elevation?: Elevation; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
MenuRadioItem(props, content: Content)
MenuRadioItem props: selected: boolean; onClick: () => void; enabled?: boolean; hint?: string; modifier?; dense?: boolean; divider?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { arrow?, check?, hint? }
MenuRadioItem props: disableRipple?: boolean
Menubar(props, content: Content)
Menubar props: contentDescription: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
MenubarItem(props, content: Content)
MenubarItem props: onClick: () => void; enabled?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; disableRipple?: boolean
MenubarMenu(props, content: Content)
MenubarMenu props: label: string; enabled?: boolean; menu?: MenuDefaults; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; disableRipple?: boolean
MobileStepper(props)
MobileStepper props: steps: number; activeStep: number; backButton?: Content; nextButton?: Content; modifier?; variant?: "dots" | "text" | "progress"; position?: "bottom" | "top" | "static"; stepLabel?: (step: number, steps: number) => string; shape?; textStyle?; contentPadding?
MobileStepper props: colors?: { active?, container?, content?, icon? }; parts?: { dot?, dots?, progress? }
Modal(props, content: Content)
Modal props: contentDescription: string; open: boolean; onDismissRequest: () => void; dismissible?: boolean; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; hideBackdrop?: boolean; shape?; textStyle?; contentPadding?; parts?: { backdrop? }
NumberField(props)
NumberField props: label: string; value: number; onValueChange: (value: number) => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"
NumberField props: color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content
NumberField props: endAdornment?: string | Content; buttons?: "end" | "sides"; increaseLabel?: string; decreaseLabel?: string; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }
NumberField props: parts?: { decrease?, endAdornment?, field?, helperText?, increase?, input?, label?, outline?, startAdornment? }; min?: number; max?: number; step?: number; largeStep?: number; locale?: string; valueText?: (value: number) => string; name?: string; readOnly?: boolean
Pagination(props, content?: (to: PaginationPlace) => void)
Pagination props: page: number; count: number; onPageChange?: (page: number) => void; hrefFor?: (page: number) => string; enabled?: boolean; contentDescription?: string; modifier?; siblingCount?: number; boundaryCount?: number; showFirstButton?: boolean; showLastButton?: boolean
Pagination props: hidePrevButton?: boolean; hideNextButton?: boolean; pageLabel?: PageLabel; variant?: "text" | "outlined"; shape?; size?: "large" | "medium" | "small"; color?: "standard" | ColorName; textStyle?; contentPadding?
Pagination props: colors?: { border?, container?, content?, selected?, selectedContent? }; parts?: { icon? }; disableRipple?: boolean
PaginationItem(props, content?: Content)
PaginationItem props: to: number | PageStep | "gap"; modifier?; variant?: "text" | "outlined"; shape?; size?: "large" | "medium" | "small"; color?: "standard" | ColorName; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected?, selectedContent? }; parts?: { icon? }
PaginationItem props: disableRipple?: boolean
Paper(props?, content?: Content)
Paper props: as?: TagName; modifier?; variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
Popover(props, content: Content)
Popover props: open: boolean; onDismissRequest: () => void; contentDescription: string; anchor?: PopupAnchor; focus?: "dialog" | "none"; maxHeight?: number; modifier?
Popover props: placement?: "bottom" | "bottom-end" | "bottom-start" | "end" | "end-end" | "end-start" | "start" | "start-end" | "start-start" | "top" | "top-end" | "top-start"; gap?: number; elevation?: Elevation; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
Radio(props)
Radio props: value: string; icon?: Content; checkedIcon?: Content; modifier?; helperText?: string; animationSpec?; label?: string; contentDescription?: string; enabled?: boolean; shape?; textStyle?; contentPadding?; colors?: { checked?, error?, helperText?, label?, unchecked? }
Radio props: parts?: { control?, helperText?, icon?, input?, label? }; size?: "small" | "medium"; color?: "default" | ColorName; labelPlacement?: "bottom" | "end" | "start" | "top"; edge?: "start" | "end"; disableRipple?: boolean
RadioGroup(props, content: Content)
RadioGroup props: value: string; onValueChange: (value: string) => void; contentDescription?: string; name?: string; enabled?: boolean; modifier?; label?: string; required?: boolean; row?: boolean; shape?; textStyle?; contentPadding?; colors?: { error?, helperText?, label? }
RadioGroup props: parts?: { helperText?, label?, options? }; error?: string | null; helperText?: string; animationSpec?
Rating(props)
Rating props: label: string; value: number; hiddenLabel?: boolean; onValueChange?: (value: number) => void; onHoverChange?: (value: number | null) => void; clearable?: boolean; icon?: Content; emptyIcon?: Content; valueText?: (value: number, max: number) => string; enabled?: boolean
Rating props: required?: boolean; name?: string; modifier?; size?: "small" | "medium" | "large"; max?: number; precision?: number; textStyle?; colors?: { empty?, error?, filled?, helperText?, label? }; parts?: { helperText?, icon?, label? }; error?: string | null; helperText?: string; animationSpec?
RichTreeView(props)
RichTreeView props: contentDescription: string; nodes: readonly TreeNode<T>[]; itemIcon?: (node: TreeNode<T>, state: TreeNodeState) => void; itemAction?: (node: TreeNode<T>, state: TreeNodeState) => void; expandIcon?: Content; collapseIcon?: Content; endIcon?: Content; state?: TreeState<T>
RichTreeView props: selected?: readonly string[]; onSelectedChange?: (ids: string[]) => void; selectionMode?: "single" | "multiple"; checked?: readonly string[]; onCheckedChange?: (ids: string[]) => void; onOpen?: (node: TreeNode<T>) => void; loadChildren?: LoadChildren<T>
RichTreeView props: onRename?: (node: TreeNode<T>, name: string) => void; onMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => void; canMove?: (nodes: readonly TreeNode<T>[], target: TreeNode<T> | null) => boolean; expandOnClick?: boolean; scroll?: "page" | "self"
RichTreeView props: lazyFrom?: number; animationSpec?; modifier?; itemChildrenIndentation?: number; labels?: Partial<TreeViewLabels>; shape?; textStyle?; contentPadding?; colors?: { container?, content?, error?, icon?, selected? }
RichTreeView props: parts?: { checkbox?, content?, icon?, iconContainer?, label?, labelInput? }
Scaffold(props, content: Content)
Scaffold props: appBar?: Content; appBarHeight?: Size; drawer?: Content; bottomBar?: Content; floatingActionButton?: Content; contentAs?: "main" | "div" | "section"; contentId?: string; modifier?; drawerPlacement?: "belowAppBar" | "fullHeight"; skipLinkLabel?: string; shape?; textStyle?
Scaffold props: contentPadding?; colors?: { container?, content? }; parts?: { content?, skipLink? }
Select(props)
Select props: value: string or readonly string[]; onValueChange: (value: string) => void or (value: string[]) => void; options: readonly (SelectOption | SelectOptionGroup)[]; label: string; multiple?: false or true; placeholder?: string
Select props: optionContent?: (option: SelectOption, state: { isSelected: boolean }) => void; renderValue?: (chosen: readonly SelectOption[]) => void; readOnly?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string
Select props: animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean
Select props: required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; native?: boolean or false; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
Select props: parts?: { arrow?, endAdornment?, field?, group?, helperText?, input?, label?, list?, option?, outline?, startAdornment? }
Skeleton(props?, content?: Content)
Skeleton props: width?: Size; height?: Size; modifier?; variant?: "text" | "circular" | "rectangular" | "rounded"; animation?: "pulse" | "wave" | false; shape?; textStyle?; contentPadding?; colors?: { container? }
Slide(open: boolean, content: Content, p?)
Slide p: direction?: "up" | "down" | "left" | "right"; container?: () => HTMLElement | null; modifier?; timeout?: Timeout; easing?: TimeoutEasing
Slider(p)
Slider p: value: number; onValueChange: (value: number) => void; onValueChangeFinished?: (value: number) => void; label?: string; contentDescription?: string; min?: number; max?: number; step?: number; marks?: boolean | readonly (number | SliderMarkOption)[]; orientation?: "horizontal" | "vertical"
Slider p: valueText?: (value: number) => string; enabled?: boolean; name?: string; modifier?; size?: "small" | "medium"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; valueLabelDisplay?: "off" | "auto" | "on"; track?: "normal" | "inverted" | false; shape?; textStyle?
Slider p: colors?: { error?, helperText?, label?, rail?, thumb?, track?, valueLabel? }; parts?: { helperText?, label?, mark?, markLabel?, rail?, slider?, thumb?, track?, valueLabel? }; error?: string | null; helperText?: string; animationSpec?
Slider p (shape 2): value: SliderRange; onValueChange: (value: SliderRange) => void; startLabel: string; endLabel: string; onValueChangeFinished?: (value: SliderRange) => void; minDistance?: number; label?: string; contentDescription?: string; min?: number; max?: number; step?: number
Slider p (shape 2): marks?: boolean | readonly (number | SliderMarkOption)[]; orientation?: "horizontal" | "vertical"; valueText?: (value: number) => string; enabled?: boolean; name?: string; modifier?; size?: "small" | "medium"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"
Slider p (shape 2): valueLabelDisplay?: "off" | "auto" | "on"; track?: "normal" | "inverted" | false; shape?; textStyle?; colors?: { error?, helperText?, label?, rail?, thumb?, track?, valueLabel? }; parts?: { helperText?, label?, mark?, markLabel?, rail?, slider?, thumb?, track?, valueLabel? }
Slider p (shape 2): error?: string | null; helperText?: string; animationSpec?
Snackbar(state: SnackbarHostState, props?, content?: (message: SnackbarMessage, actions: SnackbarActions) => void)
Snackbar props: modifier?; anchorOrigin?: { vertical?: "top" | "bottom"; horizontal?: "start" | "center" | "end" }; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { action?, content?, message? }
SnackbarContent(props)
SnackbarContent props: message: string | Content; action?: Content; modifier?; role?: "alert" | "status" | "none"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { action?, message? }
SpeedDial(props, content: Content)
SpeedDial props: open: boolean; onOpenChange: (open: boolean) => void; contentDescription: string; icon?: Content; hidden?: boolean; modifier?; direction?: "down" | "end" | "start" | "up"; color?: "default" | "inherit" | ColorName; opensOnHover?: boolean; shape?; textStyle?; contentPadding?
SpeedDial props: colors?: { border?, container?, content? }; parts?: { actions?, fab? }
SpeedDialAction(props)
SpeedDialAction props: label: string; icon: Content; onClick: () => void; enabled?: boolean; modifier?; showLabel?: boolean; labelPlacement?: "start" | "end" | "top" | "bottom"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, label? }; parts?: { label? }
SpeedDialIcon(options?: { icon?: Content; openIcon?: Content; modifier? })
Stack(props?, content: Content)
Stack props: justifyContent?: Responsive<string>; alignItems?: Responsive<string>; wrap?: boolean; as?: TagName; modifier?; direction?: Responsive<StackDirection>; spacing?: Responsive<number | string>
StepButton(label?: string | Content, p?: { optional?: string | Content; icon?: Content; modifier? })
StepContent(content: Content, options?: { modifier? })
StepIcon(options?: { text?: string; modifier? })
StepLabel(label?: string | Content, p?: { optional?: string | Content; icon?: Content; modifier? })
Stepper(props, content?: (step: T, state: StepState) => void)
Stepper props: steps: readonly T[]; activeStep: number; contentDescription: string; onStepClick?: (index: number, step: T) => void; nonLinear?: boolean; connector?: Content | null; modifier?; orientation?: "horizontal" | "vertical"; alternativeLabel?: boolean; labels?: Partial<StepLabels>; shape?
Stepper props: textStyle?; contentPadding?; colors?: { active?, activeContent?, container?, content?, error?, icon?, label?, line? }; parts?: { connector?, content?, iconContainer?, label?, labelContainer?, optional?, step?, stepIcon? }
SubMenu(props, content: Content)
SubMenu props: label: string; item?: Content; enabled?: boolean; hint?: string; modifier?; dense?: boolean; divider?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { arrow?, check?, hint? }
SubMenu props: disableRipple?: boolean
SvgIcon(icon: string | Content, props?)
SvgIcon props: titleAccess?: string; viewBox?: string; modifier?; fontSize?: "inherit" | "large" | "medium" | "small"; color?: "inherit" | "action" | "disabled" | ColorName | (string & {}); colors?: { content? }
Switch(props)
Switch props: checked: boolean; onCheckedChange: (checked: boolean) => void; label?: string; contentDescription?: string; enabled?: boolean; name?: string; value?: string; required?: boolean; modifier?; error?: string | null; helperText?: string; animationSpec?; shape?; textStyle?; contentPadding?
Switch props: colors?: { checked?, error?, helperText?, label?, thumb?, track? }; parts?: { control?, helperText?, input?, label?, thumb?, track? }; size?: "small" | "medium"; color?: "default" | ColorName; labelPlacement?: "bottom" | "end" | "start" | "top"; edge?: "start" | "end"
Switch props: disableRipple?: boolean
Tab(props)
Tab props: value?: string; label?: string | Content; icon?: Content; modifier?; onClick?: () => void; enabled?: boolean; href?: string; newTab?: boolean; locale?: string; contentDescription?: string; iconPosition?: "top" | "bottom" | "start" | "end"; wrapped?: boolean; shape?; textStyle?
Tab props: contentPadding?; colors?: { container?, content?, selected? }; parts?: { icon? }; disableRipple?: boolean
TabContext(options: { value: string; onValueChange: (value: string) => void }, content: Content)
TabPanel(props, content: Content)
TabPanel props: value: string; keep?: "never" | "visited" | "always"; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
Table(props?, content?: Content)
Table props: caption?: string; modifier?; size?: "medium" | "small"; padding?: "checkbox" | "none" | "normal"; stickyHeader?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { caption? }
Table(props)
Table props (shape 2): caption: string; columns: readonly TableColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => string | number; onSortChange?: (sort: TableSort) => void; hover?: boolean; modifier?; size?: "medium" | "small"; padding?: "checkbox" | "none" | "normal"; stickyHeader?: boolean; shape?
Table props (shape 2): textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { caption? }; sort?: TableSort | null; initialSort?: TableSort | null; rowHeader?: string | null; isSelected?: (row: T) => boolean; onRowClick?: (row: T) => void; empty?: string | Content
Table props (shape 2): moreRows?: Content; rowModifier?: ModifierChain | ((row: T, state: RowState) => ModifierChain)
TableBody(props?: { modifier? }, content: Content)
TableCell(text?: string | number, props?)
TableCell props: as?: Extract<TagName, "td" | "th">; scope?: "col" | "row" | "colgroup" | "rowgroup"; variant?: "body" | "footer" | "head"; sortDirection?: SortDirection | false; colSpan?: number; rowSpan?: number; modifier?
TableCell props: align?: "center" | "end" | "inherit" | "justify" | "left" | "right" | "start"; padding?: "checkbox" | "none" | "normal"; size?: "medium" | "small"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TableCell(props, content?: Content)
TableCell(content: Content)
TableContainer(props?, content: Content)
TableContainer props: contentDescription?: string; modifier?; variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TableFooter(props?: { modifier? }, content: Content)
TableHead(props?: { modifier? }, content: Content)
TablePagination(props)
TablePagination props: page: number; rowsPerPage: number; onPageChange: (page: number) => void; as?: "td" | "div"; colSpan?: number; count?: number; onRowsPerPageChange?: (rowsPerPage: number) => void; enabled?: boolean; contentDescription?: string; modifier?; rowsPerPageOptions?: readonly number[]
TablePagination props: showFirstButton?: boolean; showLastButton?: boolean; labelRowsPerPage?: string; labelDisplayedRows?: (rows: DisplayedRows) => string; pageLabel?: PageLabel; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TablePagination props: parts?: { actions?, displayedRows?, select?, selectLabel?, toolbar? }
TableRow(props?, content: Content)
TableRow props: selected?: boolean; modifier?; hover?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected? }
TableSortLabel(props, content: Content)
TableSortLabel props: active?: boolean; direction?: "asc" | "desc"; onClick?: () => void; modifier?; hideSortIcon?: boolean; shape?; textStyle?; contentPadding?; colors?: { content? }; parts?: { icon? }
Tabs(props, content: Content)
Tabs props: contentDescription: string; as?: "div" | "nav"; value?: string; onValueChange?: (value: string) => void; modifier?; variant?: "standard" | "fullWidth" | "scrollable"; orientation?: "horizontal" | "vertical"; centered?: boolean; textColor?: "primary" | "secondary" | "inherit"
Tabs props: indicatorColor?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; scrollButtons?: "auto" | boolean; allowScrollButtonsMobile?: boolean; selectionFollowsFocus?: boolean; shape?; textStyle?; contentPadding?
Tabs props: colors?: { border?, container?, content?, indicator?, selected? }; parts?: { indicator?, list?, scrollButtons?, scroller? }
TextField(props)
TextField props: label: string; value: string; onValueChange: (value: string) => void; placeholder?: string; readOnly?: boolean; name?: string; shrink?: boolean; multiline?: boolean; rows?: number; maxRows?: number; autoGrow?: boolean; modifier?; shape?; textStyle?; contentPadding?
TextField props: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; parts?: { endAdornment?, field?, helperText?, input?, label?, outline?, startAdornment? }; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"
TextField props: color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; error?: string | null; helperText?: string; animationSpec?
TextField props: startAdornment?: string | Content; endAdornment?: string | Content; visualTransformation?: VisualTransformation; inputTransformation?: InputTransformation; onKeyEvent?: (event: KeyboardEvent) => boolean | void; maxLength?: number; autofocus?: boolean; onFocus?: () => void
TextField props: onBlur?: () => void; type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number" | "date" | "time"; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url"
TextField props: enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send"; onSubmit?: () => void
Timeline(props?, content: Content)
Timeline props: contentDescription?: string; as?: TagName; modifier?; position?: "alternate" | "alternate-reverse" | "end" | "start"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TimelineConnector(props?: { modifier?; shape?; colors?: { container? } })
TimelineContent(text: string | Content, props?)
TimelineContent props: color?: TextColor; align?: "left" | "center" | "right" | "justify" | "start" | "end" | "inherit"; noWrap?: boolean; gutterBottom?: boolean; as?: TagName; modifier?; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
TimelineDot(props?, content?: Content)
TimelineDot props: modifier?; variant?: "filled" | "outlined"; color?: "grey" | "inherit" | ColorName; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TimelineItem(props?, content: Content)
TimelineItem props: as?: TagName; modifier?; position?: "alternate" | "alternate-reverse" | "end" | "start"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
TimelineOppositeContent(text: string | Content, props?)
TimelineOppositeContent props: color?: TextColor; align?: "left" | "center" | "right" | "justify" | "start" | "end" | "inherit"; noWrap?: boolean; gutterBottom?: boolean; as?: TagName; modifier?; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
TimelineSeparator(content: Content, options?: { modifier? })
ToggleButton(props, content: Content)
ToggleButton props: value?: string; checked?: boolean; onCheckedChange?: (checked: boolean) => void; contentDescription?: string; enabled?: boolean; modifier?; size?: "small" | "medium" | "large"; color?: "standard" | ColorName; fullWidth?: boolean; shape?; textStyle?; contentPadding?
ToggleButton props: colors?: { border?, container?, content?, selected? }; disableRipple?: boolean
ToggleButtonGroup(p, content: Content)
ToggleButtonGroup p: exclusive: true; required: true; value: string; onValueChange: (value: string) => void; contentDescription: string; enabled?: boolean; modifier?; orientation?: "horizontal" | "vertical"; size?: "small" | "medium" | "large"; color?: "standard" | ColorName; fullWidth?: boolean
ToggleButtonGroup p: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; disableRipple?: boolean
ToggleButtonGroup p (shape 2): exclusive: true; value: string | null; onValueChange: (value: string | null) => void; contentDescription: string; required?: false; enabled?: boolean; modifier?; orientation?: "horizontal" | "vertical"; size?: "small" | "medium" | "large"; color?: "standard" | ColorName
ToggleButtonGroup p (shape 2): fullWidth?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; disableRipple?: boolean
ToggleButtonGroup p (shape 3): value: readonly string[]; onValueChange: (value: string[]) => void; contentDescription: string; exclusive?: false; enabled?: boolean; modifier?; orientation?: "horizontal" | "vertical"; size?: "small" | "medium" | "large"; color?: "standard" | ColorName; fullWidth?: boolean
ToggleButtonGroup p (shape 3): shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; disableRipple?: boolean
Toolbar(props?, content?: Content)
Toolbar props: as?: TagName; modifier?; variant?: "regular" | "dense"; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
Tooltip(props, content: Content)
Tooltip props: title: string; tooltip?: Content; contentDescription?: string; modifier?; placement?: "bottom" | "bottom-end" | "bottom-start" | "end" | "end-end" | "end-start" | "start" | "start-end" | "start-start" | "top" | "top-end" | "top-start"; arrow?: boolean; enterDelay?: number; shape?
Tooltip props: textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { arrow? }
TransferList(p)
TransferList p: options: readonly T[]; value: readonly Id[]; onValueChange: (value: Id[]) => void; labels: TransferListLabels; optionId: (option: T) => Id; optionLabel: (option: T) => string; optionContent?: (option: T) => void; enabled?: boolean; name?: string; modifier?; showSelectAll?: boolean
TransferList p: shape?; textStyle?; contentPadding?; colors?: { checked?, container?, content?, error?, helperText? }; parts?: { button?, header?, helperText?, list?, option? }; error?: string | null; helperText?: string; animationSpec?; optionEnabled?: (option: T) => boolean
TransferList p (shape 2): options: readonly T[]; value: readonly Id[]; onValueChange: (value: Id[]) => void; labels: TransferListLabels; optionContent?: (option: T) => void; enabled?: boolean; name?: string; modifier?; showSelectAll?: boolean; shape?; textStyle?; contentPadding?
TransferList p (shape 2): colors?: { checked?, container?, content?, error?, helperText? }; parts?: { button?, header?, helperText?, list?, option? }; error?: string | null; helperText?: string; animationSpec?; optionId?: (option: T) => Id; optionLabel?: (option: T) => string
TransferList p (shape 2): optionEnabled?: (option: T) => boolean
Typography(text?: string | number, props?)
Typography props: color?: TextColor; align?: "left" | "center" | "right" | "justify" | "start" | "end" | "inherit"; noWrap?: boolean; gutterBottom?: boolean; as?: TagName; modifier?; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
Typography(props, content: Content)
Typography(content: Content)
Zoom(open: boolean, content: Content, p?: { modifier?; timeout?: Timeout; easing?: TimeoutEasing })
```

## Functions, classes, and constants

```text
Colors: actionActive, actionDisabled, actionDisabledBackground, actionFocus, actionHover, actionSelected, backgroundDefault, backgroundPaper, divider, error, errorContrastText, errorDark, errorLight, errorText, grey100, grey200, grey300, grey400, grey50, grey500, grey600, grey700, grey800, grey900
Colors: info, infoContrastText, infoDark, infoLight, infoText, primary, primaryContrastText, primaryDark, primaryLight, primaryText, rating, secondary, secondaryContrastText, secondaryDark, secondaryLight, secondaryText, success, successContrastText, successDark, successLight, successText
Colors: textDisabled, textPrimary, textSecondary, warning, warningContrastText, warningDark, warningLight, warningText
FontWeights: bold, light, medium, regular
Shadows: 0, 1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 2, 20, 21, 22, 23, 24, 3, 4, 5, 6, 7, 8, 9
Shape: borderRadius
TextStyles: h1, h2, h3, h4, h5, h6, subtitle1, subtitle2, body1, body2, button, caption, overline
Transitions: complex, easeIn, easeInOut, easeOut, enteringScreen, leavingScreen, sharp, short, shorter, shortest, standard
ZIndex: appBar, drawer, fab, mobileStepper, speedDial
colorRole(name: "error" | "info" | "primary" | "secondary" | "success" | "warning"): ColorRole
contrastTextOn(color: string): string
createSvgIcon(icon: string | Content): (props?: SvgIconProps | undefined) => void
createTransition(properties: Name<string>, options?): string
createTransition options: duration?: "complex" | "enteringScreen" | "leavingScreen" | "short" | "shorter" | "shortest" | "standard"; easing?: "easeIn" | "easeInOut" | "easeOut" | "sharp"; delay?: string
materialBreakpoints: sm, md, lg, xl
materialTheme(options?): { readonly colors: Named<"actionActive" | "actionDisabled" | "actionDisabledBackground" | "actionFocus" | "actionHover" | "actionSelected" | "backgroundDefault …
materialTheme options: colors?: { [N in C]?: ColorValue<T> }; fonts?: { [N in F]?: Derived<T> | Font }; text?: { [N in keyof S]?: { [P in keyof S[N]]?: P extends TextPart ? TextValue<F, T>[P] : never } }; space?: { [N in Sp]?: SizeValue<T> }; corners?: { [N in Co]?: SizeValue<T> }
materialTheme options: shadows?: { [N in Sh]?: Derived<T> }; motion?: { [N in M]?: SizeValue<T> }; groups?: { [K in keyof G]?: { [N in keyof G[K]]?: OwnValue<T> } }; page?: ThemeData["page"]; moreContrast?: T extends AppTheme<infer X> ? X : never; density?: "comfortable" | "compact"
materialTheme options: components?: Partial<MaterialComponents>
ripple(options?: { centered?: boolean; color?: string; pulses?: boolean }): ModifierChain
spacing(steps: number): string
tintOf(color: string, tint: "activated" | "focus" | "hover" | "line" | "selected" | "underline"): string
```

## Types

```text
type AccordionActionsProps: as?: TagName; modifier?; disableSpacing?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type AccordionDefaults: disableGutters?: boolean; timeout?: number | "auto"; variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type AccordionDetailsProps: as?: TagName; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type AccordionGroupProps: allowMultiple?: boolean; modifier?
type AccordionSummaryDefaults: expandIcon?: Content; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, icon? }; parts?: { content?, expandIconWrapper? }
type Adornments: startAdornment?: string | Content; endAdornment?: string | Content
type AlertDefaults: severity?: "error" | "info" | "success" | "warning"; variant?: "standard" | "outlined" | "filled"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; closeText?: string; role?: "alert" | "status" | "none"; shape?; textStyle?; contentPadding?
type AlertDefaults: colors?: { border?, container?, content?, icon? }; parts?: { action?, closeButton?, icon?, message? }
type AlertSeverity = "success" | "info" | "warning" | "error"
type AlertTitleDefaults: variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
type AppBarColor = "default" | "inherit" | "transparent" | ColorName
type AppBarDefaults: position?: "absolute" | "fixed" | "relative" | "static" | "sticky"; color?: "default" | "error" | "info" | "inherit" | "primary" | "secondary" | "success" | "transparent" | "warning"; enableColorOnDark?: boolean; elevation?: Elevation; anchor?: "top" | "bottom"
type AppBarDefaults: hideOnScroll?: boolean; elevateOnScroll?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type AppBarPosition = "fixed" | "absolute" | "sticky" | "static" | "relative"
type AutocompleteDefaults: fullWidth?: boolean; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
type AutocompleteDefaults: parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"
type AutocompleteDefaults: color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; disableUnderline?: boolean
type AutocompleteLabels: open: string; close: string; clear: string; loading: string; empty: string; failed: string; results: (count: number, hasMore: boolean) => string; remove: (label: string) => string
type AutocompleteOption = string | SearchableOption<Id>
type AutocompleteOptions: label: string; options: readonly T[]; placeholder?: string; labelFor?: (id: Id) => string | undefined; disableClearable?: boolean; optionContent?: (option: T, state: OptionState) => void; maxOptions?: number; labels?: Partial<AutocompleteLabels>; readOnly?: boolean
type AutocompleteOptions: autofocus?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"
type AutocompleteOptions: color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content
type AutocompleteOptions: endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
type AutocompleteOptions: parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; optionId?: (option: T) => Id; optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined
type AutocompleteOptions: optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string; filter?: "contains" | "none" | ((option: T, query: string) => boolean)
type AutocompleteOptions: onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean
type AvatarDefaults: variant?: "circular" | "rounded" | "square"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { fallback?, img? }
type AvatarGroupDefaults: max?: number; spacing?: "small" | "medium" | number; variant?: "circular" | "rounded" | "square"; surplusLabel?: (rest: number) => string; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { surplus? }
type AvatarVariant = "circular" | "rounded" | "square"
type BackdropDefaults: invisible?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
type BadgeDefaults: variant?: "standard" | "dot"; color?: "default" | ColorName; max?: number; overlap?: "rectangular" | "circular"; anchorOrigin?: { vertical?: "top" | "bottom"; horizontal?: "start" | "end" }; showZero?: boolean; shape?; textStyle?; contentPadding?
type BadgeDefaults: colors?: { border?, container?, content? }; parts?: { badge? }
type BottomNavigationActionDefaults: showLabel?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected? }; parts?: { label? }; disableRipple?: boolean
type BottomNavigationDefaults: showLabels?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type BoxProps: as?: TagName; modifier?
type BreadcrumbsDefaults: maxItems?: number; itemsBeforeCollapse?: number; itemsAfterCollapse?: number; expandText?: string; separator?: string | Content; underline?: "always" | "hover" | "none"; shape?; textStyle?; contentPadding?; colors?: { content?, current?, separator? }
type BreadcrumbsDefaults: parts?: { current?, link?, more?, separator? }
type ButtonColor = ColorName | "inherit"
type ButtonDefaults: variant?: "contained" | "outlined" | "text"; size?: "large" | "medium" | "small"; color?: "error" | "info" | "inherit" | "primary" | "secondary" | "success" | "warning"; disableElevation?: boolean; fullWidth?: boolean; shape?; textStyle?; contentPadding?
type ButtonDefaults: colors?: { border?, container?, content? }; parts?: { endIcon?, loadingIndicator?, startIcon? }; disableRipple?: boolean
type ButtonGroupDefaults: variant?: "contained" | "outlined" | "text"; orientation?: "horizontal" | "vertical"; size?: "large" | "medium" | "small"; color?: "error" | "info" | "inherit" | "primary" | "secondary" | "success" | "warning"; disableElevation?: boolean; fullWidth?: boolean; shape?
type ButtonGroupDefaults: textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { endIcon?, loadingIndicator?, startIcon? }; disableRipple?: boolean
type ButtonSize = "small" | "medium" | "large"
type ButtonVariant = "text" | "outlined" | "contained"
type CardActionAreaDefaults: shape?; textStyle?; contentPadding?; colors?: { container?, content? }; parts?: { focusHighlight? }; disableRipple?: boolean
type CardActionsProps: as?: TagName; modifier?; disableSpacing?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type CardContentProps: as?: TagName; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type CardDefaults: raised?: boolean; variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type CardHeaderDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, subheader? }; parts?: { action?, avatar?, content?, subheader?, title? }
type CardMediaDefaults: height?: Size; shape?; contentPadding?
type CellAlign = "start" | "center" | "end" | "left" | "right" | "justify" | "inherit"
type CellPadding = "normal" | "checkbox" | "none"
type CheckboxDefaults: shape?; textStyle?; contentPadding?; colors?: { checked?, error?, helperText?, label?, unchecked? }; parts?: { control?, helperText?, icon?, input?, label? }; size?: "small" | "medium"; color?: "default" | ColorName; labelPlacement?: "bottom" | "end" | "start" | "top"
type CheckboxDefaults: edge?: "start" | "end"; disableRipple?: boolean
type ChipDefaults: variant?: "filled" | "outlined"; size?: "small" | "medium"; color?: "default" | ColorName; deleteLabel?: string | ((label: string) => string); shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { avatar?, deleteIcon?, icon?, label? }
type ChipDefaults: disableRipple?: boolean
type ChoiceDefaults: size?: "small" | "medium"; color?: "default" | ColorName; labelPlacement?: "bottom" | "end" | "start" | "top"; edge?: "start" | "end"; disableRipple?: boolean
type ChoiceOptions: label?: string; contentDescription?: string; enabled?: boolean; name?: string; value?: string; required?: boolean; modifier?; error?: string | null; helperText?: string; animationSpec?
type CircularProgressDefaults: size?: Size; thickness?: number; color?: ColorName | "inherit"; enableTrackSlot?: boolean; disableShrink?: boolean; colors?: { indicator?, track? }; parts?: { circle?, svg?, track? }
type ColorName = "primary" | "secondary" | "error" | "warning" | "info" | "success"
type ColorRole: main: string; light: string; dark: string; contrastText: string; text: string
type ContainerDefaults: maxWidth?: ContainerWidth | false | (string & {}); fixed?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?
type ContainerWidth = keyof typeof Widths
type ControlMessage: error?: string | null; helperText?: string; animationSpec?
type DataGridColors = "container" | "content" | "border" | "header" | "selected"
type DataGridDefaults: showToolbar?: boolean; disableColumnSelector?: boolean; disableDensitySelector?: boolean; disableQuickFilter?: boolean; disableColumnMenu?: boolean; rowHeight?: number | "auto"; labels?: Partial<DataGridLabels>; shape?; textStyle?; contentPadding?
type DataGridDefaults: colors?: { border?, container?, content?, header?, selected? }; parts?: { cell?, columnHeader?, columnHeaders?, footerContainer?, groupRow?, main?, panel?, row?, selectionBar?, summary?, toolbar? }
type DataGridLabels: sortAscending: string; sortDescending: string; unsort: string; filterColumn: string; manageColumns: string; resetColumns: string; noRows: string; loading: string; retry: string; search: string; results: (count: number) => string; noMatches: string; filters: string
type DataGridLabels: clearFilters: string; minimum: string; maximum: string; any: string; yes: string; no: string; view: string; columns: string; density: string; comfortable: string; compact: string; export: string; sortBy: string; ascending: (column: string) => string
type DataGridLabels: descending: (column: string) => string; selectRow: (row: string) => string; selectPage: string; selectAll: (count: number) => string; selected: (count: number) => string; clearSelection: string; copy: string; copied: string; details: (row: string) => string
type DataGridLabels: resize: (column: string) => string; columnMenu?: (column: string) => string; moveToStart?: string; moveToEnd?: string; columnMoved?: (column: string, position: number, count: number) => string; pinToStart?: string; pinToEnd?: string; unpin?: string; hideColumn?: string
type DataGridLabels: groupBy?: string; ungroup?: string; groupCount?: (count: number) => string
type DataGridParts = "toolbar" | "main" | "columnHeaders" | "columnHeader" | "row" | "cell" | "groupRow" | "summary" | "footerContainer" | "selectionBar" | "panel"
type DialogActionsProps: as?: TagName; modifier?; disableSpacing?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type DialogContentProps: as?: TagName; modifier?; dividers?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type DialogContentTextDefaults: variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
type DialogDefaults: maxWidth?: ContainerWidth | false | (string & {}); fullWidth?: boolean; fullScreen?: Responsive<boolean>; scroll?: "paper" | "body"; transition?: "fade" | "grow" | "slide" | "zoom"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type DialogDefaults: parts?: { backdrop? }
type DialogTitleDefaults: shape?; textStyle?; contentPadding?; colors?: { container?, content? }
type DialogTransition = "fade" | "grow" | "zoom" | "slide"
type DisplayedRows: from: number; to: number; count: number | undefined; page: number
type DividerDefaults: variant?: "fullWidth" | "inset" | "middle"; textAlign?: "start" | "center" | "end"; shape?; textStyle?; contentPadding?; colors?: { border?, content? }; parts?: { wrapper? }
type DrawerAnchor = "start" | "end" | "top" | "bottom"
type DrawerDefaults: variant?: "temporary" | "persistent" | "permanent" | "mini"; anchor?: "bottom" | "end" | "start" | "top"; width?: Size; miniWidth?: Size; elevation?: Elevation; hideBackdrop?: boolean; shape?; textStyle?; contentPadding?; colors?: { backdrop?, border?, container?, content? }
type Duration = keyof typeof DURATIONS
type EasingName = Exclude<keyof typeof theme.motion, Duration>
type Elevation = 0 | Height
type FabDefaults: variant?: "circular" | "extended"; size?: "large" | "medium" | "small"; color?: "default" | "inherit" | ColorName; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { loadingIndicator? }; disableRipple?: boolean
type FadeProps: modifier?; timeout?: Timeout; easing?: TimeoutEasing
type FieldColors = "container" | "content" | "border" | "focused" | "label" | "icon" | "error" | "helperText"
type FieldDefaults: variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type FieldOptions: label: string; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; error?: string | null; helperText?: string; animationSpec?
type FieldParts = "label" | "field" | "input" | "outline" | "startAdornment" | "endAdornment" | "helperText"
type FieldSize = "small" | "medium"
type FieldVariant = "outlined" | "filled" | "standard"
type FormControlLabelDefaults: labelPlacement?: "bottom" | "end" | "start" | "top"; shape?; textStyle?; contentPadding?; colors?: { content?, error? }; parts?: { label? }
type FormGroupDefaults: row?: boolean; shape?; textStyle?; contentPadding?; colors?: { error?, helperText?, label? }; parts?: { helperText?, label?, options? }
type FormHelperTextDefaults: shape?; textStyle?; contentPadding?; colors?: { content?, error? }
type FormLabelDefaults: shape?; textStyle?; contentPadding?; colors?: { content?, error? }
type FreeTextProps: freeSolo: true; value: string; onValueChange: (text: string, option: T | null) => void; label: string; options: readonly T[]; multiple?: false; placeholder?: string; labelFor?: (id: Id) => string | undefined; disableClearable?: boolean
type FreeTextProps: optionContent?: (option: T, state: OptionState) => void; maxOptions?: number; labels?: Partial<AutocompleteLabels>; readOnly?: boolean; autofocus?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null
type FreeTextProps: helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type FreeTextProps: hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number
type FreeTextProps: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }; parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; optionId?: (option: T) => Id
type FreeTextProps: optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
type FreeTextProps: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean
type FreeTextsProps: multiple: true; freeSolo: true; value: readonly string[]; onValueChange: (texts: string[]) => void; label: string; options: readonly T[]; placeholder?: string; labelFor?: (id: Id) => string | undefined; disableClearable?: boolean
type FreeTextsProps: optionContent?: (option: T, state: OptionState) => void; maxOptions?: number; labels?: Partial<AutocompleteLabels>; readOnly?: boolean; autofocus?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null
type FreeTextsProps: helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type FreeTextsProps: hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number
type FreeTextsProps: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }; parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; optionId?: (option: T) => Id
type FreeTextsProps: optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
type FreeTextsProps: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean
type GridDefaults: spacing?: Responsive<number | string>; rowSpacing?: Responsive<number | string>; columnSpacing?: Responsive<number | string>; columns?: Responsive<number>
type IconButtonDefaults: size?: "large" | "medium" | "small"; color?: "default" | "inherit" | ColorName; edge?: "start" | "end"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { loadingIndicator? }; disableRipple?: boolean
type ImageListDefaults: variant?: "masonry" | "quilted" | "standard" | "woven"; cols?: Responsive<number>; gap?: number; rowHeight?: number | "auto"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type ImageListItemBarDefaults: position?: "bottom" | "top" | "below"; actionPosition?: "start" | "end"; shape?; textStyle?; contentPadding?; colors?: { container?, content? }; parts?: { actionIcon?, subtitle?, title?, titleWrap? }
type ImageListItemDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type ImageListVariant = "standard" | "quilted" | "woven" | "masonry"
type LabelPlacement = "end" | "start" | "top" | "bottom"
type LinearProgressDefaults: color?: ColorName | "inherit"; shape?; textStyle?; contentPadding?; colors?: { indicator?, track? }; parts?: { bar1?, bar2?, dashed? }
type LinkDefaults: underline?: "always" | "hover" | "none"; color?: TextColor; variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
type ListDefaults: dense?: boolean; disablePadding?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type ListItemButtonDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { expandIcon? }; alignItems?: "center" | "flex-start"; dense?: boolean; disableGutters?: boolean; divider?: boolean; disableRipple?: boolean
type ListItemDefaults: disablePadding?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { secondaryAction? }; alignItems?: "center" | "flex-start"; dense?: boolean; disableGutters?: boolean; divider?: boolean
type ListItemSlotDefaults: shape?; textStyle?; contentPadding?; colors?: { container?, content? }
type ListItemSlotProps: modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
type ListItemTextDefaults: inset?: boolean; shape?; textStyle?; contentPadding?; colors?: { content?, secondary? }; parts?: { primary?, secondary? }
type ListSubheaderDefaults: color?: "default" | "inherit" | "primary"; disableGutters?: boolean; disableSticky?: boolean; inset?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content? }
type MasonryDefaults: columns?: Responsive<number>; spacing?: number | string
type MaterialComponentName = keyof MaterialComponents
type MaterialComponents: container: ContainerDefaults; grid: GridDefaults; stack: StackDefaults; paper: PaperDefaults; typography: TypographyDefaults; link: LinkDefaults; svgIcon: SvgIconDefaults; button: ButtonDefaults; buttonGroup: ButtonGroupDefaults; fab: FabDefaults
type MaterialComponents: iconButton: IconButtonDefaults; avatar: AvatarDefaults; avatarGroup: AvatarGroupDefaults; chip: ChipDefaults; badge: BadgeDefaults; divider: DividerDefaults; list: ListDefaults; listItem: ListItemDefaults; listItemButton: ListItemButtonDefaults
type MaterialComponents: listItemIcon: ListItemSlotDefaults; listItemAvatar: ListItemSlotDefaults; listItemText: ListItemTextDefaults; listSubheader: ListSubheaderDefaults; tableSortLabel: TableSortLabelDefaults; tableCell: TableCellDefaults; tableRow: TableRowDefaults; table: TableDefaults
type MaterialComponents: tableContainer: TableContainerDefaults; formLabel: FormLabelDefaults; formHelperText: FormHelperTextDefaults; formControlLabel: FormControlLabelDefaults; formGroup: FormGroupDefaults; checkbox: CheckboxDefaults; radio: RadioDefaults; radioGroup: RadioGroupDefaults
type MaterialComponents: switch: SwitchDefaults; slider: SliderDefaults; rating: RatingDefaults; textField: TextFieldDefaults; numberField: NumberFieldDefaults; select: SelectDefaults; autocomplete: AutocompleteDefaults; toggleButton: ToggleButtonDefaults
type MaterialComponents: toggleButtonGroup: ToggleButtonGroupDefaults; transferList: TransferListDefaults; alert: AlertDefaults; alertTitle: AlertTitleDefaults; circularProgress: CircularProgressDefaults; linearProgress: LinearProgressDefaults; skeleton: SkeletonDefaults; card: CardDefaults
type MaterialComponents: cardHeader: CardHeaderDefaults; cardMedia: CardMediaDefaults; cardContent: CardContentDefaults; cardActions: CardActionsDefaults; cardActionArea: CardActionAreaDefaults; accordionSummary: AccordionSummaryDefaults; accordionDetails: AccordionDetailsDefaults
type MaterialComponents: accordionActions: AccordionActionsDefaults; accordion: AccordionDefaults; backdrop: BackdropDefaults; dialog: DialogDefaults; dialogTitle: DialogTitleDefaults; dialogContent: DialogContentDefaults; dialogContentText: DialogContentTextDefaults
type MaterialComponents: dialogActions: DialogActionsDefaults; snackbarContent: SnackbarContentDefaults; snackbar: SnackbarDefaults; tooltip: TooltipDefaults; imageList: ImageListDefaults; imageListItem: ImageListItemDefaults; imageListItemBar: ImageListItemBarDefaults; masonry: MasonryDefaults
type MaterialComponents: timeline: TimelineDefaults; timelineItem: TimelineItemDefaults; timelineDot: TimelineDotDefaults; timelineConnector: TimelineConnectorDefaults; timelineContent: TimelineTextDefaults; timelineOppositeContent: TimelineTextDefaults; appBar: AppBarDefaults
type MaterialComponents: toolbar: ToolbarDefaults; bottomNavigation: BottomNavigationDefaults; bottomNavigationAction: BottomNavigationActionDefaults; breadcrumbs: BreadcrumbsDefaults; drawer: DrawerDefaults; menu: MenuDefaults; menuItem: MenuItemDefaults; menubar: MenubarDefaults
type MaterialComponents: menubarItem: MenubarItemDefaults; modal: ModalDefaults; paginationItem: PaginationItemDefaults; pagination: PaginationDefaults; tablePagination: TablePaginationDefaults; popover: PopoverDefaults; scaffold: ScaffoldDefaults; speedDial: SpeedDialDefaults
type MaterialComponents: speedDialAction: SpeedDialActionDefaults; stepper: StepperDefaults; mobileStepper: MobileStepperDefaults; tabs: TabsDefaults; tabPanel: TabPanelDefaults; tab: TabDefaults; richTreeView: RichTreeViewDefaults; dataGrid: DataGridDefaults; chart: ChartLook
type MaterialComponents: comboChart: ComboChartLook; areaChart: AreaChartLook; barChart: BarChartLook; gauge: GaugeLook; lineChart: LineChartLook; scatterChart: ScatterChartLook; pieChart: PieChartLook; radarChart: RadarChartLook; sparkline: SparklineLook; dateCalendar: DateCalendarDefaults
type MaterialComponents: pickersToolbar: PickersToolbarDefaults; timeClock: TimeClockDefaults; datePicker: PickerFieldDefaults; dateRangePicker: PickerFieldDefaults; multiSectionDigitalClock: MultiSectionDigitalClockDefaults; timePicker: PickerFieldDefaults; dateTimePicker: PickerFieldDefaults
type MenuDefaults: dense?: boolean; elevation?: Elevation; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type MenuGroupProps: label: string; hideLabel?: boolean; modifier?
type MenuItemDefaults: dense?: boolean; divider?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { arrow?, check?, hint? }; disableRipple?: boolean
type MenuItemOptions: enabled?: boolean; hint?: string; modifier?; dense?: boolean; divider?: boolean; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: { arrow?, check?, hint? }; disableRipple?: boolean
type MenubarDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type MenubarItemDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; disableRipple?: boolean
type MobileStepperDefaults: variant?: "dots" | "text" | "progress"; position?: "bottom" | "top" | "static"; stepLabel?: (step: number, steps: number) => string; shape?; textStyle?; contentPadding?; colors?: { active?, container?, content?, icon? }; parts?: { dot?, dots?, progress? }
type ModalDefaults: hideBackdrop?: boolean; shape?; textStyle?; contentPadding?; parts?: { backdrop? }
type NumberFieldDefaults: buttons?: "end" | "sides"; increaseLabel?: string; decreaseLabel?: string; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }
type NumberFieldDefaults: parts?: { decrease?, endAdornment?, field?, helperText?, increase?, input?, label?, outline?, startAdornment? }; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"
type NumberFieldDefaults: margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type OneChoiceProps: value: Id | null; onValueChange: (id: Id | null, option: T | null) => void; label: string; options: readonly T[]; multiple?: false; freeSolo?: false; placeholder?: string; labelFor?: (id: Id) => string | undefined; disableClearable?: boolean
type OneChoiceProps: optionContent?: (option: T, state: OptionState) => void; maxOptions?: number; labels?: Partial<AutocompleteLabels>; readOnly?: boolean; autofocus?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null
type OneChoiceProps: helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type OneChoiceProps: hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; highlightMatches?: boolean; filterSelectedOptions?: boolean; limitTags?: number
type OneChoiceProps: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }; parts?: { arrow?, chip?, clear?, endAdornment?, field?, group?, helperText?, input?, label?, list?, match?, option?, outline?, startAdornment? }; optionId?: (option: T) => Id
type OneChoiceProps: optionLabel?: (option: T) => string; optionDescription?: (option: T) => string | undefined; optionIcon?: (option: T) => Content | undefined; optionEnabled?: (option: T) => boolean; optionGroup?: (option: T) => string | undefined; optionSearchText?: (option: T) => string
type OneChoiceProps: filter?: "contains" | "none" | ((option: T, query: string) => boolean); onQueryChange?: (query: string) => void; loading?: boolean; onLoadMore?: () => void; failed?: boolean
type OneChoiceSelectProps: value: string; onValueChange: (value: string) => void; options: readonly (SelectOption | SelectOptionGroup)[]; label: string; multiple?: false; placeholder?: string; optionContent?: (option: SelectOption, state: { isSelected: boolean }) => void
type OneChoiceSelectProps: renderValue?: (chosen: readonly SelectOption[]) => void; readOnly?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"
type OneChoiceSelectProps: size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean
type OneChoiceSelectProps: startAdornment?: string | Content; endAdornment?: string | Content; native?: boolean; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
type OneChoiceSelectProps: parts?: { arrow?, endAdornment?, field?, group?, helperText?, input?, label?, list?, option?, outline?, startAdornment? }
type PageLabel = (to: number | PageStep, isSelected: boolean) => string
type PaginationDefaults: siblingCount?: number; boundaryCount?: number; showFirstButton?: boolean; showLastButton?: boolean; hidePrevButton?: boolean; hideNextButton?: boolean; pageLabel?: PageLabel; variant?: "text" | "outlined"; shape?; size?: "large" | "medium" | "small"
type PaginationDefaults: color?: "standard" | ColorName; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected?, selectedContent? }; parts?: { icon? }; disableRipple?: boolean
type PaginationItemDefaults: variant?: "text" | "outlined"; shape?; size?: "large" | "medium" | "small"; color?: "standard" | ColorName; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected?, selectedContent? }; parts?: { icon? }; disableRipple?: boolean
type PaginationPlace = number | PageStep | "gap"
type PaginationSize = "small" | "medium" | "large"
type PaperDefaults: variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type PaperVariant = "elevation" | "outlined"
type PopoverDefaults: placement?: "bottom" | "bottom-end" | "bottom-start" | "end" | "end-end" | "end-start" | "start" | "start-end" | "start-start" | "top" | "top-end" | "top-start"; gap?: number; elevation?: Elevation; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type PopoverPlacement = PopupSide | `${PopupSide}-${"start" | "end"}`
type RadioDefaults: shape?; textStyle?; contentPadding?; colors?: { checked?, error?, helperText?, label?, unchecked? }; parts?: { control?, helperText?, icon?, input?, label? }; size?: "small" | "medium"; color?: "default" | ColorName; labelPlacement?: "bottom" | "end" | "start" | "top"
type RadioDefaults: edge?: "start" | "end"; disableRipple?: boolean
type RadioGroupDefaults: row?: boolean; shape?; textStyle?; contentPadding?; colors?: { error?, helperText?, label? }; parts?: { helperText?, label?, options? }
type RatingDefaults: size?: "small" | "medium" | "large"; max?: number; precision?: number; textStyle?; colors?: { empty?, error?, filled?, helperText?, label? }; parts?: { helperText?, icon?, label? }
type Responsive = T | { readonly xs?: T; readonly sm?: T; readonly md?: T; readonly lg?: T; readonly xl?: T }
type RichTreeViewDefaults: itemChildrenIndentation?: number; labels?: Partial<TreeViewLabels>; shape?; textStyle?; contentPadding?; colors?: { container?, content?, error?, icon?, selected? }; parts?: { checkbox?, content?, icon?, iconContainer?, label?, labelInput? }
type RippleOptions: centered?: boolean; color?: string; pulses?: boolean
type ScaffoldDefaults: drawerPlacement?: "belowAppBar" | "fullHeight"; skipLinkLabel?: string; shape?; textStyle?; contentPadding?; colors?: { container?, content? }; parts?: { content?, skipLink? }
type SelectDefaults: native?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }; parts?: { arrow?, endAdornment?, field?, group?, helperText?, input?, label?, list?, option?, outline?, startAdornment? }
type SelectDefaults: variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type SelectOptions: options: readonly (SelectOption | SelectOptionGroup)[]; label: string; placeholder?: string; optionContent?: (option: SelectOption, state: { isSelected: boolean }) => void; renderValue?: (chosen: readonly SelectOption[]) => void; readOnly?: boolean; name?: string
type SelectOptions: onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"
type SelectOptions: margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; native?: boolean
type SelectOptions: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }; parts?: { arrow?, endAdornment?, field?, group?, helperText?, input?, label?, list?, option?, outline?, startAdornment? }
type SeveralChoicesSelectProps: multiple: true; value: readonly string[]; onValueChange: (value: string[]) => void; options: readonly (SelectOption | SelectOptionGroup)[]; label: string; native?: false; placeholder?: string
type SeveralChoicesSelectProps: optionContent?: (option: SelectOption, state: { isSelected: boolean }) => void; renderValue?: (chosen: readonly SelectOption[]) => void; readOnly?: boolean; name?: string; onBlur?: () => void; modifier?; shape?; textStyle?; contentPadding?; error?: string | null
type SeveralChoicesSelectProps: helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean
type SeveralChoicesSelectProps: disableUnderline?: boolean; hiddenLabel?: boolean; required?: boolean; enabled?: boolean; startAdornment?: string | Content; endAdornment?: string | Content; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label?, selected? }
type SeveralChoicesSelectProps: parts?: { arrow?, endAdornment?, field?, group?, helperText?, input?, label?, list?, option?, outline?, startAdornment? }
type SkeletonDefaults: variant?: "text" | "circular" | "rectangular" | "rounded"; animation?: "pulse" | "wave" | false; shape?; textStyle?; contentPadding?; colors?: { container? }
type SliderDefaults: size?: "small" | "medium"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; valueLabelDisplay?: "off" | "auto" | "on"; track?: "normal" | "inverted" | false; shape?; textStyle?
type SliderDefaults: colors?: { error?, helperText?, label?, rail?, thumb?, track?, valueLabel? }; parts?: { helperText?, label?, mark?, markLabel?, rail?, slider?, thumb?, track?, valueLabel? }
type SliderMarkOption: value: number; label?: string
type SliderOptions: label?: string; contentDescription?: string; min?: number; max?: number; step?: number; marks?: boolean | readonly (number | SliderMarkOption)[]; orientation?: "horizontal" | "vertical"; valueText?: (value: number) => string; enabled?: boolean; name?: string; modifier?
type SliderOptions: size?: "small" | "medium"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; valueLabelDisplay?: "off" | "auto" | "on"; track?: "normal" | "inverted" | false; shape?; textStyle?
type SliderOptions: colors?: { error?, helperText?, label?, rail?, thumb?, track?, valueLabel? }; parts?: { helperText?, label?, mark?, markLabel?, rail?, slider?, thumb?, track?, valueLabel? }; error?: string | null; helperText?: string; animationSpec?
type SnackbarContentDefaults: role?: "alert" | "status" | "none"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { action?, message? }
type SnackbarDefaults: anchorOrigin?: { vertical?: "top" | "bottom"; horizontal?: "start" | "center" | "end" }; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { action?, content?, message? }
type SortDirection = "asc" | "desc"
type SpeedDialActionDefaults: showLabel?: boolean; labelPlacement?: "start" | "end" | "top" | "bottom"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, label? }; parts?: { label? }
type SpeedDialDefaults: direction?: "down" | "end" | "start" | "up"; color?: "default" | "inherit" | ColorName; opensOnHover?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { actions?, fab? }
type SpeedDialIconProps: icon?: Content; openIcon?: Content; modifier?
type StackDefaults: direction?: Responsive<StackDirection>; spacing?: Responsive<number | string>
type StackDirection = "row" | "row-reverse" | "column" | "column-reverse"
type StepIconProps: text?: string; modifier?
type StepItem: label: string; id?: string; description?: string; optional?: boolean; completed?: boolean; error?: boolean; enabled?: boolean; expanded?: boolean
type StepLabelProps: optional?: string | Content; icon?: Content; modifier?
type StepperDefaults: orientation?: "horizontal" | "vertical"; alternativeLabel?: boolean; labels?: Partial<StepLabels>; shape?; textStyle?; contentPadding?; colors?: { active?, activeContent?, container?, content?, error?, icon?, label?, line? }
type StepperDefaults: parts?: { connector?, content?, iconContainer?, label?, labelContainer?, optional?, step?, stepIcon? }
type SvgIconDefaults: fontSize?: "inherit" | "large" | "medium" | "small"; color?: "inherit" | "action" | "disabled" | ColorName | (string & {}); colors?: { content? }
type SvgIconSize = "inherit" | "small" | "medium" | "large"
type SwitchDefaults: shape?; textStyle?; contentPadding?; colors?: { checked?, error?, helperText?, label?, thumb?, track? }; parts?: { control?, helperText?, input?, label?, thumb?, track? }; size?: "small" | "medium"; color?: "default" | ColorName
type SwitchDefaults: labelPlacement?: "bottom" | "end" | "start" | "top"; edge?: "start" | "end"; disableRipple?: boolean
type TabContextProps: value: string; onValueChange: (value: string) => void
type TabDefaults: iconPosition?: "top" | "bottom" | "start" | "end"; wrapped?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected? }; parts?: { icon? }; disableRipple?: boolean
type TabPanelDefaults: shape?; textStyle?; contentPadding?; colors?: { container?, content? }
type TableCellDefaults: align?: "center" | "end" | "inherit" | "justify" | "left" | "right" | "start"; padding?: "checkbox" | "none" | "normal"; size?: "medium" | "small"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type TableColumn: header: string; cell: (row: T) => string | number | void; headerContent?: Content; sortBy?: (row: T) => SortValue; align?: "center" | "end" | "inherit" | "justify" | "left" | "right" | "start"; padding?: "checkbox" | "none" | "normal"; id?: string
type TableColumn: footer?: string | number | Content; width?: Size; sortable?: boolean; descendingFirst?: boolean; headerModifier?: ModifierChain; cellModifier?: ModifierChain | ((row: T) => ModifierChain); footerModifier?: ModifierChain
type TableContainerDefaults: variant?: "elevation" | "outlined"; elevation?: Elevation; square?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type TableDefaults: size?: "medium" | "small"; padding?: "checkbox" | "none" | "normal"; stickyHeader?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }; parts?: { caption? }
type TablePaginationDefaults: rowsPerPageOptions?: readonly number[]; showFirstButton?: boolean; showLastButton?: boolean; labelRowsPerPage?: string; labelDisplayedRows?: (rows: DisplayedRows) => string; pageLabel?: PageLabel; shape?; textStyle?; contentPadding?
type TablePaginationDefaults: colors?: { border?, container?, content? }; parts?: { actions?, displayedRows?, select?, selectLabel?, toolbar? }
type TableRowDefaults: hover?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected? }
type TableSortLabelDefaults: hideSortIcon?: boolean; shape?; textStyle?; contentPadding?; colors?: { content? }; parts?: { icon? }
type TabsDefaults: variant?: "standard" | "fullWidth" | "scrollable"; orientation?: "horizontal" | "vertical"; centered?: boolean; textColor?: "primary" | "secondary" | "inherit"; indicatorColor?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; scrollButtons?: "auto" | boolean
type TabsDefaults: allowScrollButtonsMobile?: boolean; selectionFollowsFocus?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, indicator?, selected? }; parts?: { indicator?, list?, scrollButtons?, scroller? }
type TextColor = ColorName | "textPrimary" | "textSecondary" | "textDisabled" | "inherit" | (string & {})
type TextFieldDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; parts?: { endAdornment?, field?, helperText?, input?, label?, outline?, startAdornment? }; variant?: "filled" | "outlined" | "standard"
type TextFieldDefaults: size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type TimelineConnectorDefaults: shape?; colors?: { container? }
type TimelineConnectorProps: modifier?; shape?; colors?: { container? }
type TimelineDefaults: position?: "alternate" | "alternate-reverse" | "end" | "start"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type TimelineDotDefaults: variant?: "filled" | "outlined"; color?: "grey" | "inherit" | ColorName; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type TimelineItemDefaults: position?: "alternate" | "alternate-reverse" | "end" | "start"; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type TimelinePosition = "start" | "end" | "alternate" | "alternate-reverse"
type TimelineTextDefaults: variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
type Tint = keyof typeof TINTS
type ToggleButtonDefaults: size?: "small" | "medium" | "large"; color?: "standard" | ColorName; fullWidth?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; disableRipple?: boolean
type ToggleButtonGroupDefaults: orientation?: "horizontal" | "vertical"; size?: "small" | "medium" | "large"; color?: "standard" | ColorName; fullWidth?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; disableRipple?: boolean
type ToggleButtonGroupProps: value: string | null or string or readonly string[]; onValueChange: (value: string | null) => void or (value: string) => void or (value: string[]) => void; contentDescription: string; exclusive?: true or false; required?: false or true; enabled?: boolean; modifier?
type ToggleButtonGroupProps: orientation?: "horizontal" | "vertical"; size?: "small" | "medium" | "large"; color?: "standard" | ColorName; fullWidth?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected? }; parts?: {  }; disableRipple?: boolean
type ToolbarDefaults: variant?: "regular" | "dense"; disableGutters?: boolean; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content? }
type TooltipDefaults: placement?: "bottom" | "bottom-end" | "bottom-start" | "end" | "end-end" | "end-start" | "start" | "start-end" | "start-start" | "top" | "top-end" | "top-start"; arrow?: boolean; enterDelay?: number; shape?; textStyle?; contentPadding?
type TooltipDefaults: colors?: { border?, container?, content? }; parts?: { arrow? }
type TooltipPlacement = PopupSide | `${PopupSide}-${"start" | "end"}`
type TransferListDefaults: showSelectAll?: boolean; shape?; textStyle?; contentPadding?; colors?: { checked?, container?, content?, error?, helperText? }; parts?: { button?, header?, helperText?, list?, option? }
type TransferListLabels: available: string; chosen: string; count?: (marked: number, all: number) => string; move?: (to: string, all: boolean) => string; moved?: (count: number, to: string) => string
type TreeViewLabels: rename: (name: string) => string; loading: string; loaded: (name: string, count: number) => string; failed: (name: string) => string; cut: (names: readonly string[]) => string; moved: (names: readonly string[], target: string | null) => string
type TypographyDefaults: variant?: TypographyVariant; shape?; textStyle?; contentPadding?; colors?: { content? }
type TypographyVariant = keyof typeof TextStyles | "inherit"
type ZoomProps: modifier?; timeout?: Timeout; easing?: TimeoutEasing
```

Types of options that are written out above: AccordionActionsDefaults, AccordionDetailsDefaults, AccordionProps, AccordionSummaryProps, AlertProps, AlertTitleProps, AppBarProps, AutocompleteProps, AvatarGroupProps, AvatarProps, BackdropProps, BadgeProps, BottomNavigationActionProps, BottomNavigationProps, BreadcrumbsProps, ButtonGroupProps, ButtonLook, ButtonProps, CardActionAreaProps, CardActionsDefaults, CardContentDefaults, CardHeaderProps, CardMediaProps, CardProps, CheckboxProps, ChipProps, CircularProgressProps, CollapseProps, ColumnTableProps, ContainerProps, ContextMenuProps, DataGridProps, DialogActionsDefaults, DialogContentDefaults, DialogContentTextProps, DialogProps, DialogTitleProps, DividerProps, DrawerProps, ExclusiveToggleButtonGroupProps, FabProps, FieldLook, FormControlLabelProps, FormGroupProps, FormHelperTextProps, FormLabelProps, GridProps, GrowProps, IconButtonProps, ImageListItemBarProps, ImageListItemProps, ImageListProps, LinearProgressProps, LinkProps, ListItemButtonProps, ListItemProps, ListItemTextProps, ListProps, ListSubheaderProps, MasonryProps, MaterialThemeChanges, MaterialThemeProps, MenuCheckboxItemProps, MenuItemProps, MenuListProps, MenuProps, MenuRadioItemProps, MenubarItemProps, MenubarMenuProps, MenubarProps, MobileStepperProps, ModalProps, NumberFieldProps, OneValueSliderProps, PaginationItemProps, PaginationProps, PaperProps, PopoverProps, RadioGroupProps, RadioProps, RatingProps, RequiredToggleButtonGroupProps, RichTreeViewProps, ScaffoldProps, SelectProps, SeveralChoicesProps, SeveralToggleButtonGroupProps, SkeletonProps, SlideProps, SliderProps, SnackbarContentProps, SnackbarProps, SpeedDialActionProps, SpeedDialProps, StackProps, StepperProps, SubMenuProps, SvgIconProps, SwitchProps, TabPanelProps, TabProps, TableCellProps, TableContainerProps, TablePaginationProps, TableProps, TableRowProps, TableSortLabelProps, TabsProps, TextFieldProps, TimelineContentProps, TimelineDotProps, TimelineItemProps, TimelineProps, ToggleButtonProps, ToolbarProps, TooltipProps, TransferListProps, TwoValuesSliderProps, TypographyProps
