# compose-typescript/audio

## Composables that return a value

```text
rememberAudioPlayerState(options?): PlaybackState
rememberAudioPlayerState options: startAtMs?: number; rememberPositionAs?: string; volume?: number; muted?: boolean; rate?: number; exclusiveSound?: boolean
rememberAudioRecorder(options?): AudioRecorderState
rememberAudioRecorder options: bitsPerSecond?: number; waveformBars?: number; maxDurationMs?: number; fileName?: string; deviceId?: string; voiceProcessing?: boolean
rememberPlaylistState(tracks: readonly AudioTrack[], options?: { startIndex?: number; repeat?: "all" | "off" | "one" }): PlaylistState
rememberSoundEffects(sounds: Record<Name, string>, options?: { volume?: number; enabled?: boolean }): SoundEffectsState<Name>
```

## Functions, classes, and constants

```text
AudioRecorderState = class (options, microphone: MicrophoneState)
AudioRecorderState options: bitsPerSecond?: number; waveformBars?: number; maxDurationMs?: number; fileName?: string; deviceId?: string; voiceProcessing?: boolean
AudioRecorderState: microphone, isSupported, level, recentLevels, status, isRecording, isPaused, elapsedMs, remainingMs, result, error
AudioRecorderState.start(): Promise<boolean>
AudioRecorderState.pause()
AudioRecorderState.resume()
AudioRecorderState.finish(): Promise<AudioRecording | null>
AudioRecorderState.cancel()
PlaylistState = class (tracks: readonly AudioTrack[], options: { startIndex?: number; repeat?: "all" | "off" | "one" })
PlaylistState: tracks, current, repeat, isShuffled, hasNext, hasPrevious
PlaylistState.select(id: AudioTrack["id"])
PlaylistState.next(): boolean
PlaylistState.previous(): boolean
PlaylistState.setRepeat(mode: "all" | "off" | "one")
PlaylistState.cycleRepeat()
PlaylistState.setShuffled(on: boolean)
PlaylistState.setTracks(tracks: readonly AudioTrack[])
SoundEffectsState = class (sounds: Record<Name, string>, options: { volume?: number; enabled?: boolean })
SoundEffectsState: isReady, isEnabled, volume
SoundEffectsState.setEnabled(enabled: boolean)
SoundEffectsState.setVolume(volume: number)
SoundEffectsState.play(name: Name, options?: { volume?: number; rate?: number })
SoundEffectsState.load(): () => void
computeWaveform(file: Blob, options?: { bars?: number; signal?: AbortSignal }): Promise<number[]>
```

## Types

```text
type AudioPlayerState = PlaybackState
type AudioRecording: file: File; durationMs: number; waveform: number[]
type AudioTrack: id: string | number; src: string; title: string; artist?: string; album?: string; artwork?: string; durationMs?: number | null; waveform?: readonly number[]
type PlaySoundOptions: volume?: number; rate?: number
type PlaylistOptions: startIndex?: number; repeat?: "all" | "off" | "one"
type RepeatMode = "off" | "all" | "one"
type SoundEffectsOptions: volume?: number; enabled?: boolean
type WaveformOptions: bars?: number; signal?: AbortSignal
```

Types of options that are written out above: AudioRecorderOptions

Also here, and described in `compose-typescript/video`: MediaInfo, MediaSessionControls, MediaSessionProps, PlaybackError, PlaybackErrorKind, PlaybackOptions, RecordingOptions, RecordingStatus, formatMediaTime
