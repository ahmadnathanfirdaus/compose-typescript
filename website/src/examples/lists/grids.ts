import {
  Arrangement, Column, Element, LazyRow, LazyVerticalStaggeredGrid, Modifier,
  type ModifierChain,
} from "compose-typescript";
import { Shapes } from "compose-typescript/ui";

const Tile = (i: number, modifier: ModifierChain) => {
  Element("div", {
    text: String(i + 1),
    modifier: modifier
      .padding(12)
      .borderRadius(Shapes.small)
      .color("#fff")
      .background(`oklch(0.45 0.08 ${(i * 47) % 360})`),
  });
};

const Grids = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(16),
      horizontalAlignment: "stretch",
    },
    () => {
      LazyRow(
        {
          label: "A row",
          horizontalArrangement: Arrangement.spacedBy(8),
          modifier: Modifier.height(90),
        },
        ({ items }) => {
          items(1000, { key: (i) => i }, (i) =>
            Tile(i, Modifier.width(110).height(80)),
          );
        },
      );
      LazyVerticalStaggeredGrid(
        {
          label: "Cards of different heights",
          scroll: "self",
          minColumnWidth: 110,
          gap: 8,
          modifier: Modifier.height(280),
        },
        ({ items }) => {
          items(1000, { key: (i) => i }, (i) =>
            Tile(i, Modifier.fillMaxWidth().height(60 + ((i * 53) % 90))),
          );
        },
      );
    },
  );
};
export default Grids;
