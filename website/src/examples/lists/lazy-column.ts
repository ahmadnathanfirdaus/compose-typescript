import {
  Arrangement, Column, LazyColumn, Modifier, Row, derivedStateOf, remember,
  rememberCoroutineScope, rememberLazyListState,
} from "compose-typescript";
import { Button, Colors, Text, Typography } from "compose-typescript/ui";

const COUNT = 10_000;

const TenThousandRows = () => {
  const list = rememberLazyListState();
  const scope = rememberCoroutineScope();
  const onPage = remember(() =>
    derivedStateOf(() => list.layoutInfo.visibleItemsInfo.length),
  );
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(12),
      horizontalAlignment: "stretch",
    },
    () => {
      Row(
        {
          wrap: true,
          horizontalArrangement: Arrangement.spacedBy(10),
          verticalAlignment: "center",
        },
        () => {
          Button(
            { size: "small", onClick: () => list.scrollToItem(COUNT / 2) },
            () => Text("To the middle"),
          );
          Button(
            {
              size: "small",
              variant: "outlined",
              onClick: () => scope.launch(() => list.animateScrollToItem(0)),
            },
            () => Text("Back to the top"),
          );
          Text(`${onPage.value} of ${COUNT} rows in view`);
        },
      );
      LazyColumn(
        {
          state: list,
          scroll: "self",
          label: "Rows",
          modifier: Modifier.height(280).border(1, Colors.outline),
        },
        ({ items, stickyHeader }) => {
          stickyHeader(() =>
            Text("A header that stays", {
              as: "p",
              style: Typography.label,
              modifier: Modifier.padding(12).background(Colors.surfaceVariant),
            }),
          );
          items(COUNT, { key: (i) => i }, (i) =>
            Text(`Row ${i + 1}`, { as: "p", modifier: Modifier.padding(12) }),
          );
        },
      );
    },
  );
};
export default TenThousandRows;
