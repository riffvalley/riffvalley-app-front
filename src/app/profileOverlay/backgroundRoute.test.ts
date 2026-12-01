import { describe, expect, it } from "vitest";
import type { RouteLocationNormalizedLoaded } from "vue-router";
import { nextBackgroundRoute } from "./backgroundRoute";

const at = (name: string, matched = true) =>
  ({ name, path: `/${name}`, matched: matched ? [{}] : [] }) as unknown as RouteLocationNormalizedLoaded;

describe("nextBackgroundRoute", () => {
  it("keeps the page the profile was opened from underneath it", () => {
    const page = at("DiscList");
    expect(nextBackgroundRoute(at("PublicUserProfile"), page, null)).toBe(page);
  });

  it("keeps the same page underneath when moving from one profile to another", () => {
    const page = at("DiscList");
    expect(nextBackgroundRoute(at("PublicUserProfile"), at("PublicUserProfile"), page)).toBe(page);
  });

  it("shows the profile alone when it was opened directly by URL", () => {
    expect(nextBackgroundRoute(at("PublicUserProfile"), at("Start", false), null)).toBeNull();
  });

  it("drops the background page when leaving the profile", () => {
    expect(nextBackgroundRoute(at("DiscList"), at("PublicUserProfile"), at("DiscList"))).toBeNull();
  });
});
