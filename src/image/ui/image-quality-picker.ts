import { formatBytes } from "../../files/format-bytes.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect, LaunchedEffect } from "../../runtime/effects.ts";
import { remember, rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { Skeleton } from "../../ui/feedback/progress.ts";
import { Column, Row } from "../../ui/layout/flex.ts";
import { Text } from "../../ui/text/text.ts";
import { estimateSize } from "../estimate-size.ts";
import { IMAGE_PRESETS, type ImagePresetName } from "../presets.ts";
import type { ProcessImageOptions } from "../types.ts";
import { readImageQuality, writeImageQuality } from "./stored-quality.ts";

export interface ImageQualityPickerProps<K extends string = ImagePresetName> extends WithModifier {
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

  Element("fieldset", { modifier: Modifier.fillMaxWidth().then(p.modifier) }, () => {
    Text(p.label, { as: "legend", style: Typography.label, modifier: Modifier.padding({ bottom: 8 }) });
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
      for (const name of names) {
        key(name, () => {
          const bytes = sizes?.[name];
          const size = bytes == null ? null : formatBytes(bytes, locale);
          Choice({
            group, value: name, label: labels[name]!, description: p.descriptions?.[name], isChosen: p.value === name,
            size: size && (p.sizeText?.(size) ?? size), isMeasuring: sizes === null && files.length > 0, onChoose: () => choose(name),
          });
        });
      }
    });
  });
};

interface ChoiceProps {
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
  Row({
    as: "label",
    modifier: Modifier.fillMaxWidth().heightIn({ min: 48 }).padding({ horizontal: 12, vertical: 8 }).borderRadius(Shapes.small).css({ cursor: "pointer" })
      .border(1, p.isChosen ? Colors.primary : Colors.outline).background(p.isChosen ? Colors.primaryContainer : "transparent")
      .hover((m) => (p.isChosen ? m : m.background(Colors.surfaceVariant))),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12),
  }, () => {
    Element("input", {
      modifier: Modifier.size(18).margin(0).css({ "accent-color": Colors.primary, "flex-shrink": "0" }),
      checked: p.isChosen, attrs: { type: "radio", name: p.group, value: p.value }, on: { change: p.onChoose },
    });
    Column({ modifier: Modifier.weight(1) }, () => {
      Text(p.label, { style: Typography.label });
      if (p.description) Text(p.description, { style: Typography.bodySmall, color: Colors.muted });
    });
    if (p.size) Text(p.size, { style: Typography.bodySmall, color: Colors.muted, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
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
