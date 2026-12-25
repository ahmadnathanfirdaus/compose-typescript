/** Lengths of about 60 look good in a chat bubble and take little room in a message. */
const DEFAULT_BARS = 60;
/** Enough to see how loud speech and music are, with a sixth of the memory of normal quality. */
const SAMPLE_RATE = 8000;
/** Safari used to refuse anything below this. */
const SAFE_SAMPLE_RATE = 44_100;
/** Longer work is cut up, so the page keeps reacting. */
const SAMPLES_PER_TURN = 2_000_000;

export interface WaveformOptions {
  /** Default: 60 */
  bars?: number;
  signal?: AbortSignal;
}

/** Louder parts become 1, so a quiet recording is still readable. Two decimals keep it small as JSON. */
const normalize = (levels: number[]): number[] => {
  const loudest = Math.max(...levels);
  return levels.map((level) => (loudest > 0 ? Math.round((level / loudest) * 100) / 100 : 0));
};

/** Another number of bars from existing levels: averages where there are too many, and repeats where there are too few. */
export const resampleLevels = (levels: readonly number[], bars: number): number[] =>
  Array.from({ length: levels.length ? bars : 0 }, (_, i) => {
    const from = Math.floor((i * levels.length) / bars);
    const part = levels.slice(from, Math.max(from + 1, Math.floor(((i + 1) * levels.length) / bars)));
    return part.reduce((a, b) => a + b, 0) / part.length;
  });

export const waveformOfLevels = (levels: readonly number[], bars = DEFAULT_BARS): number[] => normalize(resampleLevels(levels, bars));

const decode = async (bytes: ArrayBuffer): Promise<AudioBuffer> => {
  let context: OfflineAudioContext;
  try {
    context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  } catch {
    context = new OfflineAudioContext(1, 1, SAFE_SAMPLE_RATE);
  }
  // Browsers decode in a thread of their own, and to the rate of the context.
  return context.decodeAudioData(bytes);
};
const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * How loud each part of an audio file is, 0..1. Send it along with the file, so nobody who receives it has to load
 * the whole file for a picture. Rejects when the browser cannot read the file.
 */
export const computeWaveform = async (file: Blob, { bars = DEFAULT_BARS, signal }: WaveformOptions = {}): Promise<number[]> => {
  const bytes = await file.arrayBuffer();
  signal?.throwIfAborted();
  const samples = (await decode(bytes)).getChannelData(0);
  const levels: number[] = [];
  let sinceTurn = 0;
  for (let bar = 0; bar < bars; bar++) {
    signal?.throwIfAborted();
    const [from, to] = [Math.floor((bar * samples.length) / bars), Math.floor(((bar + 1) * samples.length) / bars)];
    let sum = 0;
    for (let i = from; i < to; i++) sum += samples[i] * samples[i];
    levels.push(Math.sqrt(sum / Math.max(1, to - from)));
    sinceTurn += to - from;
    if (sinceTurn > SAMPLES_PER_TURN) {
      sinceTurn = 0;
      await nextTurn();
    }
  }
  return normalize(levels);
};
