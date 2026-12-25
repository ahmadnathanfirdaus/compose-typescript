/**
 * What to ask a MediaRecorder for, best first. AAC and H.264 in MP4 play in every browser, so they come before WebM,
 * which older Safari cannot play. Codecs are spelled out: a bare "audio/mp4" can also mean Opus inside MP4, which
 * plays in fewer places. The bare names at the end are for Safari versions that do not know the longer ones.
 */
const AUDIO_TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"];
const VIDEO_TYPES = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/mp4", "video/webm",
];

/** null when this browser cannot record that at all. */
export const bestRecordingType = (kind: "audio" | "video"): string | null => {
  if (typeof MediaRecorder === "undefined") return null;
  return (kind === "audio" ? AUDIO_TYPES : VIDEO_TYPES).find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
};

/** "audio/webm;codecs=opus" becomes "audio/webm", which is what servers check. */
export const plainType = (type: string): string => type.split(";")[0].trim().toLowerCase();

const EXTENSIONS: Record<string, string> = {
  "audio/mp4": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/wav": "wav", "video/mp4": "mp4", "video/webm": "webm",
};
export const recordingFile = (blob: Blob, name: string): File => {
  const type = plainType(blob.type);
  return new File([blob], `${name}.${EXTENSIONS[type] ?? "bin"}`, { type });
};
