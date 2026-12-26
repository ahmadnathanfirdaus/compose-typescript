import { Alignment, Arrangement, Modifier, Column, Row, type Content } from "../../framework.ts";
import { Spacing, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { EmptyState } from "../empty/empty-state.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Text } from "../text/text.ts";

const CenteredNotice = (content: Content): void => {
  Column({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: Spacing.large, vertical: 32 }).css({ "text-align": "center" }),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(Spacing.medium),
  }, content);
};

export const LoadingNotice = (label: string): void => CenteredNotice(() => CircularProgressIndicator({ label, size: 32 }));

export const EmptyNotice = (text: string): void => EmptyState({ title: text });

export interface FailedNoticeProps {
  text: string;
  retryLabel: string;
  onRetry?: () => void;
  /** One line, for next to content that is still there. */
  compact?: boolean;
}
export const FailedNotice = (p: FailedNoticeProps): void => {
  const content = () => {
    Text(p.text, { as: "p", ...(p.compact && { style: Typography.bodySmall }) });
    if (p.onRetry) Button({ variant: "outlined", size: p.compact ? "small" : "medium", onClick: p.onRetry }, () => Text(p.retryLabel));
  };
  if (!p.compact) return CenteredNotice(content);
  Row({
    modifier: Modifier.fillMaxWidth().padding({ vertical: Spacing.small }), wrap: true,
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(Spacing.medium, Arrangement.Center),
  }, content);
};
