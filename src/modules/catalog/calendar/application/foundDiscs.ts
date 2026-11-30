/**
 * Un disco está «encontrado» cuando tiene portada. Los que no la tienen son los de
 * «Discos en Revisión» (no aparecieron en Spotify/Bandcamp o aún no han salido):
 * la sección Discos ya los oculta y «Novedades de hoy» hace lo mismo.
 * El Calendario sigue mostrándolos todos para poder corregirlos.
 */
export function isFoundDisc(disc: { image?: string | null }): boolean {
  return Boolean(disc.image);
}
