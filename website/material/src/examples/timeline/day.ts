import { key } from "compose-typescript";
import {
  Timeline, TimelineConnector, TimelineContent, TimelineDot, TimelineItem,
  TimelineOppositeContent, TimelineSeparator,
} from "compose-typescript/material";

const DAY = [
  { at: "09:30", what: "Tables, tools, and tea" },
  { at: "10:00", what: "Doors open" },
  { at: "13:00", what: "Soup for everybody" },
  { at: "16:00", what: "The last thing goes home" },
];

const Day = () => {
  Timeline({ contentDescription: "The repair day" }, () => {
    DAY.forEach(({ at, what }, i) => key(at, () => {
      TimelineItem(() => {
        TimelineOppositeContent(at, { color: "textSecondary" });
        TimelineSeparator(() => {
          TimelineDot({ color: i === 1 ? "primary" : "grey" });
          // The last moment leads nowhere.
          if (i < DAY.length - 1) TimelineConnector();
        });
        TimelineContent(what);
      });
    }));
  });
};
export default Day;
