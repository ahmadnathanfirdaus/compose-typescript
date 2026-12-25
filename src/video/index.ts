/** Video: playing, checking files before an upload, and recording. For one plain <video>, Video from compose-typescript is enough. */
export { VideoPlayer, type VideoPlayerProps } from "./video-player.ts";
export { VideoSurface, type VideoCaptions, type VideoSurfaceProps } from "./video-surface.ts";
export { rememberPlayerState, type CaptionTrack, type PlayerState, type VideoSize } from "./player-state.ts";
export type { PlaybackOptions } from "./playback/playback-state.ts";
export type { PlaybackError, PlaybackErrorKind } from "./playback/playback-error.ts";
export { VideoPlayerDefaults, type VideoPlayerLabels } from "./labels.ts";
export type { StreamAdapter, VideoSource } from "./video-source.ts";
export type { PreviewPicture, SeekPreviews, SpritePreviews, VttPreviews } from "./seek-previews.ts";
export { AutoplayWhenVisible, type AutoplayWhenVisibleProps } from "./autoplay-when-visible.ts";
export { MediaSessionControls, type MediaInfo, type MediaSessionProps } from "./playback/media-session.ts";
export { SeekBar, type SeekBarColors, type SeekBarProps } from "./playback/seek-bar.ts";
export { formatMediaTime } from "./playback/media-time.ts";

export { checkVideo, readVideoInfo, type VideoCheck, type VideoInfo, type VideoLimits, type VideoProblem } from "./video-file.ts";
export { captureFrame, type CaptureFrameOptions } from "./capture-frame.ts";
export { VideoFileError, type VideoFileErrorKind } from "./open-video.ts";
export { rememberVideoRecorder, type VideoRecorderOptions, type VideoRecorderState, type VideoRecording } from "./video-recorder.ts";
export type { RecordingOptions, RecordingStatus } from "./playback/recording-state.ts";
