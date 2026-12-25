import type { Content } from "../../runtime/composer.ts";
import { Alignment, type Arrangement } from "../../style/arrangement.ts";
import { Modifier, px, type Sides, type Size } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { splitArgs, type ContainerWidget } from "../element.ts";
import { Surface, type SurfaceProps } from "./surface.ts";

export type CardVariant = "filled" | "elevated" | "outlined";
export interface CardProps extends SurfaceProps {
  variant?: CardVariant;
  /** Use 0 for content that touches the edges, such as a picture, together with Modifier.clip(). */
  contentPadding?: Size | Sides;
  verticalArrangement?: Arrangement;
  horizontalAlignment?: string;
}

const LOOK: Record<CardVariant, SurfaceProps> = {
  filled: { color: Colors.surfaceContainerHigh },
  elevated: { color: Colors.surface, shadowElevation: 1 },
  outlined: { color: Colors.surface, border: { color: Colors.outlineVariant } },
};

/** Content that belongs together, in a Column. Set `as` for its meaning, e.g. "article". Clickable like Surface. */
export const Card: ContainerWidget<CardProps> = (a: CardProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  const { variant = "filled", contentPadding = 16, verticalArrangement: arrangement, horizontalAlignment, ...surface } = p;
  Surface({
    shape: Shapes.medium,
    ...LOOK[variant],
    ...surface,
    modifier: Modifier
      .css({
        display: "flex", "flex-direction": "column", "align-items": horizontalAlignment ?? Alignment.Start,
        ...(arrangement && { "justify-content": arrangement.justify }), ...(arrangement?.gap != null && { gap: px(arrangement.gap) }),
      })
      .padding(contentPadding).then(p.modifier),
  }, content!);
};
