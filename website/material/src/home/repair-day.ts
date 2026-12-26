import { Element, Modifier, key, mutableStateOf, remember } from "compose-typescript";
import {
  AppBar, Avatar, Chip, Fab, LinearProgress, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, SvgIcon, Tab, Tabs, Toolbar, Typography, type ChipProps,
} from "compose-typescript/material";

type State = "waiting" | "bench" | "done";
interface Thing { name: string; problem: string; state: State }

const NEXT: Record<State, State> = { waiting: "bench", bench: "done", done: "waiting" };
const CHIPS: Record<State, Pick<ChipProps, "label" | "color" | "variant">> = {
  waiting: { label: "Waiting", variant: "outlined" }, bench: { label: "On the bench", color: "primary" }, done: { label: "Works again", color: "success", variant: "outlined" },
};
const THINGS: Thing[] = [
  { name: "Toaster", problem: "Sparks when it starts", state: "bench" }, { name: "Desk lamp", problem: "Flickers", state: "done" },
  { name: "Radio", problem: "No sound on the left", state: "waiting" }, { name: "Hand mixer", problem: "Smells of rubber", state: "waiting" },
];
const MORE: Omit<Thing, "state">[] = [{ name: "Wall clock", problem: "Ten minutes late every day" }, { name: "Umbrella", problem: "One rib is loose" }];
const PLUS = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z";

/** A small app that works, on the first page. It shows app bar, tabs, list, chips, progress, and a floating button together. */
export const RepairDay = () => {
  const things = remember(() => mutableStateOf(THINGS));
  const tab = remember(() => mutableStateOf("all"));
  const shown = things.value.filter((thing) => tab.value === "all" || thing.state !== "done");
  const done = things.value.filter((thing) => thing.state === "done").length;
  const next = MORE[things.value.length - THINGS.length];
  const move = (name: string) => { things.value = things.value.map((thing) => (thing.name === name ? { ...thing, state: NEXT[thing.state] } : thing)); };

  Paper({ elevation: 8, as: "section", modifier: Modifier.semantics("Example: a repair day").css({ overflow: "clip", position: "relative" }) }, () => {
    AppBar({ as: "div", position: "static" }, () => {
      Toolbar(() => Typography("Repair day", { variant: "h6", as: "h2" }));
      Tabs({ contentDescription: "Things", value: tab.value, onValueChange: (value) => { tab.value = value; }, textColor: "inherit", variant: "fullWidth", colors: { indicator: "currentColor" } }, () => {
        Tab({ value: "all", label: "All" });
        Tab({ value: "open", label: "Still broken" });
      });
    });
    List({ modifier: Modifier.heightIn({ min: 372 }).css({ "padding-bottom": "80px", "box-sizing": "border-box" }) }, () => {
      for (const { name, problem, state } of shown) key(name, () => {
        ListItem({ disablePadding: true }, () => ListItemButton({ onClick: () => move(name) }, () => {
          ListItemAvatar(() => Avatar({ contentDescription: "", colors: state === "done" ? {} : { container: "#1565c0" } }, () => Typography(name[0])));
          ListItemText(name, { secondary: problem });
          Chip({ size: "small", ...CHIPS[state] });
        }));
      });
      if (!shown.length) Element("li", { modifier: Modifier.padding(24) }, () => Typography("Everything works again.", { color: "textSecondary" }));
    });
    Element("div", { modifier: Modifier.position("absolute", { left: 16, right: 96, bottom: 28 }).css({ display: "grid", gap: "8px" }) }, () => {
      Typography(`${done} of ${things.value.length} fixed`, { variant: "body2", color: "textSecondary", modifier: Modifier.attr("role", "status") });
      LinearProgress({ contentDescription: "Fixed", value: done, max: things.value.length, color: "success" });
    });
    Fab({
      color: "secondary", contentDescription: "Add a thing", enabled: next !== undefined, onClick: () => { if (next) things.value = [...things.value, { ...next, state: "waiting" }]; },
      modifier: Modifier.position("absolute", { right: 16, bottom: 16 }),
    }, () => SvgIcon(PLUS));
  });
};
