import {
  AnimatedContent, Column, Element, Modifier, Row, SharedTransitionLayout, key,
  mutableStateOf, remember, sharedElement,
} from "compose-typescript";
import { Button, Shapes, Text, Typography } from "compose-typescript/ui";

const COLORS = {
  Moss: "oklch(0.5 0.09 140)",
  Clay: "oklch(0.55 0.11 45)",
  Slate: "oklch(0.45 0.05 250)",
};
type Name = keyof typeof COLORS;

const Swatches = () => {
  const open = remember(() => mutableStateOf<Name | null>(null));
  SharedTransitionLayout(() => {
    AnimatedContent(
      open.value,
      (name) => {
        if (name) {
          Column(
            { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
            () => {
              Element("div", {
                modifier: Modifier.height(180)
                  .borderRadius(Shapes.large)
                  .background(COLORS[name])
                  .then(sharedElement({ key: name })),
              });
              Text(name, {
                style: Typography.title,
                modifier: Modifier.padding({ vertical: 12 }),
              });
              Button(
                { variant: "outlined", onClick: () => (open.value = null) },
                () => Text("Back"),
              );
            },
          );
          return;
        }
        Row({ modifier: Modifier.css({ gap: "12px" }) }, () => {
          for (const other of Object.keys(COLORS) as Name[])
            key(other, () =>
              Element("button", {
                attrs: { type: "button", "aria-label": `Open ${other}` },
                on: { click: () => (open.value = other) },
                modifier: Modifier.size(80)
                  .css({ border: "0", cursor: "pointer" })
                  .borderRadius(Shapes.medium)
                  .background(COLORS[other])
                  .then(sharedElement({ key: other })),
              }),
            );
        });
      },
      { modifier: Modifier.fillMaxWidth() },
    );
  });
};
export default Swatches;
