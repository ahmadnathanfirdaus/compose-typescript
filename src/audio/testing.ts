/** Fakes for tests of apps that play or record audio. Put everything back with restoreBrowser() in afterEach(). */
export { restoreBrowser } from "../permissions/testing.ts";
export { createFakePlayback, type FakeMediaInfo, type FakePlayback, type FakePlaybackOptions } from "../video/playback/fakes/media-playback.ts";
export { createFakeRecorder, type FakeRecorder, type FakeRecorderOptions } from "../video/playback/fakes/media-recorder.ts";
export { createFakeAudioDecoder, createFakeSoundOutput, type FakeSoundOutput } from "./fake-sound.ts";
