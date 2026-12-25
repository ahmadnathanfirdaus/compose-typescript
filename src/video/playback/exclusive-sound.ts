interface Speaker {
  pause(): void;
}
let speaking: Speaker | null = null;

/** Only one player is heard at a time: the last one that started with sound. Audio and video share this. */
export const claimSound = (speaker: Speaker): void => {
  if (speaking === speaker) return;
  const before = speaking;
  speaking = speaker;
  before?.pause();
};
export const releaseSound = (speaker: Speaker): void => {
  if (speaking === speaker) speaking = null;
};
/** Before recording, so the recording does not contain what the page plays. */
export const silencePlayback = (): void => speaking?.pause();
