// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

vi.mock("@/modules/identity/auth/api/sessionAuth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/identity/auth/api/sessionAuth")>();
  return { ...actual, sessionAuthTransport: { refresh } };
});
vi.mock("@/modules/identity/activity/api/appDailyActivity", () => ({
  notifyAppDailyActivity: vi.fn(),
}));

import { SessionAuthError } from "@/modules/identity/auth/api/sessionAuth";
import { useAuthStore } from "@/modules/identity/auth";
import router from "./index";

describe("/profile/:userId route access", () => {
  beforeEach(async () => {
    vi.stubGlobal("localStorage", createMemoryStorage());
    vi.stubGlobal("sessionStorage", createMemoryStorage());
    localStorage.clear();
    sessionStorage.clear();
    refresh.mockReset();
    refresh.mockRejectedValue(new SessionAuthError("Unauthenticated", "unauthenticated", 401));
    setActivePinia(createPinia());
    await router.push("/login");
  });

  it("registers a profile route that requires authentication without a role minimum", () => {
    const route = router.getRoutes().find(({ name }) => name === "PublicUserProfile");
    expect(route?.path).toBe("/profile/:userId");
    expect(route?.meta.requiresAuth).toBe(true);
    expect(route?.meta.requiresRole).toBeUndefined();
  });

  it("redirects anonymous users and permits every authenticated role", async () => {
    await router.push("/profile/user-a");
    expect(router.currentRoute.value.name).toBe("Login");

    for (const role of ["user", "collaborator", "riffvalley", "superadmin"] as const) {
      const authStore = useAuthStore();
      authStore.$patch({
        token: "test-token",
        userId: "viewer-a",
        role,
        authStatus: "authenticated",
      });
      await router.push({ name: "PublicUserProfile", params: { userId: "user-a" } });
      expect(router.currentRoute.value.name).toBe("PublicUserProfile");
    }
  });
});
