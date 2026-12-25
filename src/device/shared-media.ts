export interface OpenMedia {
  stream: MediaStream;
  /** Stops the device once nobody uses it anymore. */
  close(): void;
}
interface Shared {
  master: MediaStream;
  users: number;
}
const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());
const open = new Map<string, Promise<Shared>>();

const isLive = (stream: MediaStream) => stream.getTracks().some((track) => track.readyState === "live");

/**
 * Opens a camera or microphone. The same request from another composable gets a copy of the running stream:
 * asking again would show a second question, and on iPhone it silences the first stream.
 */
export const openMedia = async (constraints: MediaStreamConstraints): Promise<OpenMedia> => {
  const id = JSON.stringify(constraints);
  let pending = open.get(id);
  // A stream that ended by itself (unplugged, permission taken back) is of no use to anyone.
  if (pending && !isLive((await pending).master)) pending = undefined;
  if (!pending) {
    pending = navigator.mediaDevices.getUserMedia(constraints).then((master) => ({ master, users: 0 }));
    open.set(id, pending);
    pending.catch(() => {
      if (open.get(id) === pending) open.delete(id);
    });
  }
  const current = pending;
  const shared = await current;
  const stream = shared.users++ ? shared.master.clone() : shared.master;
  // A copy takes over "muted" from the original.
  if (stream !== shared.master) stream.getTracks().forEach((track) => (track.enabled = true));

  let closed = false;
  return {
    stream,
    close: () => {
      if (closed) return;
      closed = true;
      if (stream !== shared.master) stopTracks(stream);
      if (--shared.users) return;
      stopTracks(shared.master);
      if (open.get(id) === current) open.delete(id);
    },
  };
};
