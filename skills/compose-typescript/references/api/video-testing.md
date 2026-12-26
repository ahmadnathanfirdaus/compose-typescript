# compose-typescript/video/testing

## Functions, classes, and constants

```text
createFakePlayback(options?): FakePlayback
createFakePlayback options: infoOf?: (src: string, file: Blob | null) => FakeMediaInfo | "unplayable"; blocksSound?: boolean; canPlayType?: (type: string) => boolean; hasFixedVolume?: boolean
createFakeRecorder(options?: { types?: string[]; content?: BlobPart }): FakeRecorder
```

## Types

```text
type FakeMediaInfo: durationMs?: number; width?: number; height?: number
type FakePlayback: readonly playing: HTMLMediaElement[]; load(element: HTMLMediaElement): Promise<void>; advance(element: HTMLMediaElement, millis: number): void; setStalled(element: HTMLMediaElement, stalled: boolean): void; setBuffered(element: HTMLMediaElement, millis: number): void
type FakePlayback: fail(element: HTMLMediaElement, kind: "network" | "decode" | "unsupported"): void; setBlocksSound(blocks: boolean): void
type FakeRecorder: recorders: { state: "inactive" | "recording" | "paused"; mimeType: string }[]
type FakeRecorderOptions: types?: string[]; content?: BlobPart
```

Types of options that are written out above: FakePlaybackOptions

Also here, and described in `compose-typescript/permissions/testing`: restoreBrowser
