import type { MediaCapture } from "../video/playback/media-capture.ts";

const BUFFER_SAMPLES = 4096;
/** Speech needs no more than this, and WAV is large enough as it is. */
const TARGET_RATE = 16_000;
const HEADER_BYTES = 44;

const wavHeader = (dataBytes: number, rate: number): ArrayBuffer => {
  const view = new DataView(new ArrayBuffer(HEADER_BYTES));
  const word = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true);
  word(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // plain samples
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, "data");
  view.setUint32(40, dataBytes, true);
  return view.buffer as ArrayBuffer;
};

/** Every `step` samples become one: their average. */
const toShorts = (samples: Float32Array, step: number): Int16Array<ArrayBuffer> => {
  const out = new Int16Array(Math.floor(samples.length / step));
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (let j = 0; j < step; j++) sum += samples[i * step + j];
    out[i] = Math.max(-1, Math.min(1, sum / step)) * 0x7fff;
  }
  return out;
};

export const wavFile = (parts: Int16Array<ArrayBuffer>[], rate: number): Blob => {
  const bytes = parts.reduce((sum, part) => sum + part.byteLength, 0);
  return new Blob([wavHeader(bytes, rate), ...parts], { type: "audio/wav" });
};

/** Recording for browsers without MediaRecorder. The old ScriptProcessorNode, because those lack the new way as well. */
export const captureAsWav = (stream: MediaStream): MediaCapture => {
  const context = new AudioContext();
  void context.resume().catch(() => {});
  const source = context.createMediaStreamSource(stream);
  const processor = context.createScriptProcessor(BUFFER_SAMPLES, 1, 1);
  const step = Math.max(1, Math.floor(context.sampleRate / TARGET_RATE));
  const parts: Int16Array<ArrayBuffer>[] = [];
  let isPaused = false;
  processor.onaudioprocess = ({ inputBuffer }) => {
    if (!isPaused) parts.push(toShorts(inputBuffer.getChannelData(0), step));
  };
  source.connect(processor);
  // It only runs while connected. The output stays silent, because nothing is written to it.
  processor.connect(context.destination);
  const end = () => {
    processor.onaudioprocess = null;
    processor.disconnect();
    source.disconnect();
    void context.close().catch(() => {});
  };
  return {
    pause: () => { isPaused = true; },
    resume: () => { isPaused = false; },
    stop: async () => {
      end();
      if (!parts.length) return new Blob([]);
      return wavFile(parts, context.sampleRate / step);
    },
    cancel: end,
  };
};
