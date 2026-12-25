/** Fakes for tests of apps that play or record video. Put everything back with restoreBrowser() in afterEach(). */
export { restoreBrowser } from "../permissions/testing.ts";
export { createFakePlayback, type FakeMediaInfo, type FakePlayback, type FakePlaybackOptions } from "./playback/fakes/media-playback.ts";
export { createFakeRecorder, type FakeRecorder, type FakeRecorderOptions } from "./playback/fakes/media-recorder.ts";
