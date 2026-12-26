/** Video: the state of a player, checking files before an upload, and recording. For one plain <video>, Video from compose-typescript is enough. */
export { VideoSurface, type VideoCaptions, type VideoSurfaceProps } from "./video-surface.ts";
export { rememberPlayerState, type CaptionTrack, type PlayerState, type VideoSize } from "./player-state.ts";
export type { PlaybackOptions, PlaybackState } from "./playback/playback-state.ts";
export type { PlaybackError, PlaybackErrorKind } from "./playback/playback-error.ts";
export type { StreamAdapter, VideoSource } from "./video-source.ts";
export { AutoplayWhenVisible, type AutoplayWhenVisibleProps } from "./autoplay-when-visible.ts";
export { MediaSessionControls, type MediaInfo, type MediaSessionProps } from "./playback/media-session.ts";
export { formatMediaTime } from "./playback/media-time.ts";
/** For a seek bar of your own: the mouse, fingers, and the keyboard. */
export { seekable, SEEK_STEP_MILLIS } from "./playback/seekable.ts";

export { checkVideo, readVideoInfo, type VideoCheck, type VideoInfo, type VideoLimits, type VideoProblem } from "./video-file.ts";
export { captureFrame, type CaptureFrameOptions } from "./capture-frame.ts";
export { VideoFileError, type VideoFileErrorKind } from "./open-video.ts";
export { rememberVideoRecorder, type VideoRecorderOptions, type VideoRecorderState, type VideoRecording } from "./video-recorder.ts";
export type { RecordingOptions, RecordingStatus } from "./playback/recording-state.ts";
