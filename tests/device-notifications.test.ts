import { afterEach, describe, expect, it, vi } from "vitest";
import { rememberNotifications, type NotificationsState } from "../src/device/index.ts";
import { createFakeNotifications, type FakeNotificationsOptions } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, settle, show } from "./device-screen.ts";

afterEach(() => {
  cleanUp();
  vi.restoreAllMocks();
});

let notifications!: NotificationsState;
const open = async (options?: FakeNotificationsOptions) => {
  const fake = createFakeNotifications(options);
  await show(() => { notifications = rememberNotifications(); });
  return fake;
};

describe("rememberNotifications", () => {
  it("does not ask by itself, and shows only once allowed", async () => {
    const permissions = createFakePermissions();
    const fake = await open({ permissions });
    expect([await notifications.show({ title: "Hello" }), notifications.error?.kind, permissions.asked]).toEqual([false, "denied", []]);
    await notifications.permission.request();
    expect([await notifications.show({ title: "Hello", body: "Body" }), notifications.error]).toEqual([true, null]);
    expect(fake.shown).toEqual([{ title: "Hello", body: "Body", tag: undefined, via: "page" }]);
  });

  it.each([false, true])("a click brings the tab to the front, through a service worker: %s", async (serviceWorker) => {
    const fake = await open({ serviceWorker, needsServiceWorker: serviceWorker });
    const [focus, onClick] = [vi.spyOn(window, "focus").mockImplementation(() => {}), vi.fn()];
    await notifications.show({ title: "Message", onClick });
    expect(fake.shown[0].via).toBe(serviceWorker ? "worker" : "page");
    fake.click("Message");
    expect([focus.mock.calls.length, onClick.mock.calls.length, fake.shown]).toEqual([1, 1, []]);
  });

  it("replaces and closes by tag", async () => {
    for (const serviceWorker of [false, true]) {
      const fake = await open({ serviceWorker });
      await notifications.show({ title: "1 message", tag: "chat" });
      await notifications.show({ title: "2 messages", tag: "chat" });
      expect(fake.shown.map((s) => s.title)).toEqual(["2 messages"]);
      await notifications.close("chat");
      expect(fake.shown).toEqual([]);
      cleanUp();
    }
  });

  it("explains Android without a service worker, and browsers without notifications", async () => {
    await open({ needsServiceWorker: true });
    expect([await notifications.show({ title: "x" }), notifications.error?.kind]).toEqual([false, "unsupported"]);
    cleanUp();
    createFakePermissions({ notifications: "unsupported" });
    await show(() => { notifications = rememberNotifications(); });
    await settle();
    expect([notifications.isSupported, notifications.unsupportedReason?.kind, await notifications.show({ title: "x" })]).toEqual([false, "unsupported", false]);
  });
});
