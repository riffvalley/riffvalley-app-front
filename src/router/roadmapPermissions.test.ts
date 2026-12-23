// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import router from "./index";
import { useAuthStore } from "@/modules/identity/auth";

describe("Roadmap route permissions", () => {
  beforeEach(async () => {
    setActivePinia(createPinia());
    await router.push("/login");
  });

  function navigate(role: "user" | "collaborator" | "riffvalley" | "superadmin" | null) {
    const auth = useAuthStore();
    auth.$patch({
      authStatus: role ? "authenticated" : "anonymous",
      token: role ? "token" : null,
      userId: role ? `roadmap-${role}` : null,
      role,
    });
    return router.push("/versions/roadmap");
  }

  it("registers the superadmin-only Roadmap route under Versiones", () => {
    const route = router.getRoutes().find((record) => record.name === "versions-roadmap");
    expect(route?.path).toBe("/versions/roadmap");
    expect(route?.meta).toMatchObject({
      requiresAuth: true,
      requiresRole: "superadmin",
    });
  });

  it("redirects anonymous visitors to Login and lower roles to Forbidden", async () => {
    await navigate(null);
    expect(router.currentRoute.value.name).toBe("Login");

    for (const role of ["user", "collaborator", "riffvalley"] as const) {
      await navigate(role);
      expect(router.currentRoute.value.name).toBe("Forbidden");
    }
  });

  it("allows superadmin to open Roadmap", async () => {
    await navigate("superadmin");
    expect(router.currentRoute.value.name).toBe("versions-roadmap");
  });
});
