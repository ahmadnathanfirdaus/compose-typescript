import {
  Column, LaunchedEffect, Modifier, mutableStateOf, publicUrl, remember,
} from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { computeWaveform } from "compose-typescript/audio";
import { Waveform } from "compose-typescript/ui/audio";

const Picture = () => {
  const peaks = remember(() => mutableStateOf<number[]>([]));
  LaunchedEffect(true, async ({ signal }) => {
    const sound = await (
      await fetch(publicUrl("/samples/scale.mp3"), { signal })
    ).blob();
    peaks.value = await computeWaveform(sound, { bars: 48, signal });
  });
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
    () => {
      Waveform({
        peaks: peaks.value,
        color: Colors.primary,
        modifier: Modifier.fillMaxWidth().height(56),
      });
      Text(peaks.value.length ? "Read from the file just now" : "Reading the file");
    },
  );
};
export default Picture;
