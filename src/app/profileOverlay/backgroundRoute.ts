import type { RouteLocationNormalizedLoaded } from "vue-router";

export const PUBLIC_PROFILE_ROUTE_NAME = "PublicUserProfile";

/**
 * Página que debe quedar montada debajo del modal de perfil público.
 *
 * Al abrir un perfil desde la app (Votos, Chat, comunidad…), la página de origen se sigue mostrando
 * debajo con sus modales abiertos; así, al cerrar el perfil se vuelve exactamente a donde se estaba.
 * Entre perfiles (A → B) se mantiene la misma página de fondo. Si el perfil se abre directamente por
 * URL no hay página de origen y se muestra solo.
 */
export function nextBackgroundRoute(
  to: RouteLocationNormalizedLoaded,
  from: RouteLocationNormalizedLoaded,
  current: RouteLocationNormalizedLoaded | null,
): RouteLocationNormalizedLoaded | null {
  if (to.name !== PUBLIC_PROFILE_ROUTE_NAME) return null;
  if (from.name === PUBLIC_PROFILE_ROUTE_NAME) return current;
  return from.matched.length ? from : null;
}
