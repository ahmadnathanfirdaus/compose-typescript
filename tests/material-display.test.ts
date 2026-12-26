import { afterEach, describe, expect, it, vi } from "vitest";
import { Element, flushSync, key, Modifier, mutableStateListOf, mutableStateOf, SnackbarHostState } from "../src/framework.ts";
import {
  Accordion, AccordionActions, AccordionDetails, AccordionGroup, AccordionSummary, Alert, AlertTitle, Avatar, AvatarGroup, Backdrop, Badge, Card, CardActionArea, CardActions, CardContent, CardHeader, CardMedia, Checkbox, Chip,
  CircularProgress, Collapse, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Divider, ImageList, ImageListItem, ImageListItemBar, LinearProgress, List, ListItem, ListItemAvatar, ListItemButton,
  ListItemIcon, ListItemText, ListSubheader, Masonry, materialTheme, Skeleton, Snackbar, SnackbarContent, SvgIcon, Table, TableBody, TableCell, TableContainer, TableFooter, TableHead, TableRow, TableSortLabel, Timeline,
  TimelineConnector, TimelineContent, TimelineDot, TimelineItem, TimelineOppositeContent, TimelineSeparator, Tooltip, Typography, type ChipProps,
} from "../src/material/index.ts";
import { checkLook, disposeAll, render, rulesOf, show, stylesOf } from "./material-looks.ts";

afterEach(() => {
  disposeAll();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const none = () => {};
const words = () => Typography("Save");
const icon = () => SvgIcon("M4 12h16");
const BOX = ["container", "content", "border"];
const PLAIN = ["container", "content"];
const says = { contentDescription: "Ana" };

for (const variant of ["filled", "outlined"] as const) {
  checkLook(`Chip, ${variant}`, { name: "chip", draw: (p) => Chip({ label: "Ana", variant, icon, avatar: () => Avatar(says), onClick: none, onDelete: none, deleteLabel: "Remove", ...p }), colors: BOX, parts: ["avatar", "icon", "label", "deleteIcon"] });
  checkLook(`Chip that can be pressed, ${variant}`, { name: "chip", draw: (p) => Chip({ label: "Ana", variant, color: "primary", onClick: none, ...p }), colors: BOX, parts: ["label"] });
}
checkLook("Chip that only says something", { name: "chip", draw: (p) => Chip({ label: "Ana", ...p }), colors: BOX });
checkLook("Avatar", { name: "avatar", draw: (p) => Avatar({ ...says, ...p }), colors: BOX, parts: ["fallback"] });
checkLook("Avatar with a picture", { name: "avatar", draw: (p) => Avatar({ ...says, src: "/a.jpg", ...p }), colors: BOX, parts: ["img"] });
checkLook("AvatarGroup", { name: "avatarGroup", draw: (p) => AvatarGroup({ contentDescription: "Members", items: [1, 2, 3], max: 2, ...p }, () => Avatar(says)), colors: BOX, parts: ["surplus"] });
checkLook("Badge", { name: "badge", draw: (p) => Badge({ badgeContent: 4, color: "primary", ...p }, icon), colors: BOX, parts: ["badge"] });
checkLook("Divider", { name: "divider", draw: (p) => Divider(p), colors: ["border"], without: ["shape", "textStyle", "contentPadding"] });
checkLook("Divider with words", { name: "divider", draw: (p) => Divider(p, words), colors: ["border", "content"], parts: ["wrapper"] });
checkLook("List", { name: "list", draw: (p) => List(p, none), colors: BOX });
checkLook("ListItem", { name: "listItem", draw: (p) => ListItem({ secondaryAction: icon, ...p }, words), colors: BOX, parts: ["secondaryAction"] });
checkLook("ListItemButton", { name: "listItemButton", draw: (p) => ListItemButton({ expanded: false, expandIcon: icon, ...p }, words), colors: BOX, parts: ["expandIcon"] });
checkLook("ListItemButton that is chosen", { name: "listItemButton", draw: (p) => ListItemButton({ selected: true, ...p }, words), colors: ["selected", "content", "border"] });
checkLook("ListItemIcon", { name: "listItemIcon", draw: (p) => ListItemIcon(p, icon), colors: PLAIN });
checkLook("ListItemAvatar", { name: "listItemAvatar", draw: (p) => ListItemAvatar(p, icon), colors: PLAIN });
checkLook("ListItemText", { name: "listItemText", draw: (p) => ListItemText("Ana", { secondary: "Online", ...p }), colors: ["content", "secondary"], parts: ["primary", "secondary"] });
checkLook("ListSubheader", { name: "listSubheader", draw: (p) => ListSubheader("Settings", p), colors: PLAIN });
const rows = [{ id: 1, name: "Budi" }, { id: 2, name: "Ana" }];
const columns = [{ header: "Name", cell: (row: { name: string }) => row.name, sortBy: (row: { name: string }) => row.name }, { header: "Id", align: "end" as const, cell: (row: { id: number }) => row.id }];
checkLook("Table made of parts", { name: "table", draw: (p) => Table({ caption: "People", ...p }, () => TableBody(() => TableRow(() => TableCell("Ana")))), colors: BOX, parts: ["caption"] });
checkLook("Table made of columns", { name: "table", draw: (p) => Table({ caption: "People", rows, rowKey: (row) => row.id, columns, ...p }), colors: BOX, parts: ["caption"] });
checkLook("TableContainer", { name: "tableContainer", draw: (p) => TableContainer({ elevation: 1, ...p }, none), colors: BOX });
checkLook("TableSortLabel", { name: "tableSortLabel", draw: (p) => TableSortLabel(p, words), colors: ["content"], parts: ["icon"] });
for (const variant of ["standard", "outlined", "filled"] as const) {
  checkLook(`Alert, ${variant}`, { name: "alert", draw: (p) => Alert({ variant, onClose: none, closeText: "Close", ...p }, words), colors: [...BOX, "icon"], parts: ["icon", "message", "action", "closeButton"] });
}
checkLook("Backdrop", { name: "backdrop", draw: (p) => Backdrop({ open: true, ...p }), colors: PLAIN });
const NO_BOX = ["shape", "textStyle", "contentPadding"] as const;
checkLook("CircularProgress", { name: "circularProgress", draw: (p) => CircularProgress({ ...says, enableTrackSlot: true, ...p }), colors: ["indicator", "track"], parts: ["svg", "track", "circle"], without: [...NO_BOX] });
checkLook("CircularProgress with a value", { name: "circularProgress", draw: (p) => CircularProgress({ ...says, value: 40, enableTrackSlot: true, ...p }), colors: ["indicator", "track"], parts: ["svg", "track", "circle"], without: [...NO_BOX] });
checkLook("LinearProgress", { name: "linearProgress", draw: (p) => LinearProgress({ ...says, ...p }), colors: ["indicator", "track"], parts: ["bar1", "bar2"], without: ["textStyle"] });
checkLook("LinearProgress with a buffer", { name: "linearProgress", draw: (p) => LinearProgress({ ...says, value: 1, valueBuffer: 2, ...p }), colors: ["indicator", "track"], parts: ["bar1", "bar2", "dashed"], without: ["textStyle"] });
checkLook("Skeleton", { name: "skeleton", draw: (p) => Skeleton(p), colors: ["container"] });
checkLook("SnackbarContent", { name: "snackbarContent", draw: (p) => SnackbarContent({ message: "Saved", action: icon, ...p }), colors: BOX, parts: ["message", "action"] });
checkLook("Accordion", { name: "accordion", draw: (p) => Accordion({ summary: "Shipping", ...p }, words), colors: BOX });
checkLook("AccordionSummary", { name: "accordionSummary", draw: (p) => AccordionSummary({ expandIcon: icon, ...p }, words), colors: [...BOX, "icon"], parts: ["content", "expandIconWrapper"] });
checkLook("AccordionDetails", { name: "accordionDetails", draw: (p) => AccordionDetails(p, words), colors: BOX });
checkLook("AccordionActions", { name: "accordionActions", draw: (p) => AccordionActions(p, words), colors: BOX });
checkLook("Card", { name: "card", draw: (p) => Card(p, words), colors: BOX });
checkLook("CardHeader", { name: "cardHeader", draw: (p) => CardHeader({ title: "Paella", subheader: "Today", avatar: icon, action: icon, ...p }), colors: [...BOX, "subheader"], parts: ["avatar", "content", "title", "subheader", "action"] });
checkLook("CardMedia", { name: "cardMedia", draw: (p) => CardMedia({ image: "/a.jpg", ...says, ...p }), colors: [], without: ["textStyle"] });
checkLook("CardContent", { name: "cardContent", draw: (p) => CardContent(p, words), colors: BOX });
checkLook("CardActions", { name: "cardActions", draw: (p) => CardActions(p, words), colors: BOX });
checkLook("CardActionArea", { name: "cardActionArea", draw: (p) => CardActionArea(p, words), colors: PLAIN, parts: ["focusHighlight"] });
checkLook("ImageList", { name: "imageList", draw: (p) => ImageList(p, none), colors: BOX });
checkLook("ImageListItem", { name: "imageListItem", draw: (p) => ImageListItem(p, none), colors: BOX });
checkLook("ImageListItemBar", { name: "imageListItemBar", draw: (p) => ImageListItemBar({ title: "Breakfast", subtitle: "Ana", actionIcon: icon, ...p }), colors: PLAIN, parts: ["titleWrap", "title", "subtitle", "actionIcon"] });
checkLook("Timeline", { name: "timeline", draw: (p) => Timeline(p, none), colors: BOX });
checkLook("TimelineItem", { name: "timelineItem", draw: (p) => TimelineItem(p, none), colors: BOX });
for (const variant of ["filled", "outlined"] as const) checkLook(`TimelineDot, ${variant}`, { name: "timelineDot", draw: (p) => TimelineDot({ variant, ...p }), colors: BOX });
checkLook("TimelineConnector", { name: "timelineConnector", draw: (p) => TimelineConnector(p), colors: ["container"], without: ["textStyle", "contentPadding"] });
checkLook("TimelineContent", { name: "timelineContent", draw: (p) => TimelineContent("Sent", p), colors: ["content"] });
checkLook("TimelineOppositeContent", { name: "timelineOppositeContent", draw: (p) => TimelineOppositeContent("09:30", p), colors: ["content"] });
checkLook("AlertTitle", { name: "alertTitle", draw: (p) => AlertTitle("Saved", p), colors: ["content"] });
checkLook("DialogTitle", { name: "dialogTitle", draw: (p) => DialogTitle("Saved", p), colors: PLAIN });
checkLook("DialogContent", { name: "dialogContent", draw: (p) => DialogContent({ dividers: true, ...p }, words), colors: BOX });
checkLook("DialogContentText", { name: "dialogContentText", draw: (p) => DialogContentText("Saved", p), colors: ["content"] });
checkLook("DialogActions", { name: "dialogActions", draw: (p) => DialogActions(p, words), colors: BOX });

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (el: HTMLElement, name: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

describe("Chip", () => {
  it("is a button when it can be pressed, a link with an address, and plain text otherwise", () => {
    const tag = (p: Partial<ChipProps>) => /^<(\w+)/.exec(render(() => Chip({ label: "Ana", ...p })).html)![1];
    expect([tag({}), tag({ onClick: none }), tag({ href: "/x" }), tag({ onDelete: none, deleteLabel: "Remove" })]).toEqual(["span", "button", "a", "span"]);
  });
  it("keeps its two buttons next to each other, each with a name", () => {
    const { html } = render(() => Chip({ label: "Ana", onClick: none, onDelete: none, deleteLabel: (label) => `Remove ${label}` }));
    expect(html).toMatch(/^<span[^>]*><button[^>]*><span[^>]*>Ana<\/span><\/button><button[^>]*aria-label="Remove Ana"/);
    expect(() => render(() => Chip({ label: "Ana", onDelete: none }))).toThrow("deleteLabel");
  });
  it("takes the name of the delete button from the theme", () => {
    const theme = materialTheme({ components: { chip: { deleteLabel: (label) => `Hapus ${label}` } } });
    expect(render(() => Chip({ label: "Ana", onDelete: none }), theme).html).toContain('aria-label="Hapus Ana"');
  });
  it("is taken away with its button, Delete, and Backspace, and the focus goes to the next one", () => {
    const people = mutableStateListOf("Ana", "Budi", "Citra", "Dewi");
    show(() => Element("div", {}, () => { for (const name of people) key(name, () => Chip({ label: name, onDelete: () => people.remove(name), deleteLabel: `Remove ${name}` })); }));
    const focused = () => document.activeElement?.getAttribute("aria-label");
    $("[aria-label='Remove Budi']").focus();
    $("[aria-label='Remove Budi']").click();
    expect([[...people], focused()]).toEqual([["Ana", "Citra", "Dewi"], "Remove Citra"]);
    press($("[aria-label='Remove Citra']"), "Delete");
    press($("[aria-label='Remove Dewi']"), "Backspace");
    expect([[...people], focused()]).toEqual([["Ana"], "Remove Ana"]);
  });
  it("does nothing while it is off", () => {
    const [onClick, onDelete] = [vi.fn(), vi.fn()];
    const box = show(() => Chip({ label: "Ana", enabled: false, onClick, onDelete, deleteLabel: "Remove" }));
    for (const button of box.querySelectorAll("button")) { button.click(); press(button, "Delete"); }
    expect(onClick.mock.calls.length + onDelete.mock.calls.length).toBe(0);
    expect(box.querySelectorAll("button:disabled")).toHaveLength(2);
  });
});

describe("Avatar and AvatarGroup", () => {
  it("has a name, and is skipped where the name stands next to it", () => {
    expect(render(() => Avatar(says)).html).toMatch(/^<span[^>]*role="img"[^>]*aria-label="Ana"/);
    expect(render(() => Avatar({ contentDescription: "" })).html).toMatch(/^<span[^>]*aria-hidden="true"/);
  });
  it("shows a person, or the first letter below a picture that is on its way", () => {
    expect(render(() => Avatar(says)).html).toContain("<svg");
    expect(render(() => Avatar({ ...says, src: "/a.jpg" })).html).toMatch(/<span>A<\/span><img/);
    expect(render(() => Avatar({ ...says, src: "/a.jpg" }, () => Typography("AP"))).html).toMatch(/<span>AP<\/span><img/);
  });
  it("counts the places as Material UI does", () => {
    const group = (count: number, more: { total?: number; max?: number } = {}) => {
      const { html } = render(() => AvatarGroup({ contentDescription: "Members", items: Array.from({ length: count }, (_, i) => i), ...more }, () => Avatar({ contentDescription: "x" })));
      return [html.match(/aria-label="x"/g)?.length, /aria-label="(\+\d+)"/.exec(html)?.[1]];
    };
    expect([group(5), group(6), group(4, { max: 3 }), group(3, { total: 24 })]).toEqual([[5, undefined], [4, "+2"], [2, "+2"], [3, "+21"]]);
  });
  it("is a list with a name, and says what the last place means", () => {
    const { html } = render(() => AvatarGroup({ contentDescription: "Members", items: [1, 2, 3], max: 2, surplusLabel: (rest) => `${rest} more` }, () => Avatar(says)));
    expect(html).toMatch(/^<ul[^>]*role="list"[^>]*aria-label="Members"/);
    expect(html).toContain('aria-label="2 more"');
  });
});

describe("Badge", () => {
  const badge = (p: Parameters<typeof Badge>[0]) => { const box = show(() => Badge({ ...p, parts: { badge: Modifier.attr("data-badge", "") } }, icon)); return box.querySelector<HTMLElement>("[data-badge]")!; };
  it("cuts off large numbers, and goes for nothing and 0", () => {
    expect([badge({ badgeContent: 100 }).textContent, badge({ badgeContent: 1000, max: 999 }).textContent, badge({ badgeContent: 0, showZero: true }).textContent, badge({ variant: "dot", badgeContent: 3 }).textContent]).toEqual(["99+", "999+", "0", ""]);
    expect([badge({ badgeContent: 0 }), badge({}), badge({ badgeContent: 3, invisible: true }), badge({ variant: "dot" })].map((el) => el.getAttribute("aria-hidden"))).toEqual(["true", "true", "true", "true"]);
  });
  it("is read as a number, or as what it means", () => {
    expect(badge({ badgeContent: 4 }).hasAttribute("aria-hidden")).toBe(false);
    const named = badge({ badgeContent: 4, contentDescription: "4 unread messages" });
    expect([named.getAttribute("role"), named.getAttribute("aria-label")]).toEqual(["img", "4 unread messages"]);
  });
  it("shows its last number while it shrinks", () => {
    const count = mutableStateOf(3);
    const box = show(() => Badge({ badgeContent: count.value, parts: { badge: Modifier.attr("data-badge", "") } }, icon));
    count.value = 0;
    flushSync();
    const el = box.querySelector("[data-badge]")!;
    expect([el.textContent, el.getAttribute("aria-hidden")]).toEqual(["3", "true"]);
  });
});

describe("Divider", () => {
  it("is a line, and an item that is skipped in a list", () => {
    expect(render(() => Divider()).html).toMatch(/^<hr/);
    expect(render(() => Divider({ orientation: "vertical" })).html).toMatch(/^<hr[^>]*aria-orientation="vertical"/);
    expect(render(() => List(() => Divider())).html).toMatch(/<li[^>]*aria-hidden="true"/);
    expect(render(() => List({ as: "nav" }, () => Divider())).html).toContain("<hr");
  });
  it("lets its words be read", () => expect(render(() => Divider({}, () => Typography("or"))).html).not.toMatch(/separator|aria-hidden/));
});

describe("List", () => {
  it("has items in a list, and others elsewhere", () => {
    expect(render(() => List({ contentDescription: "Mail" }, () => ListItem(words))).html).toMatch(/^<ul[^>]*role="list"[^>]*aria-label="Mail"[^>]*><li/);
    expect(render(() => List({ as: "nav" }, () => { ListSubheader("Mail"); ListItem(words); })).html).toMatch(/^<nav[^>]*><div[^>]*>Mail<\/div><div/);
  });
  it("has only items in a <ul>, also when its name is a heading", () => {
    const heading = () => ListSubheader("Mail", { as: "h3" });
    const inItem = /^<ul[^>]*><li class="[^"]*"><h3[^>]*>Mail<\/h3><\/li><li/;
    expect(render(() => List({ subheader: heading }, () => ListItem(words))).html).toMatch(inItem);
    expect(render(() => List({ subheader: () => Typography("Mail", { as: "h3" }) }, () => ListItem(words))).html).toMatch(inItem);
    expect(render(() => List(() => { heading(); ListItem(words); })).html).toMatch(inItem);
    expect(render(() => List({ subheader: () => ListSubheader("Mail") }, () => ListItem(words))).html).toMatch(/^<ul[^>]*><li[^>]*><div[^>]*>Mail<\/div><\/li><li/);
    expect(render(() => List(() => ListSubheader("Mail"))).html).toMatch(/^<ul[^>]*><li[^>]*>Mail<\/li><\/ul>/);
    // The item around it takes no part in the look, or the name would not stay in view.
    expect(stylesOf(() => List({ subheader: heading }, none), "li")).toEqual({ display: "contents" });
    expect(render(() => List({ as: "nav", subheader: heading }, none)).html).toMatch(/^<nav[^>]*><h3/);
  });
  it("says to everything inside that it is dense", () => {
    const rules = (dense: boolean) => rulesOf(() => List({ dense }, () => ListItem(() => ListItemText("Ana")))).join("");
    expect(rules(false)).toContain("--material-text-body1-size");
    expect(rules(true)).not.toContain("--material-text-body1-size");
  });
  it("a row that can be pressed is a button or a link, and says which one is chosen and what is open", () => {
    const { html } = render(() => { ListItemButton({ selected: true, expanded: false }, words); ListItemButton({ href: "/x" }, words); ListItemButton({ enabled: false }, words); });
    expect(html).toMatch(/<button[^>]*aria-current="true"[^>]*aria-expanded="false"/);
    expect(html).toMatch(/<a [^>]*href="\/x"/);
    expect(html).toMatch(/<button[^>]* disabled/);
  });
  it("leaves room for a button at the end of its row", () => {
    const end = (p: object) => stylesOf(() => ListItem({ disablePadding: true, ...p }, () => ListItemButton({}, words)), "button")["padding-inline-end"];
    expect([end({}), end({ secondaryAction: icon })]).toEqual([undefined, "48px"]);
  });
  it("holds a list that opens below a row, as an item of its own", () => {
    const { html } = render(() => List(() => {
      ListItem({ disablePadding: true }, () => ListItemButton({ expanded: true }, words));
      Collapse(true, () => List({ disablePadding: true }, () => ListItem(() => ListItemText("Starred"))));
    }));
    expect(html).toMatch(/^<ul[^>]*><li[^>]*><button.*<\/button><\/li><li[^>]*><ul[^>]*><li/);
  });
});

describe("Table", () => {
  const parts = () => Table({ caption: "People" }, () => {
    TableHead(() => TableRow(() => { TableCell({ sortDirection: "desc" }, () => TableSortLabel({ active: true, direction: "desc" }, () => Typography("Name"))); TableCell("Id", { align: "end" }); }));
    TableBody(() => TableRow({ selected: true }, () => { TableCell("Ana", { as: "th", scope: "row" }); TableCell(3, { colSpan: 2 }); }));
    TableFooter(() => TableRow(() => TableCell("Total")));
  });
  it("made of parts says what names a column or a row, and how it is sorted", () => {
    const { html } = render(parts);
    expect(html).toMatch(/<caption[^>]*>People<\/caption><thead><tr[^>]*><th[^>]*scope="col"[^>]*aria-sort="descending"[^>]*><button/);
    expect(html).toMatch(/<tbody><tr[^>]*aria-current="true"[^>]*><th[^>]*scope="row"[^>]*>Ana<\/th><td[^>]*colspan="2"[^>]*>3<\/td>/);
    expect(html).toMatch(/<tfoot><tr[^>]*><td/);
  });
  it("made of columns has the same look for a cell", () => {
    const cell = (draw: () => void, tag: string) => stylesOf(draw, tag);
    const own = () => Table({ caption: "People", rows: [{ id: 1 }], rowKey: (row) => row.id, columns: [{ header: "Id", align: "end", cell: (row) => row.id }, { header: "x", align: "end", cell: () => "x" }] });
    const made = () => Table(() => { TableHead(() => TableRow(() => TableCell("Id", { align: "end" }))); TableBody(() => TableRow(() => TableCell("x", { align: "end" }))); });
    expect(cell(own, "th")).toEqual(cell(made, "th"));
    expect(cell(own, "td")).toEqual(cell(made, "td"));
  });
  it("sorts by its columns, and names each row", () => {
    const box = show(() => Table({ caption: "People", rows, rowKey: (row) => row.id, columns }));
    const names = () => [...box.querySelectorAll("tbody th")].map((th) => th.textContent);
    expect([names(), box.querySelector("thead th")!.getAttribute("aria-sort")]).toEqual([["Budi", "Ana"], "none"]);
    box.querySelector<HTMLElement>("thead button")!.click();
    flushSync();
    expect([names(), box.querySelector("thead th")!.getAttribute("aria-sort")]).toEqual([["Ana", "Budi"], "ascending"]);
    expect(box.querySelectorAll("thead button")).toHaveLength(1);
  });
  it("has rows that can be chosen, with a tint below the pointer", () => {
    const onRowClick = vi.fn();
    const draw = () => Table({ caption: "People", rows, rowKey: (row) => row.id, columns, onRowClick, isSelected: (row) => row.id === 2 });
    const [first] = show(draw).querySelectorAll<HTMLElement>("tbody tr");
    press(first, "Enter");
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
    expect(rulesOf(draw).join("")).toContain("hover{background-color:var(--material-colors-actionHover)}");
  });
  it("shows words when there are no rows", () => expect(render(() => Table({ caption: "People", rows: rows.slice(2), rowKey: (row) => row.id, columns, empty: "Nobody yet" })).html).toMatch(/<td[^>]*colspan="2"[^>]*><span>Nobody yet<\/span>/));
  it("has a narrow column for checkboxes, which are as wide as their box in a low row", () => {
    const draw = (size: "small" | "medium") => () => Table({ size }, () => TableBody(() => TableRow(() => TableCell({ padding: "checkbox" }, () => Checkbox({ checked: true, onCheckedChange: none, contentDescription: "Ana" })))));
    expect([stylesOf(draw("medium"), "td").width, stylesOf(draw("small"), "td").width]).toEqual(["48px", "24px"]);
    expect([stylesOf(draw("medium"), "span")["padding-top"], stylesOf(draw("small"), "span")["padding-top"]]).toEqual([undefined, "0px"]);
  });
  it("listens to what a theme says about rows, cells, and sorting, made in either way", () => {
    const components = { tableRow: { hover: true, colors: { container: "rgb(1 2 3)", content: "rgb(4 5 6)" } }, tableCell: { align: "center", colors: { border: "rgb(7 8 9)" } }, tableSortLabel: { colors: { content: "rgb(3 2 1)" } } } as const;
    const theme = materialTheme({ components });
    const made = () => Table(() => TableBody(() => TableRow(() => TableCell("Ana"))));
    const fromColumns = () => Table({ caption: "People", rows, rowKey: (row) => row.id, columns, rowHeader: null });
    for (const draw of [made, fromColumns]) {
      expect(stylesOf(draw, "tr", theme)).toMatchObject({ "background-color": "rgb(1 2 3)" });
      expect(stylesOf(draw, "td", theme)).toMatchObject({ color: "rgb(4 5 6)", "border-bottom": "1px solid rgb(7 8 9)" });
      expect(rulesOf(draw, theme).join("")).toContain("hover{background-color:var(--material-colors-actionHover)}");
    }
    expect(stylesOf(made, "td", theme)["text-align"]).toBe("center");
    expect(rulesOf(fromColumns, theme).join("")).toContain("rgb(3 2 1)");
  });
  it("a row with another background has text that can be read on it, unless it is chosen", () => {
    const color = (p: object) => stylesOf(() => Table(() => TableBody(() => TableRow(p, () => TableCell("Ana")))), "td").color;
    expect(color({ colors: { container: "#000000" } })).not.toBe(color({}));
    expect(color({ colors: { container: "#000000" }, selected: true })).toBe(color({}));
    expect(color({ colors: { content: "rgb(4 5 6)" } })).toBe("rgb(4 5 6)");
  });
  it("keeps its head in view", () => {
    expect(stylesOf(() => Table({ stickyHeader: true }, () => TableHead(() => TableRow(() => TableCell("Id")))), "th")).toMatchObject({ position: "sticky", top: "0px", "background-color": "var(--material-colors-backgroundDefault)" });
  });
  it("can be reached with the keyboard when its container has a name", () => {
    expect(render(() => TableContainer({ contentDescription: "People" }, parts)).html).toMatch(/^<div[^>]*role="region"[^>]*aria-label="People"[^>]*tabindex="0"/);
    expect(render(() => TableContainer(parts)).html).not.toMatch(/^<div[^>]*tabindex/);
  });
});

describe("Alert", () => {
  it("interrupts, waits, or says nothing", () => {
    const role = (p: object) => /^<div[^>]*role="(\w+)"/.exec(render(() => Alert(p, words)).html)?.[1];
    expect([role({}), role({ role: "status" }), role({ role: "none" })]).toEqual(["alert", "status", undefined]);
  });
  it("has a button with a name, and its own icon or none", () => {
    const onClose = vi.fn();
    const box = show(() => Alert({ onClose, closeText: "Close", icon: false }, () => { AlertTitle("Saved"); Typography("All of it"); }));
    box.querySelector<HTMLElement>("[aria-label=Close]")!.click();
    expect(onClose).toHaveBeenCalledOnce();
    expect(box.querySelectorAll("svg")).toHaveLength(1);
    expect(() => render(() => Alert({ onClose }, words))).toThrow("closeText");
  });
  it("an action takes the place of the close button", () => expect(render(() => Alert({ onClose: none, action: words }, words)).html).not.toContain("<button"));
});

describe("progress", () => {
  it("has a name, and a value when it is known", () => {
    const { html } = render(() => { CircularProgress(says); CircularProgress({ ...says, value: 3, max: 8, valueText: "3 of 8 files" }); LinearProgress({ ...says, value: 40 }); LinearProgress(says); });
    const [spinning, circle, line, running] = html.match(/<span[^>]*role="progressbar"[^>]*>/g)!;
    expect(spinning).not.toContain("aria-valuenow");
    expect(running).not.toContain("aria-valuenow");
    expect(circle).toMatch(/aria-valuetext="3 of 8 files".*aria-valuenow="3".*aria-valuemin="0".*aria-valuemax="8"/);
    expect(line).toContain('aria-valuenow="40"');
  });
  it("is drawn as far as it is, and not further", () => {
    const line = (value: number) => /translate:calc\((-?[\d.]+%)/.exec(render(() => LinearProgress({ ...says, value })).html)![1];
    expect([line(0), line(40), line(100), line(140)]).toEqual(["-100.000%", "-60.000%", "0.000%", "0.000%"]);
    expect(render(() => CircularProgress({ ...says, value: 100 })).html).toContain("stroke-dashoffset:0.000px");
  });
  it("only moves for people who did not ask for less", () => {
    const rules = rulesOf(() => { CircularProgress(says); LinearProgress(says); Skeleton(); Skeleton({ animation: "wave" }); });
    const moving = rules.filter((rule) => /animation:(?!none)/.test(rule));
    expect(moving.length).toBeGreaterThan(2);
    expect(moving.filter((rule) => !rule.includes("prefers-reduced-motion:no-preference"))).toEqual([]);
  });
});

describe("Skeleton", () => {
  it("is not there for screen readers and the keyboard", () => {
    expect(render(() => Skeleton()).html).toMatch(/^<span[^>]*aria-hidden="true"[^>]*><\/span>$/);
    expect(render(() => Skeleton({}, words)).html).toMatch(/^<div[^>]*aria-hidden="true"[^>]* inert/);
  });
});

describe("Accordion", () => {
  const two = (p: object = {}) => () => { for (const name of ["Shipping", "Returns"]) key(name, () => Accordion({ summary: name, ...p }, () => AccordionDetails(words))); };
  it("opens without any script, and says so to its app", () => {
    const { html } = render(() => Accordion({ summary: "Shipping", initiallyExpanded: true }, words));
    expect(html).toMatch(/^<details[^>]* open[^>]*><summary/);
    const onExpandedChange = vi.fn();
    const box = show(() => Accordion({ summary: "Shipping", onExpandedChange }, words));
    const details = box.querySelector("details")!;
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });
  it("stays closed while it is off", () => expect(render(() => Accordion({ summary: "Shipping", enabled: false }, words)).html).toMatch(/<summary[^>]*aria-disabled="true"/));
  it("in a group one is open at a time, and the arrow keys go through them", () => {
    const { html } = render(() => AccordionGroup({}, two()));
    const names = [...html.matchAll(/<details[^>]* name="([^"]+)"/g)].map(([, name]) => name);
    expect(names).toHaveLength(2);
    expect(new Set(names).size).toBe(1);
    expect(render(() => AccordionGroup({ allowMultiple: true }, two())).html).not.toMatch(/<details[^>]* name=/);
    const [first, second] = show(() => AccordionGroup({}, two())).querySelectorAll("summary");
    first.focus();
    press(first, "ArrowDown");
    expect(document.activeElement).toBe(second);
  });
  it("is one sheet with its neighbors, with variables that a modifier wins from", () => {
    expect(stylesOf(two(), "details")).toMatchObject({ "border-radius": expect.stringContaining("var(--m-acc-top,var(--material-corners-borderRadius))"), "expanded margin-top": "var(--m-acc-above,16px)" });
    expect(stylesOf(two({ disableGutters: true }), "details")).not.toHaveProperty("expanded margin-top");
    expect(stylesOf(two({ square: true }), "details")).not.toHaveProperty("border-radius");
  });
});

describe("Card", () => {
  it("has a picture with words for it, and can be pressed as a whole", () => {
    const { html } = render(() => Card({ as: "article" }, () => CardActionArea({ href: "/x" }, () => CardMedia({ image: "/a.jpg", contentDescription: "A lizard", height: 140 }))));
    expect(html).toMatch(/^<article[^>]*><a [^>]*href="\/x"[^>]*><img[^>]*src="\/a.jpg"[^>]*alt="A lizard"/);
  });
  it("is higher when it is raised", () => expect([{}, { raised: true }].map((p) => stylesOf(() => Card(p, none), "div")["box-shadow"])).toEqual(["var(--material-shadows-1)", "var(--material-shadows-8)"]));
});

describe("ImageList and Masonry", () => {
  it("has columns per width of the screen, and pictures over several places", () => {
    expect(stylesOf(() => ImageList({ cols: { xs: 2, md: 4 } }, none), "ul")).toMatchObject({ "grid-template-columns": "repeat(2, 1fr)", "md grid-template-columns": "repeat(4, 1fr)" });
    expect(stylesOf(() => ImageList({ variant: "quilted", rowHeight: 121, gap: 4 }, () => ImageListItem({ cols: 2, rows: 2 }, none)), "li")).toMatchObject({ height: "246px", "grid-column-end": "span 2", "grid-row-end": "span 2" });
    expect(stylesOf(() => ImageList({ variant: "masonry", cols: 3 }, none), "ul")).toMatchObject({ "column-count": "3", "column-gap": "4px" });
  });
  it("Masonry is a list with a name", () => {
    const { html, css } = render(() => Masonry({ items: [1, 2], columns: { xs: 1, md: 3 }, spacing: 2, contentDescription: "Photos" }, words));
    expect(html).toMatch(/<ul[^>]*role="list"[^>]*aria-label="Photos"[^>]*><li.*<li/);
    expect(css).toContain("column-count:3");
  });
});

describe("Timeline", () => {
  it("is a list in order, whose items can turn around", () => {
    const { html, css } = render(() => Timeline({ position: "alternate", contentDescription: "Delivery" }, () => TimelineItem(() => {
      TimelineOppositeContent("09:30");
      TimelineSeparator(() => { TimelineDot({ color: "primary" }); TimelineConnector(); });
      TimelineContent("Sent");
    })));
    expect(html).toMatch(/^<ol[^>]*role="list"[^>]*aria-label="Delivery"[^>]*><li[^>]*data-m-timeline="alternate"[^>]*><div[^>]*data-m-opposite=""[^>]*>09:30<\/div>/);
    expect(css).toContain("[data-m-timeline=alternate]:nth-of-type(even)");
  });
});

describe("Dialog", () => {
  const draw = (p: object = {}, isOpen = mutableStateOf(true)) => () => Dialog({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, ...p }, () => {
    DialogTitle("Delete this file?");
    DialogContent(() => DialogContentText("It cannot be brought back."));
    DialogActions(() => Element("button", { text: "Cancel" }));
  });
  it("costs nothing on the page until it opens", () => expect(render(draw({}, mutableStateOf(false))).html).toMatch(/^<dialog[^>]*><\/dialog>$/));
  it("is named by its title, or by words of its own, and a question also by its text", () => {
    show(draw({ role: "alertdialog" }));
    const dialog = $("dialog");
    const textOf = (name: string) => document.getElementById(dialog.getAttribute(name) ?? "")?.textContent;
    expect([dialog.getAttribute("role"), textOf("aria-labelledby"), textOf("aria-describedby")]).toEqual(["alertdialog", "Delete this file?", "It cannot be brought back."]);
    disposeAll();
    show(draw({ contentDescription: "Delete" }));
    expect([$("dialog").getAttribute("aria-label"), $("dialog").hasAttribute("aria-labelledby"), $("dialog").hasAttribute("aria-describedby")]).toEqual(["Delete", false, false]);
  });
  it("listens to the theme and to its modifier, also where it covers the screen", () => {
    const css = (p: object, theme?: Parameters<typeof materialTheme>[0]) => rulesOf(draw(p), materialTheme(theme)).join("");
    expect(css({}, { components: { dialog: { colors: { container: "rgb(1 2 3)" }, shape: 12 } } })).toMatch(/rgb\(1 2 3\)[\s\S]*border-radius:12px/);
    expect(css({ modifier: Modifier.background("rgb(4 5 6)"), parts: { backdrop: Modifier.background("rgb(7 8 9)") } })).toMatch(/rgb\(7 8 9\)[\s\S]*rgb\(4 5 6\)|rgb\(4 5 6\)[\s\S]*rgb\(7 8 9\)/);
    expect(css({ fullScreen: { xs: true, md: false } })).toMatch(/^(?=[\s\S]*k\.base\{[^{]*\{max-height:none\})[\s\S]*k\.md\{@media[^{]*\{[^{]*\{max-height:calc/);
  });
  it.each(["paper", "body"] as const)("closes with a press outside, scroll %s", (scroll) => {
    const isOpen = mutableStateOf(true);
    show(draw({ scroll }, isOpen));
    const outside = scroll === "body" ? $("[data-k-panel]") : $("dialog");
    const pressAt = (el: HTMLElement) => { el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); el.dispatchEvent(new MouseEvent("click", { bubbles: true })); };
    pressAt($("h2"));
    expect(isOpen.value).toBe(true);
    pressAt(outside);
    expect(isOpen.value).toBe(false);
  });
  it.each([{ dismissOnClickOutside: false }, { dismissible: false }])("stays open with %j", (p) => {
    const isOpen = mutableStateOf(true);
    show(draw({ scroll: "body", ...p }, isOpen));
    $("[data-k-panel]").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    $("[data-k-panel]").click();
    expect(isOpen.value).toBe(true);
  });
});

describe("Backdrop", () => {
  it("goes with a press or Escape, and is not there while it is closed", () => {
    const [open, onClick] = [mutableStateOf(true), vi.fn()];
    const box = show(() => Backdrop({ open: open.value, onClick }, words));
    box.querySelector<HTMLElement>("div")!.click();
    press(document.body, "Escape");
    expect(onClick).toHaveBeenCalledTimes(2);
    open.value = false;
    flushSync();
    press(document.body, "Escape");
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(render(() => Backdrop({ open: false }, words)).html).toBe("");
  });
});

describe("Tooltip", () => {
  const popup = () => document.querySelector<HTMLElement>("[role=tooltip]");
  const over = (el: Element) => el.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  it("shows soon, explains the element, and has the look that it was given", () => {
    vi.useFakeTimers();
    const box = show(() => Tooltip({ title: "Delete", arrow: true, placement: "top-start", modifier: Modifier.attr("data-own", "tip"), parts: { arrow: Modifier.attr("data-own", "arrow") } }, () => Element("button", { text: "x" })));
    expect(popup()).toBeNull();
    over(box.querySelector("button")!);
    vi.advanceTimersByTime(110);
    flushSync();
    expect(popup()!.textContent).toBe("Delete");
    expect(box.querySelector("button")!.getAttribute("aria-describedby")).toBe(popup()!.id);
    expect(popup()!.firstElementChild!.getAttribute("data-own")).toBe("tip");
    expect(popup()!.querySelector("[data-own=arrow]")!.getAttribute("aria-hidden")).toBe("true");
    press(document.body, "Escape");
    flushSync();
    expect(box.querySelector("button")!.hasAttribute("aria-describedby")).toBe(false);
  });
  it("is nothing without words", () => expect(render(() => Tooltip({ title: "" }, words)).html).toBe(render(words).html));
});

describe("Snackbar", () => {
  it("lets content of one's own be as wide as a phone too", () => {
    const state = new SnackbarHostState();
    state.show("Saved");
    const css = rulesOf(() => Snackbar(state, {}, (message) => Alert({}, () => Typography(message.text)))).join("");
    expect(css).toMatch(/k\.base\{[^{]*\{grid-template-columns:minmax\(0,1fr\)\}/);
    expect(css).toMatch(/k\.sm\{@media[^{]*\{[^{]*\{display:flex\}/);
    state.dismiss();
  });
  it("shows a message with buttons that can be read on it", () => {
    const [state, undo] = [new SnackbarHostState(), vi.fn()];
    show(() => Snackbar(state));
    state.show({ text: "Deleted", action: { label: "Undo", onClick: undo }, dismissLabel: "Close" });
    flushSync();
    const buttons = [...document.querySelectorAll<HTMLElement>("[role=status] button")];
    expect(buttons.map((button) => button.getAttribute("aria-label") ?? button.textContent)).toEqual(["Undo", "Close"]);
    buttons[0].click();
    expect(undo).toHaveBeenCalledOnce();
    expect(state.visible.value).toBe(false);
  });
  it("shows an Alert that is read once", () => {
    const state = new SnackbarHostState();
    show(() => Snackbar(state, {}, (message, { dismiss }) => Alert({ onClose: dismiss, closeText: "Close" }, () => Typography(message.text))));
    state.show("Saved");
    flushSync();
    expect($("[role=status]").textContent).toBe("Saved");
    expect(document.querySelector("[role=alert]")).toBeNull();
    $("[aria-label=Close]").click();
    expect(state.visible.value).toBe(false);
  });
  it("has its place at an edge of the screen", () => {
    const place = (anchorOrigin?: object) => { const { css } = render(() => Snackbar(new SnackbarHostState(), { anchorOrigin })); return [/\{(top|bottom):24px\}/.exec(css)![1], /justify-items:(start|center|end)/.exec(css)![1]]; };
    expect([place(), place({ vertical: "top", horizontal: "center" }), place({ horizontal: "end" })]).toEqual([["bottom", "start"], ["top", "center"], ["bottom", "end"]]);
  });
});
