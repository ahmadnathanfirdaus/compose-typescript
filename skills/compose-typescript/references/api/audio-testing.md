# compose-typescript/audio/testing

## Functions, classes, and constants

```text
createFakeAudioDecoder(samples?: readonly number[] | "unreadable")
createFakeSoundOutput(): FakeSoundOutput
```

## Types

```text
type FakeSoundOutput: played: { volume: number; rate: number }[]; state: "none" | "suspended" | "running" | "closed"
```

Also here, and described in `compose-typescript/permissions/testing`: restoreBrowser

Also here, and described in `compose-typescript/video/testing`: FakeMediaInfo, FakePlayback, FakePlaybackOptions, FakeRecorder, FakeRecorderOptions, createFakePlayback, createFakeRecorder
