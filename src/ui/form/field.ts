import { Arrangement, Modifier, Column, Row, type Content, type WithModifier } from "../../framework.ts";
import { Colors, Typography } from "../theme/theme.ts";
import type { Animated } from "../overlay/theme-speed.ts";
import { Text } from "../text/text.ts";
import { Counter, type CounterProps } from "./counter.ts";
import { Message } from "./control-message.ts";
import type { FieldLook } from "./field-look.ts";

/** Properties shared by every field. `animationSpec` is for the message below it, which grows into its place. */
export interface FieldProps extends WithModifier, Animated {
  /** Required, so screen readers can name the field. */
  label: string;
  /** Hide the label visually. */
  hideLabel?: boolean;
  /** Hint below the field. */
  supportingText?: string;
  /** Error message. When set, the field is marked invalid. */
  error?: string | null;
  required?: boolean;
  enabled?: boolean;
  /** Name used by browser autofill. */
  name?: string;
}

export const fieldAria = (p: FieldProps, id: string) => ({
  "aria-label": p.hideLabel ? p.label : null,
  "aria-invalid": p.error ? "true" : null,
  "aria-describedby": p.error || p.supportingText ? id : null,
});

export interface FrameParts {
  /** The id of the field, when there are other controls inside the label, such as a button that clears it. */
  inputId?: string;
  /** The id for the text of the label. */
  labelId?: string;
  counter?: CounterProps;
}

const GAP = 6;
/** Label on top, input in the middle, hint or error below. */
export const FieldFrame = (p: FieldProps & FieldLook, messageId: string, input: Content, { inputId, labelId, counter }: FrameParts = {}): void => {
  const { colors = {}, parts = {} } = p;
  Column({ modifier: Modifier.fillMaxWidth().overrideWith(p.modifier), verticalArrangement: Arrangement.spacedBy(GAP) }, () => {
    // The message stays easy to read, because it often says why the field is off.
    Column({
      as: "label", modifier: Modifier.fillMaxWidth().alpha(p.enabled === false ? 0.5 : 1).attrs({ for: inputId }), verticalArrangement: Arrangement.spacedBy(GAP),
    }, () => {
      if (!p.hideLabel) Text(p.label, { style: Typography.label, color: colors.label, modifier: Modifier.attrs({ id: labelId }).overrideWith(parts.label) });
      input();
    });
    const message = p.error || p.supportingText;
    const color = p.error ? colors.error ?? Colors.error : colors.message ?? Colors.muted;
    const below = () => Message(p, message, { color, modifier: Modifier.id(messageId).overrideWith(parts.message) });
    if (!counter) return below();
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      below();
      Counter({ ...counter, colors, modifier: parts.counter });
    });
  });
};
