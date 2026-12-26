import { Column, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Accordion, NavigationTabs, Tabs, Text } from "compose-typescript/ui";

const TabsAndMore = () => {
  const selected = remember(() =>
    mutableStateOf<"route" | "times" | "tickets">("route"),
  );
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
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
          Text(
            {
              route: "From the harbor to the island",
              times: "Every hour from 06:00",
              tickets: "Sold on board",
            }[id],
            { as: "p", modifier: Modifier.padding({ vertical: 16 }) },
          ),
      );

      // Tabs that are pages of their own are links. The one of this page is marked
      // by the
      // address.
      NavigationTabs({
        label: "Pages nearby",
        tabs: [
          { label: "Navigation", href: "/components/navigation" },
          { label: "Dialogs", href: "/components/dialogs" },
        ],
      });

      Accordion(
        {
          title: "Can I bring a bicycle?",
          group: "ferry",
          modifier: Modifier.margin({ top: 16 }),
        },
        () => Text("Yes, on every ferry."),
      );
      Accordion({ title: "Are there seats outside?", group: "ferry" }, () =>
        Text("On the upper deck."),
      );
    },
  );
};
export default TabsAndMore;
