import type { Content } from "../../runtime/composer.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Button } from "../button/button.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Column, Row } from "../layout/flex.ts";
import { Text } from "../text/text.ts";

const CenteredNotice = (content: Content): void => {
  Column({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, vertical: 32 }).css({ "text-align": "center" }),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(12),
  }, content);
};

export const LoadingNotice = (label: string): void => CenteredNotice(() => CircularProgressIndicator({ label, size: 32 }));

export const EmptyNotice = (text: string): void => CenteredNotice(() => Text(text, { as: "p", color: Colors.muted }));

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
    if (p.onRetry) Button({ variant: "outlined", onClick: p.onRetry }, () => Text(p.retryLabel));
  };
  if (!p.compact) return CenteredNotice(content);
  Row({
    modifier: Modifier.fillMaxWidth().padding({ vertical: 8 }), wrap: true,
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.Center),
  }, content);
};
