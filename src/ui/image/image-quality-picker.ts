import {
  rememberLocale, key, DisposableEffect, LaunchedEffect, remember, rememberId, rememberUpdatedState, mutableStateOf, Alignment, Arrangement,
  Modifier, Element, Column, Row, type WithModifier,
} from "../../framework.ts";
import { formatBytes } from "../../files/index.ts";
import {
  estimateSize, IMAGE_PRESETS, readImageQuality, writeImageQuality, type ImagePresetName, type ProcessImageOptions,
} from "../../image/index.ts";
import { boxLook, useMarkCss } from "../form/choice-look.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { quiet } from "../look/relief.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { Skeleton } from "../feedback/progress.ts";
import { Text } from "../text/text.ts";

/** `selected` is the background of the chosen row, and `label` the smaller text. */
export type ImageQualityPickerColors = "container" | "content" | "border" | "selected" | "label";
/** `shape` and `contentPadding` are for the rows, and `heading` is the question. */
export interface ImageQualityPickerLook extends Look<ImageQualityPickerColors, "heading" | "option" | "title" | "text" | "size"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { imageQualityPicker: ImageQualityPickerLook }
}

export interface ImageQualityPickerProps<K extends string = ImagePresetName> extends WithModifier, ImageQualityPickerLook {
  /** The pictures that will be sent. Sizes are added up. */
  files: readonly Blob[];
  value: K;
  onValueChange: (value: K) => void;
  /** The question, e.g. "Photo quality". */
  label: string;
  /** A name per choice. Only choices with a name are offered. */
  labels: Partial<Record<K, string>>;
  /** Extra words per choice, e.g. "Best for printing". */
  descriptions?: Partial<Record<K, string>>;
  /** Settings per choice, for your own choices. Pass the chosen one to processImage(). Defaults to IMAGE_PRESETS. */
  choices?: Record<K, ProcessImageOptions>;
  /** Around the size, e.g. (size) => `about ${size}`. */
  sizeText?: (size: string) => string;
  /** Remembers the last choice on this device under this name, and starts with it next time. */
  storageKey?: string;
}

/** Lets people choose between the original and smaller versions, with the size of each. */
export const ImageQualityPicker = <K extends string = ImagePresetName>(p: ImageQualityPickerProps<K>): void => {
  const { files, labels, storageKey } = p;
  const look = lookFor("imageQualityPicker", p);
  useMarkCss();
  const choices = p.choices ?? (IMAGE_PRESETS as unknown as Record<K, ProcessImageOptions>);
  const names = (Object.keys(choices) as K[]).filter((name) => labels[name] !== undefined);
  const locale = rememberLocale();
  const group = rememberId("quality");
  const latest = rememberUpdatedState(p);
  const sizes = rememberSizes(files, choices);

  DisposableEffect(storageKey, () => {
    const saved = storageKey ? readImageQuality(storageKey) : null;
    if (saved !== null && saved !== latest.value.value && names.includes(saved as K)) latest.value.onValueChange(saved as K);
  });
  const choose = (name: K) => {
    if (storageKey) writeImageQuality(storageKey, name);
    p.onValueChange(name);
  };

  Element("fieldset", { modifier: Modifier.fillMaxWidth().overrideWith(p.modifier) }, () => {
    Text(p.label, { as: "legend", style: Typography.label, modifier: Modifier.padding({ bottom: Spacing.small }).overrideWith(look.parts?.heading) });
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
      for (const name of names) {
        key(name, () => {
          const bytes = sizes?.[name];
          const size = bytes == null ? null : formatBytes(bytes, locale);
          Choice({
            look, group, value: name, label: labels[name]!, description: p.descriptions?.[name], isChosen: p.value === name,
            size: size && (p.sizeText?.(size) ?? size), isMeasuring: sizes === null && files.length > 0, onChoose: () => choose(name),
          });
        });
      }
    });
  });
};

interface ChoiceProps {
  look: ImageQualityPickerLook;
  group: string;
  value: string;
  label: string;
  description?: string;
  isChosen: boolean;
  size: string | null;
  isMeasuring: boolean;
  onChoose: () => void;
}
const Choice = (p: ChoiceProps): void => {
  const { parts = {} } = p.look;
  const colors = fittingColors(p.look.colors);
  const muted = colors.label ?? Colors.muted;
  let row = Modifier.fillMaxWidth().heightIn({ min: Sizes.row }).padding({ horizontal: 12, vertical: 8 }).borderRadius(Shapes.small).color(colors.content ?? "inherit")
    .background(colors.container ?? "transparent").border(1, colors.border ?? Colors.outline).then(quiet());
  // The line and the dot show the choice as well, for people who do not see the color.
  if (p.isChosen) row = row.overrideWith(Modifier.background(colors.selected ?? Colors.selected).css({ "border-color": Colors.primaryText }));
  Row({
    as: "label",
    modifier: row.overrideWith(lookModifier(p.look)).overrideWith(parts.option),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12),
  }, () => {
    Element("input", {
      modifier: boxLook({ shape: "50%" }),
      checked: p.isChosen, attrs: { type: "radio", name: p.group, value: p.value }, on: { change: p.onChoose },
    });
    Column({ modifier: Modifier.weight(1) }, () => {
      Text(p.label, { style: Typography.label, modifier: parts.title });
      if (p.description) Text(p.description, { style: Typography.bodySmall, color: muted, modifier: parts.text });
    });
    if (p.size) Text(p.size, { style: Typography.bodySmall, color: muted, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }).overrideWith(parts.size) });
    else if (p.isMeasuring) Skeleton({ width: 56, height: 12 });
  });
};

/** Bytes per choice; null while measuring, and a missing number when a picture cannot be read. */
const rememberSizes = <K extends string>(files: readonly Blob[], choices: Record<K, ProcessImageOptions>): Partial<Record<K, number>> | null => {
  const sizes = remember(() => mutableStateOf<Partial<Record<K, number>> | null>(null));
  // By content, because choices written inline are a new object every time.
  LaunchedEffect(JSON.stringify(choices), files.length, ...files, async ({ signal }: { signal: AbortSignal }) => {
    sizes.value = null;
    if (!files.length) return;
    const totals = Object.fromEntries(Object.keys(choices).map((name) => [name, 0])) as Record<K, number>;
    try {
      // One after another: opening several large photos at once can be too much for a phone.
      for (const file of files) {
        const estimate = await estimateSize<K>(file, { choices, signal });
        if (signal.aborted) return;
        for (const name in totals) totals[name] += estimate[name].bytes;
      }
      sizes.value = totals;
    } catch {
      // Sizes are a help, not a condition. Without them people can still choose.
      if (!signal.aborted) sizes.value = {};
    }
  });
  return sizes.value;
};
