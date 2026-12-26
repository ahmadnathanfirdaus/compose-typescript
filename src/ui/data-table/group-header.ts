import { Icon, Modifier, type DataTableGroup, type DataTableLabels } from "../../framework.ts";
import { Text } from "../text/text.ts";
import { Colors, Motion } from "../theme/theme.ts";

/** The value that rows have in common, and how many they are. */
export const GroupHeader = <T>(labels: DataTableLabels, { text, rows }: DataTableGroup<T>): void => {
  Icon("M6 9l6 6 6-6", { size: 18, modifier: Modifier.attr("data-k-group-arrow", "").transition(`rotate ${Motion.fast} ease-out`) });
  Text(text || "\u2013");
  Text(labels.groupCount?.(rows.length) ?? `(${rows.length})`, { color: Colors.muted });
};
