import { Column, Element, Grid, Icon, Modifier, Row, key, mutableStateOf, remember } from "compose-typescript";
import {
  Button, Card, Checkbox, ChipGroup, Colors, FilterChip, IconButton, LinearProgressIndicator, NumberStepper, RadioGroup, Select, Slider, Switch, Table, Tabs,
  Text, TextField, Typography,
} from "compose-typescript/ui";
import { hiddenText } from "../../../shared/article/code-block.ts";

const HEART = "M12 20s-7-4.600-9-9.200C1.500 7 4 4 7 4c2 0 3.700 1 5 3 1.300-2 3-3 5-3 3 0 5.500 3 4 6.800C19 15.400 12 20 12 20z";
const ORDERS = [
  { id: 1041, city: "Bandung", total: "Rp 120.000", state: "Paid" }, { id: 1042, city: "Medan", total: "Rp 85.000", state: "Open" }, { id: 1043, city: "Kupang", total: "Rp 240.000", state: "Paid" },
];

/** Things from all heights: keys, wells, and plates, on and off, right and wrong. Everything in it works. */
const Preview = () => {
  Grid({ columns: { base: 1, sm: 2 }, gap: 16, modifier: Modifier.fillMaxWidth().css({ "align-items": "start" }) }, () => {
    Product();
    Column({ horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "16px" }) }, () => {
      Delivery();
      Filters();
    });
    Element("div", { modifier: Modifier.css({ "grid-column": "1 / -1", "min-width": "0" }) }, Orders);
  });
};

export default Preview;

const Product = () => {
  const name = remember(() => mutableStateOf("Gayo coffee, 250 g"));
  const price = remember(() => mutableStateOf("0"));
  const isShown = remember(() => mutableStateOf(true));
  const roast = remember(() => mutableStateOf(60));
  const isSaving = remember(() => mutableStateOf(false));
  Card({ as: "section", horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "18px" }) }, () => {
    Text("Product", { as: "h2", style: Typography.title });
    TextField({ label: "Name", value: name.value, onValueChange: (text) => { name.value = text; } });
    TextField({
      label: "Price", prefix: "Rp", inputMode: "numeric", value: price.value, onValueChange: (text) => { price.value = text; },
      error: Number(price.value) > 0 ? null : "The price has to be above 0",
    });
    Switch({ label: "Show in the shop", checked: isShown.value, onCheckedChange: (on) => { isShown.value = on; } });
    Slider({ label: "Roast", value: roast.value, valueText: `${roast.value}%`, onValueChange: (value) => { roast.value = value; } });
    Row({ wrap: true, modifier: Modifier.css({ gap: "10px" }) }, () => {
      Button({ loading: isSaving.value, loadingLabel: "Saving", onClick: () => { isSaving.value = true; setTimeout(() => { isSaving.value = false; }, 1200); } }, () => Text("Save"));
      Button({ variant: "outlined", onClick: () => {} }, () => Text("Preview"));
      Button({ variant: "text", onClick: () => {} }, () => Text("Cancel"));
    });
  });
};

const Delivery = () => {
  const size = remember(() => mutableStateOf("s"));
  const city = remember(() => mutableStateOf("bandung"));
  const count = remember(() => mutableStateOf(2));
  const isGift = remember(() => mutableStateOf(true));
  Card({ as: "section", horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "18px" }) }, () => {
    Text("Order", { as: "h2", style: Typography.title });
    RadioGroup({ label: "Size", value: size.value, onValueChange: (value) => { size.value = value; }, options: [{ value: "s", label: "250 g" }, { value: "l", label: "1 kg" }] });
    NumberStepper({ label: "Bags", value: count.value, onValueChange: (value) => { count.value = value; }, min: 1, max: 9 });
    Select({ label: "Deliver to", value: city.value, onValueChange: (value) => { city.value = value; }, options: [{ value: "bandung", label: "Bandung" }, { value: "medan", label: "Medan" }] });
    Checkbox({ label: "Wrap it as a gift", checked: isGift.value, onCheckedChange: (on) => { isGift.value = on; } });
  });
};

const Filters = () => {
  const kind = remember(() => mutableStateOf("Coffee"));
  Card({ as: "section", horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "16px" }) }, () => {
    Row({ modifier: Modifier.css({ gap: "8px", "align-items": "center", "justify-content": "space-between" }) }, () => {
      Text("Saved", { as: "h2", style: Typography.title });
      IconButton({ contentDescription: "Save this too", variant: "tonal", onClick: () => {} }, () => Icon(HEART));
    });
    ChipGroup({ label: "Kind", selection: "single" }, () => {
      for (const label of ["Coffee", "Tea", "Cups"]) key(label, () => FilterChip({ label, selected: kind.value === label, onClick: () => { kind.value = label; } }));
    });
    LinearProgressIndicator({ label: "Points until the next gift", progress: 0.7 });
  });
};

const Orders = () => {
  const tab = remember(() => mutableStateOf<"all" | "open">("all"));
  Card({ as: "section", horizontalAlignment: "stretch" }, () => {
    Tabs({ label: "Orders", selected: tab.value, onSelect: (id) => { tab.value = id; }, tabs: [{ id: "all", label: "All orders" }, { id: "open", label: "Open" }] }, (id) => {
      Table({
        caption: "Orders", parts: { caption: hiddenText, cell: Modifier.css({ "white-space": "nowrap" }) }, rowKey: (order) => order.id, rows: id === "open" ? ORDERS.filter((order) => order.state === "Open") : ORDERS,
        modifier: Modifier.margin({ top: 12 }),
        columns: [
          { header: "No.", cell: (order) => order.id }, { header: "City", cell: (order) => order.city },
          { header: "State", cell: (order) => Text(order.state, order.state === "Open" ? { color: Colors.warning, fontWeight: 600 } : { color: Colors.muted }) }, { header: "Total", align: "end", cell: (order) => order.total },
        ],
      });
    });
  });
};
