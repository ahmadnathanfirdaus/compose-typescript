import {
  Box, HorizontalPager, Modifier, rememberPagerState,
} from "compose-typescript";
import {
  PagerIndicator, Shapes, Text, Typography,
} from "compose-typescript/ui";

const PAGES = ["Pack light", "Leave early", "Bring water"];

const Tips = () => {
  const pager = rememberPagerState({ pageCount: PAGES.length });
  const label = (page: number, count: number) => `Tip ${page + 1} of ${count}`;
  HorizontalPager(
    { state: pager, label: "Tips", pageLabel: (page) => label(page, PAGES.length) },
    (page) => {
      Box(
        {
          modifier: Modifier.fillMaxWidth()
            .height(150)
            .padding(24)
            .borderRadius(Shapes.medium)
            .color("#fff")
            .background(`oklch(0.42 0.07 ${150 + page * 50})`),
        },
        () => Text(PAGES[page], { style: Typography.headlineSmall }),
      );
    },
  );
  PagerIndicator({ state: pager, label });
};
export default Tips;
