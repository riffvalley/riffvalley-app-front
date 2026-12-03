# PERF-03a — Diseño visual del perfil público musical

- **Estado:** PERF-03a completada; presentación aceptada visual y funcionalmente por el usuario junto con PERF-03b el 2026-11-30.
- **Rama:** `feat/perf-03a-public-user-profile`, creada desde `origin/beta` actualizado (`2f74956`).
- **Contrato consultado:** `riffvalley-app-back/roadmap/community/perf-public-profile-api.md`, checkout backend en `feat/perf-02a-public-user-profile` (`bfd57e7`); DTO y endpoint anual corroborados en sus fuentes backend.
- **Continuidad:** PERF-03b integró datos y navegación en [su roadmap](perf-03b-public-profile-integration.md); PERF-04 registra la auditoría y el cierre conjunto.

> **Estado final:** el alcance visual inicial descrito abajo se conserva como historial de PERF-03a. La composición aceptada final usa el contrato consolidado y un selector global; su estado vigente queda documentado en PERF-03b y PERF-04. Se preservaron los ajustes finales solicitados por el usuario en cabecera, posición y medallas.

## Alcance implementado

- Vista pública musical dentro del owner Community, con cabecera de usuario, mes/año de registro y resumen compacto de cuatro métricas.
- Mosaico asimétrico compartido por los favoritos anuales e históricos. El disco principal ocupa dos columnas por dos filas; admite cero a cinco discos y no rellena huecos.
- Selector anual de 2025 al año UTC actual; el año actual es el valor inicial. El preview muestra cinco discos para el año actual y vacío al cambiar de año.
- Géneros históricos limitados a seis y con barras proporcionales al máximo de discos valorados. Valoraciones recientes limitadas a cinco, con portada, título, artista, nota y fecha.
- Estados de carga, error con reintento, sin actividad, año vacío y portadas/avatar no disponibles. Se conserva la puntuación cero y se muestra `—` para media nula.
- Diseño responsive, fondos/textos adaptados a tema claro y oscuro, controles con foco visible y texto largo envuelto o limitado por líneas.

## Contrato y modelos

El contrato definitivo estaba disponible en el checkout local del backend; por tanto, los tipos de PERF reproducen sus campos documentados, sin declarar servicios ni DTOs nuevos para transporte. La respuesta del perfil contiene `user`, `summary`, `allTimeFavoriteAlbums`, `favoriteGenres` y `recentRatings`; el ranking anual contiene `year` e `items`. `coverUrl`, `artist` y `averageRating` admiten `null`; `rating: 0` es válido. La respuesta no contiene email ni roles.

Ambos endpoints requieren autenticación y permiten perfiles ajenos sin rol mínimo. Durante PERF-03a, `UserModal` abría desde comentarios y votos y llamaba `GET /rates/user/:userId/history`. En el backend inspeccionado, ese handler lanza `ForbiddenException` cuando el ID pedido no coincide con el usuario autenticado. El origen conocido de la denegación era el alcance propio del historial, no un rol de Router; PERF-03b sustituyó ese flujo por el perfil público modal.

## Componentes y acceso de preview

- `PublicProfileView.vue`: compone cabecera, métricas, mosaicos, géneros, valoraciones y estados.
- `PublicProfileAlbumMosaic.vue`: mosaico común para ambas secciones y control anual.
- `PublicProfileCover.vue`: portada cuadrada con alternativa visual ante URL nula o error de carga; también la usan las valoraciones recientes.
- `PublicProfileGenres.vue` y `PublicProfileRecentRatings.vue`: bloques compactos con límites de presentación.
- Durante PERF-03a se usaron `PublicProfilePreviewView.vue`, `publicProfilePreviewFixtures.ts` y `/__preview/public-profile` para revisar la composición con fixtures.

La vista de preview y sus imágenes ficticias se retiraron al integrar PERF-03b; no forman parte de la aplicación actual. La ruta autenticada definitiva es `/profile/:userId`.

La búsqueda de reutilización encontró `FeaturedDiscCard.vue` y las vistas de Estadísticas, pero están orientadas a resúmenes estadísticos del usuario actual; `DiscCardComponent.vue` es una ficha interactiva con acciones y no encaja en los tiles públicos. No hay componente transversal aislado de puntuación, avatar o selector anual que comparta esta semántica. El preview reutiliza `PublicProfileCover` para mosaicos y miniaturas; no reutiliza UI administrativa ni de estadísticas con responsabilidades distintas.

## Decisiones y límites

- La presentación inicial se mantuvo independiente del cliente HTTP; PERF-03b conecta la vista mediante una capa de API y TanStack Query, documentada en su roadmap.
- El componente de mosaico se reutiliza directamente, sin estilos duplicados entre ranking anual e histórico.
- Los fixtures usan nombres/personas ficticios y cubiertas SVG, exclusivamente detrás de la ruta de desarrollo. El cambio no sustituye el flujo existente.
- Registro histórico: al terminar PERF-03a la aceptación seguía pendiente. El usuario confirmó después la aceptación visual y funcional conjunta de PERF-03a/03b el 2026-11-30; PERF-04 registra el cierre.

## Verificación local

- Node 24.22.1 / pnpm 11.28.8.
- Vitest focalizado: 2 archivos, 5 pruebas aprobadas; cubren mosaico compartido, máximo de cinco, estados vacíos, nota cero, media nula, nombres/artista ausente, selector anual y carga/error.
- `pnpm run typecheck`: aprobado.
- ESLint focalizado sobre `src/router/index.ts` y `src/modules/community/public-profile/`: aprobado.
- Prettier focalizado sobre código y documentación modificados: aprobado.
- `pnpm run cycles`: sin imports sin resolver ni ciclos nuevos detectables; compara de forma informativa porque el checker no resuelve `HEAD` local. Informa un ciclo type-only legado entre Articles, Contents, Videos y Riff Valley Playlists.
- `pnpm run identity:boundaries`: 0 infracciones productivas actuales; comparación delta informativa porque no se resuelve `HEAD` local.
- `pnpm build`: aprobado. Vite avisa de la regla `.flex-[2]` localizada en el componente no modificado `src/components/DiscFilters.vue`, de datos Browserslist antiguos y de un chunk de entrada mayor de 500 kB. No se comparó el tamaño del bundle base, por lo que no se atribuye el último aviso a PERF-03a.
- Comprobación estática de `dist/`: la ruta y los nombres de fixtures del preview no aparecen en el build de producción.
- Checker Markdown global: 50 archivos y 1495 enlaces, 6 fallos locales preexistentes en otros roadmaps; ninguno apunta al roadmap PERF-03a nuevo.
- `git diff --check`: aprobado. Impeccable detector mecánico sobre los componentes UI modificados: sin hallazgos.
- No hubo navegación manual, capturas ni evaluación visual; la aceptación visual pertenece al usuario.
