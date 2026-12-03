# PERF-03b — Integración del perfil público musical

- **Estado:** PERF-03b completada; aceptación visual y funcional de PERF-03a/03b confirmada por el usuario el 2026-11-30.
- **Rama:** `feat/perf-03a-public-user-profile`, base de integración `beta`.
- **PERF-03a:** commit independiente `fbf7f8e feat(community): design public profile view`; sus cambios visuales se conservan.
- **Contrato definitivo:** `riffvalley-app-back/roadmap/community/perf-public-profile-api.md`; referencias backend `d4c6ccd` y `07b9b70`.
- **Siguiente paso:** auditoría final y cierre registrados en [PERF-04](perf-04-public-profile-closeout.md).

## Contratos integrados

El perfil consume exclusivamente `GET /api/users/:userId/public-profile?period=YYYY|all`. La respuesta tipada incluye:

- `user` (`id`, `displayName`, `avatarUrl`, `joinedAt`), independiente del periodo.
- `period`, `summary`, `communityRanking` (`position`, `eligibleUsers`), `favoriteAlbums`, `favoriteGenres` y `recentRatings`.
- Álbumes con `discId`, `title`, `coverUrl`, `artist` y `rating`; las valoraciones recientes añaden `lastActivityAt`.
- `position`, `averageRating`, `coverUrl` y `artist` conservan la nulabilidad contractual; la puntuación `0` se representa como valor válido. Los límites enviados son cinco álbumes y seis géneros.
- El periodo inicial es el año UTC actual. El selector global ofrece ese año y los anteriores desde 2025, además de `Todos los tiempos` (`all`).

La capa API utiliza el cliente Axios existente. TanStack Query cachea la respuesta consolidada por perfil, periodo, usuario autenticado y generación de sesión. Cada cambio sin respuesta fresca en caché realiza una sola consulta; se pasa `AbortSignal` y se valida perfil/periodo antes de exponer la respuesta. Los datos de periodos previos no alimentan las métricas mientras carga la nueva selección.

Al modificar una valoración desde la ficha de disco abierta en favoritos o últimas valoraciones, el callback de cierre refresca la consulta consolidada activa para que los bloques del perfil no queden desactualizados.

No se verificó que los endpoints estén desplegados en el entorno señalado por `VITE_API_BASE_URL`; la disponibilidad real depende de que ese backend tenga publicado el commit contractual. No se mantiene un servicio mock en la aplicación.

## Ruta y navegación

- Ruta definitiva: `/profile/:userId`, nombre `PublicUserProfile`, autenticada y sin rol mínimo. Admite navegar al perfil propio y ajeno; la URL se puede abrir directamente o recargar bajo una sesión autenticada.
- `CommentItem.vue`: avatar y nombre enlazan al perfil público desde comentarios y respuestas.
- `VotesModal.vue`: avatar y nombre enlazan al perfil público desde la lista de votos.
- `PublicProfileAlbumMosaic.vue` conserva un único mosaico asimétrico con los cinco `favoriteAlbums`; `PublicProfileRecentRatings.vue` y el mosaico abren la ficha existente mediante `discCardDialogKey`.
- Las rutas de `RouterLink` preservan el comportamiento del botón Atrás.

La auditoría de PERF-03a encontró que `UserModal` era consumido solo por `ComentsModal.vue` y `VotesModal.vue`, y llamaba `GET /rates/user/:userId/history`. El backend limita ese historial al usuario autenticado y responde 403 para perfiles ajenos. Ambos puntos ahora navegan al perfil público; se retiraron `UserModal.vue`, el servicio/tipos exclusivos del historial y el uso de `getUserHistoryService` en su test. No se cambiaron guards, permisos ni autenticación.

## Estados

- Carga/error/reintento aplicados a la respuesta consolidada.
- La cabecera conserva nombre, avatar y fecha de alta al cambiar de periodo; se conserva solo para el mismo usuario mientras llegan las nuevas estadísticas.
- 404 distingue perfil inexistente o desactivado; 401 indica sesión no disponible. Errores de red conservan reintento.
- Posición nula se representa con guion; los puestos 1–3 reutilizan los colores e iconos de medalla/corona de Top Discos y las demás posiciones se muestran como ordinal sin `#`. La métrica no muestra el total de usuarios.
- Media nula, puntuación cero, actividad vacía y portada/avatar/artista ausentes se presentan sin valores ficticios.

## Componentes y limpieza

- Nuevos: `publicProfileApi.ts`, `publicProfileQueries.ts`, `PublicProfileModal.vue` y fixtures de pruebas en `test/fixtures/`.
- Reutilizados: `PublicProfileView.vue`, `PublicProfileAlbumMosaic.vue`, `PublicProfileCover.vue`, `PublicProfileGenres.vue`, `PublicProfileRecentRatings.vue`; el mosaico consume los favoritos del periodo consolidado y queda centrado y limitado a `max-w-xl` en escritorio.
- Retirados: consulta/tipo del ranking anual independiente y sus estados; `allTimeFavoriteAlbums` y selector local del mosaico del contrato frontend anterior. No se realizan peticiones a `/public-profile/album-ranking` desde el perfil.
- Se conservan las retiradas de PERF-03a: ruta temporal `/__preview/public-profile`, preview y fixtures exclusivos, y `UserModal.vue` con su flujo al historial privado.

## Verificación

- Vitest focalizado: 9 archivos, 30 pruebas aprobadas. Cubre contrato/periodos, consulta única y caché, cambios rápidos de periodo y usuario, rechazo de respuestas cruzadas, errores 401/404/red, estadísticas/posición centrada y medallas del podio, estados vacíos, navegación a perfiles y fichas de discos, refresco tras editar una valoración, y cierre/ruta/accesibilidad del modal.
- `pnpm run typecheck`: aprobado.
- ESLint focalizado en archivos Community, router y pruebas de navegación modificados: aprobado.
- Prettier focalizado en código y roadmaps PERF modificados: aprobado.
- `pnpm run cycles:required` y `pnpm run identity:boundaries:required`: aprobados contra `origin/beta..HEAD` (base resuelta `2f74956deb7bb999bf7f725addb3d52a6c2258b7`); 0 ciclos bloqueantes nuevos y 0 infracciones nuevas de Identity. Se encontró un ciclo type-only histórico en servicios legacy.
- `pnpm build`: aprobado. Avisos de build: Browserslist desactualizado, selector `.flex-[2]` en `src/components/DiscFilters.vue` y chunk principal superior a 500 kB.
- `git diff --check`: aprobado.
- No se hará inspección visual en navegador, capturas ni pruebas responsive manuales. Esa aceptación corresponde al usuario.

La aceptación visual y funcional conjunta de PERF-03a/03b fue confirmada por el usuario el 2026-11-30. PERF-04 registra las verificaciones y limitaciones finales.

El perfil se presenta en un modal autenticado, no como una página de contenido independiente. La ruta `/profile/<userId>` abre ese modal, se puede compartir/recargar directamente y el botón Atrás lo cierra cuando se llegó desde otra vista. Una URL abierta directamente cierra hacia Inicio.

Para revisar con datos reales, confirmar primero la disponibilidad del endpoint consolidado, arrancar el frontend con `pnpm dev`, iniciar sesión y abrir `/profile/<userId>` o pulsar un nombre/avatar en comentarios o votos. Configurar `VITE_API_BASE_URL` para el entorno donde esté desplegado el backend contractual.
