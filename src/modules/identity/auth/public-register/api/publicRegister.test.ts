import { beforeEach, describe, expect, it, vi } from "vitest";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/services/api/api", () => ({ default: { post } }));

import { registerPublicAccount, type PublicRegisterPayload } from "./publicRegister";

const payload: PublicRegisterPayload = {
  username: "new-user",
  email: "new@example.test",
  password: "Password1",
  confirmPassword: "Password1",
  turnstileToken: "turnstile-token",
};

describe("public registration API", () => {
  beforeEach(() => post.mockReset());

  it("posts the registration payload through the shared API client and accepts 201 { ok: true }", async () => {
    post.mockResolvedValue({ status: 201, data: { ok: true } });

    await expect(registerPublicAccount(payload)).resolves.toBeUndefined();

    expect(post).toHaveBeenCalledWith("/auth/public-register", payload);
  });

  it("does not return tokens or user data even if the response includes extra fields", async () => {
    post.mockResolvedValue({
      status: 201,
      data: { ok: true, token: "jwt-token", user: { id: "user-1", role: "user" } },
    });

    await expect(registerPublicAccount(payload)).resolves.toBeUndefined();
  });

  it("rejects unexpected statuses or response bodies", async () => {
    post.mockResolvedValueOnce({ status: 200, data: { ok: true } });
    await expect(registerPublicAccount(payload)).rejects.toThrow(
      "Unexpected public registration response"
    );

    post.mockResolvedValueOnce({ status: 201, data: { ok: false } });
    await expect(registerPublicAccount(payload)).rejects.toThrow(
      "Unexpected public registration response"
    );

    post.mockResolvedValueOnce({ status: 201, data: {} });
    await expect(registerPublicAccount(payload)).rejects.toThrow(
      "Unexpected public registration response"
    );
  });
});
