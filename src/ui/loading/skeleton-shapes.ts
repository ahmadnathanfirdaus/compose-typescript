import { key } from "../../runtime/composer.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier, type Size } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import type { WithModifier } from "../element.ts";
import { Skeleton } from "../feedback/progress.ts";
import { Box } from "../layout/box.ts";
import { Column, Row } from "../layout/flex.ts";

/** Uneven, so they look like text, but fixed: the exported HTML has to match the browser. */
const LINE_WIDTHS = ["100%", "92%", "97%", "88%"];
const LAST_LINE = "60%";

const times = (count: number, content: (index: number) => void): void => {
  for (let i = 0; i < count; i++) {
    const index = i;
    key(index, () => content(index));
  }
};

export interface SkeletonTextProps extends WithModifier {
  /** Defaults to 3. */
  lines?: number;
  /** Height of the bars; about 0.75 of the font size looks right. */
  lineHeight?: Size;
  gap?: Size;
}
export const SkeletonText = (p: SkeletonTextProps = {}): void => {
  const { lines = 3, lineHeight = 12, gap = 10 } = p;
  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(gap) }, () => {
    times(lines, (i) => Skeleton({ width: lines > 1 && i === lines - 1 ? LAST_LINE : LINE_WIDTHS[i % LINE_WIDTHS.length], height: lineHeight }));
  });
};

export const SkeletonAvatar = (p: WithModifier & { size?: number } = {}): void => {
  const { size = 44 } = p;
  Skeleton({ width: size, height: size, modifier: Modifier.borderRadius("50%").css({ "flex-shrink": "0" }).then(p.modifier) });
};

export interface SkeletonListItemProps extends WithModifier {
  /** How many rows. Defaults to 1. */
  count?: number;
  /** Size of the round picture; 0 for none. */
  avatarSize?: number;
  lines?: number;
}
/** Rows with a round picture and some text: people, messages, notifications. */
export const SkeletonListItem = (p: SkeletonListItemProps = {}): void => {
  const { count = 1, avatarSize = 44, lines = 2 } = p;
  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    times(count, () => {
      Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
        if (avatarSize) SkeletonAvatar({ size: avatarSize });
        Box({ modifier: Modifier.weight(1) }, () => SkeletonText({ lines }));
      });
    });
  });
};

export interface SkeletonCardProps extends WithModifier {
  /** Height of the picture; 0 for none. */
  mediaHeight?: Size;
  /** A row with a round picture at the top, as in a social feed. */
  hasHeader?: boolean;
  lines?: number;
}
export const SkeletonCard = (p: SkeletonCardProps = {}): void => {
  const { mediaHeight = 180, lines = 3 } = p;
  Column({
    modifier: Modifier.fillMaxWidth().background(Colors.surface).border(1, Colors.outlineVariant).borderRadius(Shapes.medium).padding(16).then(p.modifier),
    verticalArrangement: Arrangement.spacedBy(16),
  }, () => {
    if (p.hasHeader) SkeletonListItem();
    if (mediaHeight) Skeleton({ height: mediaHeight, modifier: Modifier.borderRadius(Shapes.small) });
    if (lines) SkeletonText({ lines });
  });
};

export interface SkeletonTableProps extends WithModifier {
  rows?: number;
  columns?: number;
}
/** For a table whose columns are not known yet. With known columns, use Table({ loading: true }). */
export const SkeletonTable = (p: SkeletonTableProps = {}): void => {
  const { rows = 5, columns = 4 } = p;
  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier) }, () => {
    times(rows + 1, (row) => {
      Row({
        modifier: Modifier.fillMaxWidth().padding({ horizontal: 12, vertical: 16 }).css({ "border-bottom": `1px solid ${Colors.outline}` }),
        horizontalArrangement: Arrangement.spacedBy(24),
      }, () => {
        times(columns, (column) => {
          Box({ modifier: Modifier.weight(column ? 1 : 2) }, () => Skeleton({ width: row ? LINE_WIDTHS[(row + column) % LINE_WIDTHS.length] : "50%", height: 12 }));
        });
      });
    });
  });
};
