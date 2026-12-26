/** Audio: the state of a player and of playlists, recording, waveforms, and sounds for the interface. */
export { rememberAudioPlayerState, type AudioPlayerState } from "./audio-player-state.ts";
export type { PlaybackOptions } from "../video/playback/playback-state.ts";
export type { PlaybackError, PlaybackErrorKind } from "../video/playback/playback-error.ts";
export { rememberPlaylistState, type AudioTrack, type PlaylistOptions, type PlaylistState, type RepeatMode } from "./playlist-state.ts";
export { MediaSessionControls, type MediaInfo, type MediaSessionProps } from "../video/playback/media-session.ts";
export { formatMediaTime } from "../video/playback/media-time.ts";

export { computeWaveform, type WaveformOptions } from "./waveform.ts";
export { rememberAudioRecorder, type AudioRecorderOptions, type AudioRecorderState, type AudioRecording } from "./audio-recorder.ts";
export type { RecordingOptions, RecordingStatus } from "../video/playback/recording-state.ts";
export { rememberSoundEffects, type PlaySoundOptions, type SoundEffectsOptions, type SoundEffectsState } from "./sound-effects.ts";

/** Until 0.3.0, what people see is also here. It moved to the design system. */
export {
  /** @deprecated Import it from "compose-typescript/ui/audio". */ AudioPlayer,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ type AudioPlayerProps,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ AudioPlayerDefaults,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ type AudioPlayerLabels,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ SeekBar,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ type SeekBarColors,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ type SeekBarProps,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ Waveform,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ WaveformBar,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ type WaveformBarProps,
  /** @deprecated Import it from "compose-typescript/ui/audio". */ type WaveformProps,
} from "../ui/audio/index.ts";
