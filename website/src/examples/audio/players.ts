import { Arrangement, Column, Modifier, publicUrl } from "compose-typescript";
import { AudioPlayer } from "compose-typescript/ui/audio";

/**
 * Made once with computeWaveform() and stored next to the file, so nobody has to load
 * the sound for its picture.
 */
const WAVEFORM = Array.from(
  { length: 48 },
  (_, i) => 0.25 + 0.7 * Math.abs(Math.sin(i / 3)) * (1 - i / 60),
);

const Players = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(20),
      horizontalAlignment: "stretch",
    },
    () => {
      AudioPlayer({
        src: publicUrl("/samples/scale.mp3"),
        contentDescription: "A scale of eight notes",
        mediaInfo: { title: "A scale" },
      });
      AudioPlayer({
        variant: "compact",
        src: publicUrl("/samples/scale.mp3"),
        durationMs: 4000,
        waveform: WAVEFORM,
        contentDescription: "The same as a voice message",
      });
    },
  );
};
export default Players;
