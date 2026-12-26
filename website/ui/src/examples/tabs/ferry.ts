import {
  Arrangement, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { NavigationTabs, Tabs, Text } from "compose-typescript/ui";

const PANELS = {
  route: "From the harbor to the island",
  times: "Every hour from 06:00",
  tickets: "Sold on board",
};

const Ferry = () => {
  const selected = remember(() => mutableStateOf<keyof typeof PANELS>("route"));
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(20),
      horizontalAlignment: "stretch",
    },
    () => {
      Tabs(
        {
          label: "Ferry",
          selected: selected.value,
          onSelect: (id) => (selected.value = id),
          tabs: [
            { id: "route", label: "Route" },
            { id: "times", label: "Times" },
            { id: "tickets", label: "Tickets" },
          ],
        },
        (id) =>
          Text(PANELS[id], { as: "p", modifier: Modifier.padding({ top: 16 }) }),
      );
      // Tabs that are pages of their own are links. The address says which is open.
      NavigationTabs({
        label: "Pages nearby",
        tabs: [
          { label: "Tabs", href: "/components/tabs" },
          { label: "Accordion", href: "/components/accordion" },
        ],
      });
    },
  );
};
export default Ferry;
