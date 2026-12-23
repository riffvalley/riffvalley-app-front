import { isAxiosError } from "axios";

export type RoadmapErrorContext =
  "load" | "year" | "version" | "objective" | "label" | "reorder" | "move";

const CONFLICT_MESSAGES: Record<RoadmapErrorContext, string> = {
  load: "No se pudo completar la operación. Actualiza la vista e inténtalo de nuevo.",
  year: "Ya existe un año con ese valor.",
  version: "Ya existe una versión con ese nombre en el año seleccionado.",
  objective:
    "El objetivo entra en conflicto con otro cambio. Actualiza la vista e inténtalo de nuevo.",
  label: "Ya existe una etiqueta con ese nombre.",
  reorder: "El orden cambió mientras se editaba. Actualiza la vista e inténtalo de nuevo.",
  move: "No se pudo mover el objetivo porque la versión cambió. Actualiza la vista e inténtalo de nuevo.",
};

function messageFromResponse(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .join(" ");
  }
  return "";
}

export function roadmapErrorMessage(error: unknown, context: RoadmapErrorContext = "load"): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const responseMessage = messageFromResponse(
      (error.response?.data as { message?: unknown } | undefined)?.message
    );

    if (status === 401) return "La sesión ha caducado. Inicia sesión de nuevo.";
    if (status === 403) return "Tu cuenta no tiene permiso para gestionar el Roadmap.";
    if (status === 404) return "El elemento del Roadmap ya no existe. Actualiza la vista.";
    if (status === 409) return CONFLICT_MESSAGES[context];
    if (status === 400) {
      if (Array.isArray((error.response?.data as { message?: unknown } | undefined)?.message)) {
        return responseMessage || "Revisa los datos introducidos e inténtalo de nuevo.";
      }
      return "Revisa los datos introducidos e inténtalo de nuevo.";
    }
    if (!error.response) {
      return "No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.";
    }
    return "No se pudo completar la operación. Inténtalo de nuevo.";
  }

  return error instanceof Error
    ? error.message
    : "No se pudo completar la operación. Inténtalo de nuevo.";
}
