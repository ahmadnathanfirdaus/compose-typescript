import {
  BasicTab, BasicTabList, BasicTabPanel, BasicTabs, BasicText, Modifier, key,
  mutableStateOf, remember,
} from "compose-typescript";

const TEXTS: Record<string, string> = {
  Rain: "Up to 20 mm until the evening.",
  Wind: "From the west, 15 km/h.",
  Sun: "Sets at 17:58.",
};

const tab = Modifier.padding({ horizontal: 16, vertical: 12 })
  .css({ background: "none", border: "0", "border-bottom": "3px solid transparent" })
  .selected((m) => m.css({ "border-bottom": "3px solid tomato" }));

const WeatherTabs = () => {
  const chosen = remember(() => mutableStateOf("Rain"));
  BasicTabs({
    selected: chosen.value, onSelect: (id) => (chosen.value = id),
  }, () => {
    BasicTabList({ label: "Weather" }, () => {
      for (const id of Object.keys(TEXTS)) {
        key(id, () => BasicTab({ id, modifier: tab }, () => BasicText(id)));
      }
    });
    const panel = Modifier.padding(16);
    BasicTabPanel({ modifier: panel }, (id) => BasicText(TEXTS[id]));
  });
};

export default WeatherTabs;
