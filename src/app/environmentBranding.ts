/**
 * En la beta (VITE_APP_ENV=beta) la pestaña del navegador se distingue de producción:
 * favicon en negro en lugar de azul y título «Riff Valley app Beta».
 * En producción y en local no cambia nada de lo que trae index.html.
 */
export const BETA_FAVICON_HREF = "/favicon-rv-beta.png";
export const BETA_DOCUMENT_TITLE = "Riff Valley app Beta";

export function applyEnvironmentBranding(doc: Document, appEnv: string | undefined): void {
  if (appEnv !== "beta") return;

  doc.title = BETA_DOCUMENT_TITLE;

  const icon = doc.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (icon) {
    icon.type = "image/png";
    icon.href = BETA_FAVICON_HREF;
  }
}
