import { type Content } from "../../runtime/composer.ts";
import { Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import type { WithModifier } from "../element.ts";
import { Column, Row } from "../layout/flex.ts";
import { Text } from "../text/text.ts";
import { Counter, type CounterProps } from "./counter.ts";

/** Properties shared by every field. */
export interface FieldProps extends WithModifier {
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

/** Border, corners, and background, for the field itself or for the box around it. */
export const fieldBorder = (invalid: boolean) => Modifier
  .fillMaxWidth()
  .heightIn({ min: 44 })
  .border(1, invalid ? Colors.error : Colors.controlOutline)
  .borderRadius(Shapes.small)
  .background(Colors.surface);
export const fieldLook = (invalid: boolean) => fieldBorder(invalid).padding({ horizontal: 12, vertical: 10 });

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

/** Label on top, input in the middle, hint or error below. */
export const FieldFrame = (p: FieldProps, messageId: string, input: Content, { inputId, labelId, counter }: FrameParts = {}): void => {
  Column({ modifier: Modifier.fillMaxWidth().alpha(p.enabled === false ? 0.5 : 1).then(p.modifier), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Column({ as: "label", modifier: Modifier.fillMaxWidth().attrs({ for: inputId }), verticalArrangement: Arrangement.spacedBy(6) }, () => {
      if (!p.hideLabel) Text(p.label, { style: Typography.label, modifier: Modifier.attrs({ id: labelId }) });
      input();
    });
    const message = p.error || p.supportingText;
    const Message = () => {
      if (message) Text(message, { fontSize: "0.875rem", color: p.error ? Colors.error : Colors.muted, modifier: Modifier.id(messageId) });
    };
    if (!counter) return Message();
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      Message();
      Counter(counter);
    });
  });
};
