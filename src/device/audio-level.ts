/** Browsers limit how many of these a page may have, so everyone uses the same one. */
let context: AudioContext | null = null;
let users = 0;

/** Quieter than this counts as silence. */
const FLOOR_DB = -60;
const toLevel = (samples: Float32Array): number => {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  const decibels = 10 * Math.log10(sum / samples.length || Number.MIN_VALUE);
  // Whole percents: silence and steady sound then cause no recomposition.
  return Math.round(Math.min(1, Math.max(0, 1 - decibels / FLOOR_DB)) * 100) / 100;
};

/** Reports how loud a stream is, 0..1, once per frame. */
export const followAudioLevel = (stream: MediaStream, onLevel: (level: number) => void): (() => void) => {
  if (typeof AudioContext === "undefined") return () => {};
  context ??= new AudioContext();
  users++;
  void context.resume().catch(() => {});
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const measure = () => {
    analyser.getFloatTimeDomainData(samples);
    onLevel(toLevel(samples));
    frame = requestAnimationFrame(measure);
  };
  let frame = requestAnimationFrame(measure);
  return () => {
    cancelAnimationFrame(frame);
    source.disconnect();
    if (--users) return;
    void context?.close().catch(() => {});
    context = null;
  };
};
