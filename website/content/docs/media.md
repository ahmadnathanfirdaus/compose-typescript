---
title: Video and audio
description: Players that work before JavaScript has loaded, and recording from the camera and the microphone.
---
Video is in `compose-typescript/video` and audio in `compose-typescript/audio`. All times are in milliseconds.

## Play

[VideoPlayer](ui:/components/video-player) and [AudioPlayer](ui:/components/audio-player) of Compose UI have controls of their own. The exported HTML has the plain player of the browser, which is replaced when the page comes to life.

```ts
const Film = () => {
  VideoPlayer({
    sources: [{ src: "/film.webm", type: "video/webm" }, { src: "/film.mp4", type: "video/mp4" }],
    poster: "/film.jpg",
    width: 1920,
    height: 1080,
    captions: [{ src: "/film.en.vtt", srclang: "en", label: "English" }],
    contentDescription: "How the harbor was built",
  });
};
```

Give a `poster`: iPhones show nothing without it until someone presses play. Give the size as well, so the page does not jump.

`rememberPlayerState()` controls the video from outside and tells the position. With `rememberPositionAs` it continues where the person stopped, on this device.

Browsers only start a video by themselves when it is silent. `autoplayWhenVisible` does that while the video is in view, and not for people who asked for less motion or less data.

### Short sounds

`rememberSoundEffects()` loads sounds ahead, so they come without a delay.

```ts
const SendButton = (send: () => void) => {
  const sounds = rememberSoundEffects({ sent: "/sounds/sent.mp3" });
  Button({ onClick: () => { send(); sounds.play("sent"); } }, () => Text("Send"));
};
```

### Streams

Safari plays HLS streams itself. Other browsers need a library such as hls.js. The framework does not bring one; you pass a small `streamAdapter` that loads it. The comment in `src/video/video-source.ts` has one that is ready to copy.

## Many players

Starting one with sound pauses the other. For lists with many videos, set `preload: "none"`. A compact `AudioPlayer` with `durationMs` and `waveform` needs nothing from the file until someone presses play.

`rememberPlaylistState()` plays several tracks in a row, with repeat and shuffle. `mediaInfo` puts the title on the lock screen.

## Record

```ts
const VoiceMessage = (send: (file: File, waveform: readonly number[]) => void) => {
  const recorder = rememberAudioRecorder({ maxDurationMs: 5 * 60_000 });
  const finish = async () => {
    const recording = await recorder.finish();
    if (recording) send(recording.file, recording.waveform);
  };
  if (recorder.isRecording) {
    Text(formatMediaTime(recorder.elapsedMs));
    Button({ onClick: () => void finish() }, () => Text("Send"));
    Button({ variant: "text", onClick: recorder.cancel }, () => Text("Delete"));
  } else {
    Button({ onClick: () => void recorder.start() }, () => Text("Record"));
  }
  if (recorder.error) Text(recorder.error.message);
};
```

`rememberVideoRecorder()` works the same way and shows its picture through `CameraPreview`. The camera and the microphone are released when the recording ends or the composable leaves. A recording that was not finished is dropped.

Browsers record in different formats. In a test, files that Chromium had recorded played in the engine of Safari. The other direction has not been checked yet, so try it on the devices that matter to you.

## Check before uploading

`checkVideo()` looks at type and size first and at the length after that. `captureFrame()` takes a picture from a video for its poster, and avoids a frame that is just black.
