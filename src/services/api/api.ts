import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import Swal from "sweetalert2";
import SwalService from "@services/swal/SwalService";

declare module "axios" {
  interface AxiosRequestConfig {
    _authRetry?: boolean;
    _authSessionGeneration?: number;
    _authAccessToken?: string | null;
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

interface RefreshFlight {
  generation: number;
  promise: Promise<RenewSessionResult>;
}

type RenewSessionResult = "renewed" | "unauthenticated" | "stale";

export interface ApiAuthSession {
  getSession(): {
    token: string | null;
    isAuthenticated: boolean;
    sessionMode: "renewable" | null;
    generation: number;
  };
  renewSession(generation: number): Promise<RenewSessionResult>;
  clearSessionLocally(): void;
  logout(): Promise<{ revocation: "confirmed" | "already-absent" | "unconfirmed" }>;
  redirectToLogin(): Promise<unknown>;
}

let refreshFlight: RefreshFlight | null = null;
let loginRedirect: Promise<unknown> | null = null;
let authSession: ApiAuthSession | null = null;

export function configureApiAuth(session: ApiAuthSession): void {
  authSession = session;
  refreshFlight = null;
  loginRedirect = null;
}

const PUBLIC_AUTH_ENDPOINTS = [
  "/auth/csrf",
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/public-register",
];

function isSessionEndpoint(url?: string): boolean {
  if (!url) return false;
  const path = url.split("?")[0]?.replace(/\/+$/, "") ?? "";
  return PUBLIC_AUTH_ENDPOINTS.some((endpoint) => path.endsWith(endpoint));
}

function redirectToLoginOnce(): void {
  if (!authSession || loginRedirect) return;
  loginRedirect = authSession.redirectToLogin().finally(() => {
    loginRedirect = null;
  });
}

function getSharedRefresh(generation: number) {
  if (!authSession) return Promise.resolve<RenewSessionResult>("stale");
  if (refreshFlight?.generation === generation) return refreshFlight.promise;

  const promise = authSession.renewSession(generation);
  refreshFlight = { generation, promise };
  const clearFlight = () => {
    if (refreshFlight?.promise === promise) refreshFlight = null;
  };
  void promise.then(clearFlight, clearFlight);
  return promise;
}

function retryWithCurrentAccessToken(config: InternalAxiosRequestConfig) {
  config._authRetry = true;
  return api.request(config);
}

api.interceptors.request.use((config) => {
  if (isSessionEndpoint(config.url)) {
    delete config.headers.Authorization;
    return config;
  }

  delete config.headers.Authorization;
  const session = authSession?.getSession();
  if (!session) return config;

  const token = session.isAuthenticated ? session.token : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config._authSessionGeneration = session.generation;
  config._authAccessToken = token;
  return config;
});

function showForbiddenNotificationUnlessHandled() {
  const popup = Swal.getPopup();
  const viewAlreadyNotified = Boolean(
    popup && (
      popup.classList.contains("rv-toast-error") ||
      popup.querySelector(".swal2-icon-error")
    )
  );

  if (!viewAlreadyNotified) {
    void SwalService.error("No tienes permiso para realizar esta acción.");
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error);

    const status = error.response?.status;
    const config = error.config as (AxiosRequestConfig & InternalAxiosRequestConfig) | undefined;
    if (status === 403) {
      // Deja que la vista maneje primero el error para evitar toasts duplicados.
      window.setTimeout(showForbiddenNotificationUnlessHandled, 0);
      return Promise.reject(error);
    }
    if (status !== 401 || !config || isSessionEndpoint(config.url)) {
      return Promise.reject(error);
    }

    const sessionAccess = authSession;
    if (!sessionAccess) return Promise.reject(error);
    const session = sessionAccess.getSession();
    const requestGeneration = config._authSessionGeneration;
    if (!session.isAuthenticated || !session.token || requestGeneration === undefined) {
      return Promise.reject(error);
    }
    if (requestGeneration !== session.generation) {
      return Promise.reject(error);
    }

    if (session.sessionMode !== "renewable") {
      sessionAccess.clearSessionLocally();
      redirectToLoginOnce();
      return Promise.reject(error);
    }

    if (config._authRetry) {
      void sessionAccess.logout().then((outcome) => {
        if (outcome.revocation === "unconfirmed") {
          void SwalService.error(
            "La sesión dejó de ser válida, pero el servidor no confirmó su revocación. La sesión podría seguir activa.",
          );
        }
      });
      redirectToLoginOnce();
      return Promise.reject(error);
    }

    config._authRetry = true;
    if (config._authAccessToken !== session.token) {
      return retryWithCurrentAccessToken(config as InternalAxiosRequestConfig);
    }

    try {
      const refreshResult = await getSharedRefresh(requestGeneration);
      if (refreshResult !== "renewed") {
        if (refreshResult === "unauthenticated") {
          redirectToLoginOnce();
        }
        return Promise.reject(error);
      }
      const renewed = sessionAccess.getSession();
      if (
        renewed.generation !== requestGeneration ||
        !renewed.isAuthenticated ||
        !renewed.token
      ) {
        return Promise.reject(error);
      }
      return retryWithCurrentAccessToken(config as InternalAxiosRequestConfig);
    } catch (refreshError: unknown) {
      // A transient refresh failure preserves the session and is surfaced to the caller.
      return Promise.reject(refreshError);
    }
  },
);

export default api;
