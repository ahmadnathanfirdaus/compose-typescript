import type { FakePermissions } from "../../permissions/testing.ts";
import { replaceInBrowser } from "../../permissions/replace-browser.ts";

export interface FakePlace {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
}
export interface FakeLocation {
  /** How many watches run now. */
  readonly watchCount: number;
  /** Tells everyone who follows. */
  moveTo(place: FakePlace): void;
  /** Until the next moveTo(), every question fails this way. */
  fail(kind: "not-found" | "timeout"): void;
}

export const createFakeLocation = (
  { permissions, place = { latitude: -6.2, longitude: 106.8 } }: { permissions?: FakePermissions; place?: FakePlace } = {},
): FakeLocation => {
  interface Watch {
    done: PositionCallback;
    fail: (error: { code: number }) => void;
  }
  const watches = new Map<number, Watch>();
  let [nextId, failure] = [1, null as { code: number } | null];

  const answer = ({ done, fail }: Watch) => {
    if (failure) return fail(failure);
    done({
      timestamp: 0,
      coords: {
        latitude: place.latitude, longitude: place.longitude, accuracy: place.accuracyMeters ?? 10,
        altitude: null, altitudeAccuracy: null, heading: null, speed: null,
      },
    } as GeolocationPosition);
  };
  const askFirst = async (watch: Watch, isWanted = () => true) => {
    await Promise.resolve(); // browsers never answer right away
    const granted = !permissions || (await permissions.ask("geolocation"));
    if (!isWanted()) return;
    if (granted) answer(watch);
    else watch.fail({ code: 1 });
  };

  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(navigator, "geolocation", {
    getCurrentPosition: (done: PositionCallback, fail: Watch["fail"]) => void askFirst({ done, fail }),
    watchPosition: (done: PositionCallback, fail: Watch["fail"]) => {
      const id = nextId++;
      watches.set(id, { done, fail });
      void askFirst({ done, fail }, () => watches.has(id));
      return id;
    },
    clearWatch: (id: number) => void watches.delete(id),
  });

  const answerAll = () => [...watches.values()].forEach(answer);
  return {
    get watchCount() { return watches.size; },
    moveTo: (next) => {
      [place, failure] = [next, null];
      answerAll();
    },
    fail: (kind) => {
      failure = { code: kind === "timeout" ? 3 : 2 };
      answerAll();
    },
  };
};
