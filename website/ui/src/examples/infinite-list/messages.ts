import { Modifier, numberedPages, rememberPager } from "compose-typescript";
import {
  Colors, HorizontalDivider, InfiniteList, Text,
} from "compose-typescript/ui";

/** Stands in for a server that has 45 messages, in pages of 10. */
const askServer = async (page: number, pageSize: number) => {
  await new Promise((done) => setTimeout(done, 600));
  const items = Array.from(
    { length: Math.min(pageSize, 45 - (page - 1) * pageSize) },
    (_, i) => ({ id: (page - 1) * pageSize + i + 1 }),
  );
  return { items, page, pageSize, totalItems: 45 };
};

const Messages = () => {
  const pager = rememberPager("messages", {
    source: numberedPages(askServer, 10),
    itemKey: (message: { id: number }) => message.id,
  });
  InfiniteList(
    {
      pager,
      label: "Messages",
      autoLoad: false,
      modifier: Modifier.fillMaxWidth(),
      labels: {
        loading: "Loading",
        failed: "Loading failed.",
        retry: "Try again",
        loadMore: "Show more",
        end: "That was the last one.",
      },
    },
    (message) => {
      Text(`Message ${message.id}`, {
        as: "p",
        modifier: Modifier.padding({ vertical: 10 }),
      });
      HorizontalDivider({ color: Colors.outlineVariant });
    },
  );
};
export default Messages;
