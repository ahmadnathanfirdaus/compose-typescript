import { Image, mutableStateOf, remember, SnackbarHostState } from "compose-typescript";
import {
  Button, ButtonGroup, Collapse, Container, CssBaseline, Fab, Fade, Grid, Grow, IconButton, Link, MaterialTheme, Paper, Slide, Stack, SvgIcon, Typography, Zoom,
} from "compose-typescript/material";
import {
  Autocomplete, Checkbox, FormGroup, NumberField, Radio, RadioGroup, Rating, Select, Slider, Switch, TextField, ToggleButton, ToggleButtonGroup, TransferList,
} from "compose-typescript/material";
import {
  Accordion, AccordionActions, AccordionDetails, AccordionGroup, AccordionSummary, Alert, AlertTitle, Avatar, AvatarGroup, Backdrop, Badge, Card, CardActionArea, CardActions, CardContent, CardHeader, CardMedia, Chip,
  CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Divider, ImageList, ImageListItem, ImageListItemBar, LinearProgress, List, ListItem, ListItemAvatar, ListItemButton, ListItemIcon,
  ListItemText, ListSubheader, Masonry, Skeleton, Snackbar, SnackbarContent, Table, TableBody, TableCell, TableContainer, TableFooter, TableHead, TableRow, TableSortLabel, Timeline, TimelineConnector, TimelineContent,
  TimelineDot, TimelineItem, TimelineOppositeContent, TimelineSeparator, Tooltip,
} from "compose-typescript/material";

import {
  AppBar, BottomNavigation, BottomNavigationAction, Breadcrumbs, ContextMenu, Drawer, Menu, Menubar, MenubarItem, MenubarMenu, MenuCheckboxItem, MenuGroup, MenuItem, MenuList, MenuRadioItem, MobileStepper, Modal, Pagination,
  PaginationItem, Popover, Scaffold, SpeedDial, SpeedDialAction, SpeedDialIcon, StepButton, StepContent, StepIcon, StepLabel, Stepper, SubMenu, Tab, TabContext, TablePagination, TabPanel, Tabs, Toolbar,
} from "compose-typescript/material";

const Places = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const tab = remember(() => mutableStateOf("a"));
  const icon = () => SvgIcon("M1 1z");
  const words = () => Typography("Words");
  const none = () => {};
  const above = { open: isOpen.value, onDismissRequest: () => { isOpen.value = false; } };
  const Items = () => {
    MenuItem({ onClick: none, hint: "Ctrl+C" }, words);
    MenuCheckboxItem({ checked: true, onCheckedChange: none }, words);
    MenuGroup({ label: "Size" }, () => MenuRadioItem({ selected: true, onClick: none }, words));
    SubMenu({ label: "More" }, () => MenuItem({ href: "/" }, words));
  };
  Scaffold({
    skipLinkLabel: "Skip to content", appBar: () => AppBar({ position: "sticky", hideOnScroll: true }, () => Toolbar(words)), drawer: () => Drawer({ variant: "persistent", contentDescription: "Menu" }, () => Link({ href: "/" }, words)),
    bottomBar: () => BottomNavigation({ contentDescription: "Main" }, () => BottomNavigationAction({ label: "Home", icon, href: "/" })),
    floatingActionButton: () => SpeedDial({ open: isOpen.value, onOpenChange: (x) => { isOpen.value = x; }, contentDescription: "New", icon: () => SpeedDialIcon() }, () => SpeedDialAction({ label: "Photo", icon, onClick: none })),
  }, () => {
    Breadcrumbs({ items: [{ label: "Home", href: "/" }, { label: "Here" }] });
    Menu({ ...above, contentDescription: "More" }, Items);
    MenuList({ contentDescription: "More" }, Items);
    ContextMenu<string>({ contentDescription: "Row", menu: Items }, words);
    Menubar({ contentDescription: "Document" }, () => { MenubarMenu({ label: "File" }, Items); MenubarItem({ onClick: none }, words); });
    Popover({ ...above, contentDescription: "Hint" }, words);
    Modal({ ...above, contentDescription: "Photo" }, words);
    Pagination({ page: 1, count: 9, hrefFor: () => "/" }, (to) => PaginationItem({ to }));
    TablePagination({ as: "div", page: 1, count: 97, rowsPerPage: 10, onPageChange: none });
    Stepper({ contentDescription: "Order", activeStep: 1, orientation: "vertical", steps: [{ label: "A" }, { label: "B" }], onStepClick: none }, (_, { index }) => {
      if (index) StepButton();
      else StepLabel("A", { icon: () => StepIcon() });
      StepContent(words);
    });
    MobileStepper({ steps: 4, activeStep: 1, position: "static" });
    TabContext({ value: tab.value, onValueChange: (x) => { tab.value = x; } }, () => { Tabs({ contentDescription: "Tabs", variant: "scrollable" }, () => Tab({ value: "a", label: "A" })); TabPanel({ value: "a" }, words); });
    Tabs({ as: "nav", contentDescription: "Pages" }, () => Tab({ label: "Home", href: "/" }));
  });
};

const Inputs = () => {
  const text = remember(() => mutableStateOf(""));
  const isOn = remember(() => mutableStateOf(true));
  const number = remember(() => mutableStateOf(2));
  const field = { label: "Name", value: text.value, onValueChange: (x: string) => { text.value = x; } };
  const choice = { label: "Agree", checked: isOn.value, onCheckedChange: (x: boolean) => { isOn.value = x; } };
  const amount = { label: "Amount", value: number.value, onValueChange: (x: number) => { number.value = x; } };
  TextField({ ...field, helperText: "Help" });
  Select({ ...field, options: [{ value: "a", label: "A" }] });
  Autocomplete({ ...field, freeSolo: true, options: ["A", "B"] });
  FormGroup({ label: "Choices" }, () => { Checkbox(choice); Switch(choice); });
  RadioGroup(field, () => Radio({ value: "a", label: "A" }));
  NumberField(amount);
  Slider(amount);
  Rating(amount);
  ToggleButtonGroup({ contentDescription: "Format", value: ["b"], onValueChange: () => {} }, () => ToggleButton({ value: "b" }, () => Typography("Bold")));
  TransferList({ options: [{ id: 1, label: "One" }], value: [], onValueChange: () => {}, labels: { available: "All", chosen: "Mine" } });
};

const Shown = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const messages = remember(() => new SnackbarHostState());
  const icon = () => SvgIcon("M1 1z");
  const words = () => Typography("Words");
  Chip({ label: "Ana", avatar: () => Avatar({ contentDescription: "" }), onDelete: () => {}, deleteLabel: "Remove Ana" });
  AvatarGroup({ contentDescription: "Members", items: ["Ana", "Budi", "Citra"], max: 2 }, (name) => Avatar({ contentDescription: name }));
  Badge({ badgeContent: 4, color: "primary" }, icon);
  Divider({}, words);
  List({ subheader: () => ListSubheader("Mail") }, () => {
    ListItem({ disablePadding: true }, () => ListItemButton({ selected: true }, () => { ListItemIcon(icon); ListItemText("Inbox", { secondary: "3 new" }); }));
    ListItem(() => { ListItemAvatar(() => Avatar({ contentDescription: "Ana" })); ListItemText("Ana"); });
  });
  TableContainer(() => Table({ caption: "Numbers", rows: [2, 1], rowKey: (n) => n, columns: [{ header: "Number", cell: (n) => n, sortBy: (n) => n }] }));
  Table(() => {
    TableHead(() => TableRow(() => TableCell(() => TableSortLabel({ active: true }, words))));
    TableBody(() => TableRow(() => TableCell("1")));
    TableFooter(() => TableRow(() => TableCell("1")));
  });
  Tooltip({ title: "Delete", arrow: true }, () => IconButton({ contentDescription: "Delete" }, icon));
  Alert({ severity: "info", onClose: () => {}, closeText: "Close" }, () => { AlertTitle("Saved"); words(); });
  CircularProgress({ contentDescription: "Loading" });
  LinearProgress({ contentDescription: "Loading", value: 40 });
  Skeleton({ animation: "wave" });
  AccordionGroup({}, () => Accordion({ summary: () => AccordionSummary({ expandIcon: icon }, words) }, () => { AccordionDetails(words); AccordionActions(() => Button({}, words)); }));
  Card(() => {
    CardHeader({ title: "Card", subheader: "Below" });
    CardActionArea({ href: "/" }, () => { CardMedia({ image: "/a.jpg", contentDescription: "A" }); CardContent(words); });
    CardActions(() => Button({}, words));
  });
  ImageList(() => ImageListItem(() => { Image({ src: "/a.jpg", contentDescription: "A" }); ImageListItemBar({ title: "A" }); }));
  Masonry({ items: [1, 2] }, words);
  Timeline(() => TimelineItem(() => { TimelineOppositeContent("09:30"); TimelineSeparator(() => { TimelineDot(); TimelineConnector(); }); TimelineContent("Sent"); }));
  Dialog({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; } }, () => { DialogTitle("Sure?"); DialogContent(() => DialogContentText("Yes")); DialogActions(() => Button({}, words)); });
  Backdrop({ open: isOpen.value }, () => SnackbarContent({ message: "Saving" }));
  Snackbar(messages);
};

/** One of everything. */
const Home = () => {
  const isOpen = remember(() => mutableStateOf(false));
  CssBaseline();
  Container(() => {
    Typography("Orders", { variant: "h4", as: "h1" });
    Grid({ container: true, spacing: 2 }, () => Grid({ size: { xs: 12, md: 6 } }, () => Paper(() => Link({ href: "/" }, () => Typography("Home")))));
    Stack({ direction: "row" }, () => {
      Button({ onClick: () => { isOpen.value = !isOpen.value; } }, () => Typography("Open"));
      IconButton({ contentDescription: "Delete" }, () => SvgIcon("M1 1z"));
      Fab({ contentDescription: "Write" }, () => SvgIcon("M1 1z"));
      ButtonGroup(() => Button({ loading: true }, () => Typography("Save")));
    });
    Inputs();
    Shown();
    Places();
    MaterialTheme({ mode: "dark" }, () => {
      for (const transition of [Collapse, Fade, Grow, Slide, Zoom]) transition(isOpen.value, () => Typography("Inside"));
    });
  });
};
export default Home;
