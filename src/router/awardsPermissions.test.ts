// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import router from "./index";
import { useAuthStore } from "@/modules/identity/auth";

describe("Awards route permissions", () => {
  beforeEach(async () => {
    setActivePinia(createPinia());
    await router.push("/login");
  });

  it("protects all Awards routes for Riff Valley and above", async () => {
    for (const [path, name] of [
      ["/awards", "AwardsManagement"],
      ["/awards/genre-1", "AwardEditions"],
      ["/awards/genre-1/editions/edition-1", "AwardEdition"],
    ]) {
      const route = router.getRoutes().find((item) => item.name === name);
      expect(route?.meta).toMatchObject({ requiresAuth: true, requiresRole: "riffvalley" });
      const auth = useAuthStore();
      auth.$patch({ authStatus: "anonymous", role: null, userId: null, token: null });
      await router.push(path);
      expect(router.currentRoute.value.name).toBe("Login");
      for (const role of ["user", "collaborator"] as const) {
        auth.$patch({
          authStatus: "authenticated",
          role,
          userId: `reader-${role}`,
          token: "token",
        });
        await router.push(path);
        expect(router.currentRoute.value.name).toBe("Forbidden");
      }
      for (const role of ["riffvalley", "superadmin"] as const) {
        auth.$patch({
          authStatus: "authenticated",
          role,
          userId: `editor-${role}`,
          token: "token",
        });
        await router.push(path);
        expect(router.currentRoute.value.name).toBe(name);
      }
    }
  });
});
