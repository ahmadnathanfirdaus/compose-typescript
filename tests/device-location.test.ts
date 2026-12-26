import { afterEach, describe, expect, it } from "vitest";
import { Text } from "../src/ui/index.ts";
import { rememberLocation, type LocationState } from "../src/device/index.ts";
import { createFakeLocation } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, leave, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

let here!: LocationState;
const open = () => show(() => {
  here = rememberLocation();
  Text(`${here.location?.latitude}`);
});

describe("rememberLocation", () => {
  it("asks once, and only when told to", async () => {
    const permissions = createFakePermissions();
    createFakeLocation({ permissions, place: { latitude: 1, longitude: 2, accuracyMeters: 5 } });
    const box = await open();
    expect([permissions.asked, here.isSupported, here.isLocating]).toEqual([[], true, false]);
    const locating = here.locate();
    expect(here.isLocating).toBe(true);
    expect(await locating).toMatchObject({ latitude: 1, longitude: 2, accuracyMeters: 5, headingDegrees: null });
    await settle();
    expect([box.textContent, here.isLocating]).toEqual(["1", false]);
  });

  it("follows until told to stop, or until the composable leaves", async () => {
    const fake = createFakeLocation();
    const box = await open();
    here.follow();
    here.follow();
    expect([fake.watchCount, here.isLocating]).toEqual([1, true]);
    await settle();
    fake.moveTo({ latitude: 3, longitude: 4 });
    await settle();
    expect(box.textContent).toBe("3");
    here.unfollow();
    expect([fake.watchCount, here.isFollowing]).toEqual([0, false]);
    here.follow();
    leave();
    expect(fake.watchCount).toBe(0);
  });

  it("shares one watch between composables", async () => {
    const fake = createFakeLocation();
    const states: LocationState[] = [];
    await show(() => {
      states[0] = rememberLocation();
      states[1] = rememberLocation();
    });
    for (const s of states) s.follow();
    await settle();
    expect(fake.watchCount).toBe(1);
    states[0].unfollow();
    fake.moveTo({ latitude: 7, longitude: 0 });
    expect([fake.watchCount, states[1].location?.latitude]).toEqual([1, 7]);
  });

  it("keeps following after a timeout, but not after a refusal", async () => {
    const permissions = createFakePermissions();
    const fake = createFakeLocation({ permissions });
    await open();
    here.follow();
    await settle();
    fake.fail("timeout");
    expect([here.error?.kind, here.isFollowing]).toEqual(["timeout", true]);
    expect([await here.locate(), here.error?.kind]).toEqual([null, "timeout"]);
    fake.fail("not-found");
    expect(here.error?.kind).toBe("not-found");
    fake.moveTo({ latitude: 0, longitude: 0 });
    expect(here.error).toBeNull();
    here.unfollow();
    permissions.set("geolocation", "denied");
    here.follow();
    await settle();
    expect([here.error?.kind, here.isFollowing, fake.watchCount]).toEqual(["denied", false, 0]);
  });
});
