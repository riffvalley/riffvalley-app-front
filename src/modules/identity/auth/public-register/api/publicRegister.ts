import api from "@/services/api/api";

export interface PublicRegisterPayload {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  turnstileToken: string;
}

interface PublicRegisterResponse {
  ok?: unknown;
}

export async function registerPublicAccount(payload: PublicRegisterPayload): Promise<void> {
  const response = await api.post<PublicRegisterResponse>("/auth/public-register", payload);
  if (response.status !== 201 || response.data?.ok !== true) {
    throw new Error("Unexpected public registration response");
  }
}
