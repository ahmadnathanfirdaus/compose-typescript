import { remember } from "../runtime/remember.ts";
import { PlaybackState, type PlaybackOptions } from "../video/playback/playback-state.ts";

export type AudioPlayerState = PlaybackState;

/** Controls one AudioPlayer and tells how it is doing. Only needed when something else has to control it too. */
export const rememberAudioPlayerState = (options: PlaybackOptions = {}): AudioPlayerState => remember(() => new PlaybackState(options));
