import { afterEach, describe, expect, it } from "vitest";
import { mutableStateOf } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import {
  rememberDeviceMotion, rememberDeviceOrientation, type DeviceMotionState, type DeviceOrientationState,
} from "../src/device/index.ts";
import { createFakeSensors } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, leave, nextFrame, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

describe("rememberDeviceMotion", () => {
  let motion!: DeviceMotionState;

  it("passes on one reading per frame, the latest", async () => {
    createFakePermissions();
    const fake = createFakeSensors();
    let runs = 0;
    await show(() => {
      motion = rememberDeviceMotion();
      Text(`${motion.reading?.acceleration?.x}`);
      runs++;
    });
    await settle();
    const before = runs;
    for (let x = 1; x <= 20; x++) fake.move({ acceleration: { x, y: 0, z: 0 } });
    expect(motion.reading).toBeNull();
    await nextFrame();
    expect([motion.reading?.acceleration?.x, motion.reading?.rotationRate, runs - before]).toEqual([20, null, 1]);
  });

  it("ignores the empty event of computers, pauses, and stops with the composable", async () => {
    createFakePermissions();
    const fake = createFakeSensors();
    const enabled = mutableStateOf(true);
    await show(() => { motion = rememberDeviceMotion(enabled.value); });
    await settle();
    fake.move({});
    await nextFrame();
    expect(motion.reading).toBeNull();
    enabled.value = false;
    await settle();
    fake.move({ acceleration: { x: 1, y: 1, z: 1 } });
    await nextFrame();
    expect(motion.reading).toBeNull();
    enabled.value = true;
    await settle();
    fake.move({ acceleration: { x: 1, y: 1, z: 1 } });
    leave();
    await nextFrame();
    expect(motion.reading).toBeNull();
  });

  it("on iPhone waits for permission from a click", async () => {
    const permissions = createFakePermissions({ motion: "prompt" }, { unknownNames: ["motion"] });
    const fake = createFakeSensors();
    await show(() => { motion = rememberDeviceMotion(); });
    fake.move({ rotationRate: { x: 1, y: 2, z: 3 } });
    await nextFrame();
    expect([motion.reading, motion.permission.status, permissions.asked]).toEqual([null, "prompt", []]);
    await motion.permission.request();
    await settle();
    fake.move({ rotationRate: { x: 1, y: 2, z: 3 } });
    await nextFrame();
    expect(motion.reading?.rotationRate).toEqual({ x: 1, y: 2, z: 3 });
  });
});

describe("rememberDeviceOrientation", () => {
  let held!: DeviceOrientationState;
  const open = async () => {
    createFakePermissions();
    const fake = createFakeSensors();
    await show(() => { held = rememberDeviceOrientation(); });
    await settle();
    return fake;
  };

  it("gives angles, and the compass of an iPhone", async () => {
    const fake = await open();
    fake.turn({ alpha: 10, beta: 20, gamma: 30 });
    await nextFrame();
    expect(held.reading).toEqual({ alpha: 10, beta: 20, gamma: 30, headingDegrees: null });
    fake.turn({ alpha: 10, beta: 20, gamma: 30, headingDegrees: 90 });
    await nextFrame();
    expect(held.reading?.headingDegrees).toBe(90);
  });

  it("takes the compass of Android from its own event", async () => {
    const fake = await open();
    window.dispatchEvent(Object.assign(new Event("deviceorientationabsolute"), { alpha: 270 }));
    fake.turn({ alpha: 1, beta: 0, gamma: 0 });
    await nextFrame();
    expect(held.reading).toMatchObject({ alpha: 1, headingDegrees: 90 });
  });
});
