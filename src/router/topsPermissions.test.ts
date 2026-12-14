// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import router from "./index";
import { useAuthStore } from "@/modules/identity/auth";

describe("Tops management route permissions", () => {
  beforeEach(async () => {
    setActivePinia(createPinia());
    await router.push("/login");
  });

  it("registers the administrative path with the Riff Valley minimum role", () => {
    const route = router.getRoutes().find(({ name }) => name === "TopsManagement");
    expect(route?.path).toBe("/tops");
    expect(route?.meta).toMatchObject({ requiresAuth: true, requiresRole: "riffvalley" });
  });

  it("redirects direct access for anonymous and lower-role users and allows Riff Valley and above", async () => {
    const auth = useAuthStore();
    auth.$patch({ authStatus: "anonymous", role: null, userId: null, token: null });
    await router.push("/tops");
    expect(router.currentRoute.value.name).toBe("Login");

    for (const role of ["user", "collaborator"] as const) {
      auth.$patch({ authStatus: "authenticated", role, userId: `reader-${role}`, token: "token" });
      await router.push("/tops");
      expect(router.currentRoute.value.name).toBe("Forbidden");
    }

    for (const role of ["riffvalley", "superadmin"] as const) {
      auth.$patch({ authStatus: "authenticated", role, userId: `editor-${role}`, token: "token" });
      await router.push("/tops");
      expect(router.currentRoute.value.name).toBe("TopsManagement");
    }
  });

  it("leaves Tops when Identity marks the current session expired", async () => {
    const auth = useAuthStore();
    auth.$patch({
      authStatus: "authenticated",
      role: "riffvalley",
      userId: "editor-1",
      token: "token",
    });
    await router.push("/tops");
    expect(router.currentRoute.value.name).toBe("TopsManagement");

    auth.$patch({ authStatus: "anonymous", role: null, userId: null, token: null });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(router.currentRoute.value.name).toBe("Login");
  });
});
