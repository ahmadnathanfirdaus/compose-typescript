import { Arrangement, Icon, Row } from "compose-typescript";
import { Button, IconButton, LinkButton, Text } from "compose-typescript/ui";

const PLUS = ["M12 5v14", "M5 12h14"];

const Variants = () => {
  Row(
    {
      wrap: true,
      horizontalArrangement: Arrangement.spacedBy(10),
      verticalAlignment: "center",
    },
    () => {
      Button({ onClick: () => {} }, () => Text("Filled"));
      Button({ variant: "tonal", onClick: () => {} }, () => Text("Tonal"));
      Button({ variant: "outlined", onClick: () => {} }, () => Text("Outlined"));
      Button({ variant: "elevated", onClick: () => {} }, () => Text("Elevated"));
      Button({ variant: "text", onClick: () => {} }, () => Text("Text"));
      Button(
        {
          leadingIcon: () => Icon(PLUS, { size: 18 }),
          size: "large",
          onClick: () => {},
        },
        () => Text("With an icon"),
      );
      Button({ enabled: false }, () => Text("Not now"));
      IconButton(
        { contentDescription: "Add", variant: "tonal", onClick: () => {} },
        () => Icon(PLUS),
      );
      LinkButton({ href: "/components", variant: "outlined" }, () =>
        Text("Goes to a page"),
      );
    },
  );
};
export default Variants;
