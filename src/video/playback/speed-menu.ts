import { Text } from "../../ui/text/text.ts";
import { MediaSelect } from "./media-select.ts";
import type { PlaybackState } from "./playback-state.ts";

export const DEFAULT_SPEEDS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const speedText = (rate: number): string => `${rate}×`;

export const SpeedMenu = (p: { player: PlaybackState; speeds: readonly number[]; label: string }): void => {
  const { rate, setRate } = p.player;
  const speeds = p.speeds.includes(rate) ? p.speeds : [...p.speeds, rate].sort((a, b) => a - b);
  MediaSelect({
    label: p.label, value: String(rate), options: speeds.map((s) => ({ value: String(s), label: speedText(s) })),
    onChange: (value) => setRate(Number(value)),
  }, () => Text(speedText(rate), { fontSize: "0.8125rem", fontWeight: 600 }));
};
