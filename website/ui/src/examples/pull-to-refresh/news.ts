import {
  Column, LaunchedEffect, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import { PullToRefreshBox, Text } from "compose-typescript/ui";

const News = () => {
  const headlines = remember(() =>
    mutableStateOf(["Pull this list down", "Or press the button"]),
  );
  const isRefreshing = remember(() => mutableStateOf(false));
  LaunchedEffect(isRefreshing.value, async ({ signal }) => {
    if (!isRefreshing.value) return;
    await new Promise((done) => setTimeout(done, 1200));
    if (signal.aborted) return;
    headlines.value = [
      `Headline ${headlines.value.length - 1}`,
      ...headlines.value,
    ];
    isRefreshing.value = false;
  });
  PullToRefreshBox(
    {
      isRefreshing: isRefreshing.value,
      onRefresh: () => (isRefreshing.value = true),
      button: "always",
      labels: {
        refresh: "Refresh",
        refreshing: "Refreshing",
        refreshed: "Up to date",
      },
    },
    () => {
      Column(
        {
          modifier: Modifier.fillMaxWidth()
            .height(220)
            .padding({ top: 48 })
            .verticalScroll(),
        },
        () => {
          for (const headline of headlines.value)
            key(headline, () =>
              Text(headline, {
                as: "p",
                modifier: Modifier.padding({ vertical: 12 }),
              }),
            );
        },
      );
    },
  );
};
export default News;
