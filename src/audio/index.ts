/** Audio: playing files and playlists, recording, waveforms, and sounds for the interface. */
export { AudioPlayer, type AudioPlayerProps } from "./audio-player.ts";
export { rememberAudioPlayerState, type AudioPlayerState } from "./audio-player-state.ts";
export type { PlaybackOptions } from "../video/playback/playback-state.ts";
export type { PlaybackError, PlaybackErrorKind } from "../video/playback/playback-error.ts";
export { rememberPlaylistState, type AudioTrack, type PlaylistOptions, type PlaylistState, type RepeatMode } from "./playlist-state.ts";
export { AudioPlayerDefaults, type AudioPlayerLabels } from "./labels.ts";
export { MediaSessionControls, type MediaInfo, type MediaSessionProps } from "../video/playback/media-session.ts";
export { SeekBar, type SeekBarColors, type SeekBarProps } from "../video/playback/seek-bar.ts";
export { formatMediaTime } from "../video/playback/media-time.ts";

export { computeWaveform, type WaveformOptions } from "./waveform.ts";
export { Waveform, WaveformBar, type WaveformBarProps, type WaveformProps } from "./waveform-bar.ts";
export { rememberAudioRecorder, type AudioRecorderOptions, type AudioRecorderState, type AudioRecording } from "./audio-recorder.ts";
export type { RecordingOptions, RecordingStatus } from "../video/playback/recording-state.ts";
export { rememberSoundEffects, type PlaySoundOptions, type SoundEffectsOptions, type SoundEffectsState } from "./sound-effects.ts";
