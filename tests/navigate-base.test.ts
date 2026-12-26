import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  // Read once, when the module starts.
  vi.stubEnv("BASE_URL", "/shop/");
});
afterEach(() => vi.unstubAllEnvs());

it("navigate() stays in the folder that the app is in", async () => {
  const { renderWithRouter } = await import("../src/testing/index.ts");
  const { router, dispose } = renderWithRouter(() => {}, { url: "/shop/", i18n: { locales: ["en", "de"] } });
  const go = (url: string) => {
    router.navigate(url);
    return location.pathname + location.search;
  };
  expect(go("/products")).toBe("/shop/products");
  expect(go("/shop/orders?tab=late")).toBe("/shop/orders?tab=late");
  expect(go("/de/products")).toBe("/shop/de/products");
  expect(go(router.href("/orders", "de"))).toBe("/shop/de/orders");
  expect(go("?tab=all")).toBe("/shop/de/orders?tab=all");
  dispose();
});
