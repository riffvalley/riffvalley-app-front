# PERF-03a — Diseño visual del perfil público musical

- **Estado:** implementación local en revisión, pendiente de aceptación visual del usuario.
- **Rama:** `feat/perf-03a-public-user-profile`, creada desde `origin/beta` actualizado (`2f74956`).
- **Contrato consultado:** `riffvalley-app-back/roadmap/community/perf-public-profile-api.md`, checkout backend en `feat/perf-02a-public-user-profile` (`bfd57e7`); DTO y endpoint anual corroborados en sus fuentes backend.
- **Siguiente fase:** PERF-03b no iniciada. No conectar endpoints ni cambiar la navegación hasta la aceptación visual.

## Alcance implementado

- Vista pública musical dentro del owner Community, con cabecera de usuario, mes/año de registro y resumen compacto de cuatro métricas.
- Mosaico asimétrico compartido por los favoritos anuales e históricos. El disco principal ocupa dos columnas por dos filas; admite cero a cinco discos y no rellena huecos.
- Selector anual de 2025 al año UTC actual; el año actual es el valor inicial. El preview muestra cinco discos para el año actual y vacío al cambiar de año.
- Géneros históricos limitados a seis y con barras proporcionales al máximo de discos valorados. Valoraciones recientes limitadas a cinco, con portada, título, artista, nota y fecha.
- Estados de carga, error con reintento, sin actividad, año vacío y portadas/avatar no disponibles. Se conserva la puntuación cero y se muestra `—` para media nula.
- Diseño responsive, fondos/textos adaptados a tema claro y oscuro, controles con foco visible y texto largo envuelto o limitado por líneas.

## Contrato y modelos

El contrato definitivo estaba disponible en el checkout local del backend; por tanto, los tipos de PERF reproducen sus campos documentados, sin declarar servicios ni DTOs nuevos para transporte. La respuesta del perfil contiene `user`, `summary`, `allTimeFavoriteAlbums`, `favoriteGenres` y `recentRatings`; el ranking anual contiene `year` e `items`. `coverUrl`, `artist` y `averageRating` admiten `null`; `rating: 0` es válido. La respuesta no contiene email ni roles.

Ambos endpoints requieren autenticación y permiten perfiles ajenos sin rol mínimo. La navegación actual aún abre `UserModal` desde comentarios y votos, que llama `GET /rates/user/:userId/history`. En el backend inspeccionado, ese handler lanza `ForbiddenException` cuando el ID pedido no coincide con el usuario autenticado. El origen conocido de la denegación es el alcance propio del historial, no un rol de Router; el cambio a la navegación de perfil público permanece expresamente en PERF-03b.

## Componentes y acceso de preview

- `PublicProfileView.vue`: compone cabecera, métricas, mosaicos, géneros, valoraciones y estados.
- `PublicProfileAlbumMosaic.vue`: mosaico común para ambas secciones y control anual.
- `PublicProfileCover.vue`: portada cuadrada con alternativa visual ante URL nula o error de carga; también la usan las valoraciones recientes.
- `PublicProfileGenres.vue` y `PublicProfileRecentRatings.vue`: bloques compactos con límites de presentación.
- `PublicProfilePreviewView.vue` y `publicProfilePreviewFixtures.ts`: fixtures locales del entorno de desarrollo, no consultados desde el flujo de producción. Cinco SVG de cubierta, con arte ficticio, permanecen junto al preview.
- Ruta de desarrollo: `http://localhost:5173/__preview/public-profile`. Los estados alternativos se abren con `?state=empty`, `?state=loading` y `?state=error`.

La ruta se registra solamente cuando `import.meta.env.DEV` es verdadero y evita inicializar Auth en el preview local. No existe ruta de perfil público para producción en PERF-03a.

La búsqueda de reutilización encontró `FeaturedDiscCard.vue` y las vistas de Estadísticas, pero están orientadas a resúmenes estadísticos del usuario actual; `DiscCardComponent.vue` es una ficha interactiva con acciones y no encaja en los tiles públicos. No hay componente transversal aislado de puntuación, avatar o selector anual que comparta esta semántica. El preview reutiliza `PublicProfileCover` para mosaicos y miniaturas; no reutiliza UI administrativa ni de estadísticas con responsabilidades distintas.

## Decisiones y límites

- Se mantiene la presentación independiente del cliente HTTP; el preview proporciona props y selecciona fixtures sin servicio mock permanente, Pinia ni consulta remota.
- El componente de mosaico se reutiliza directamente, sin estilos duplicados entre ranking anual e histórico.
- Los fixtures usan nombres/personas ficticios y cubiertas SVG, exclusivamente detrás de la ruta de desarrollo. El cambio no sustituye el flujo existente.
- No se hicieron capturas ni se inspeccionó la vista en navegador por petición expresa. El diseño queda pendiente de aceptación visual del usuario; `build` y los tests no se presentan como validación visual.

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
