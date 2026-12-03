# PERF-04 — Auditoría final y cierre del perfil público

- **Estado:** completado y cerrado el 2026-11-30; aceptación visual y funcional confirmada por el usuario.
- **Rama:** `feat/perf-03a-public-user-profile`, integrada localmente sobre `beta`; rama de trabajo publicada al terminar la auditoría.
- **Alcance:** cierre conjunto de PERF-03a y PERF-03b. El diseño aprobado y los ajustes visuales posteriores del usuario se conservan.
- **Contrato:** `riffvalley-app-back/roadmap/community/perf-public-profile-api.md`, con referencias backend `d4c6ccd` y `07b9b70`.

## Resultado de la auditoría funcional

El perfil usa exclusivamente `GET /api/users/:userId/public-profile?period=...`. El contrato tipado en `publicProfile.ts` refleja `user`, `period`, `summary`, `communityRanking`, `favoriteAlbums`, `favoriteGenres` y `recentRatings`. La capa API usa el cliente HTTP común, conserva nulabilidad y ceros válidos, limita la respuesta visual a cinco discos y seis géneros, y ofrece el año UTC actual por defecto, años desde 2025 y `all`.

TanStack Query mantiene una sola consulta consolidada por perfil, periodo, usuario autenticado y generación de sesión. Se propaga `AbortSignal`; la respuesta se valida contra el perfil y periodo solicitados. Las pruebas cubren selección rápida de periodo y usuario, una consulta por clave sin caché válida, respuestas tardías, errores HTTP/red y aislamiento de sesión. No hay store global nuevo ni una segunda consulta anual.

Las estadísticas visibles provienen juntas de la respuesta seleccionada: discos votados, nota media, artistas y géneros valorados, posición, discos favoritos, géneros más votados y las cinco valoraciones recientes. El nombre, avatar y fecha de alta se mantienen al cambiar periodo para el mismo perfil. La posición usa `communityRanking.position`; nulo se representa con guion. Por el ajuste visual aprobado por el usuario no se muestra `eligibleUsers`, aunque el dato contractual esté disponible. Los tres primeros puestos usan los distintivos de Top Discs y las demás posiciones se muestran sin `#`.

Se conserva un solo mosaico asimétrico de favoritos, siempre titulado «Discos favoritos», sin selector propio ni mosaico histórico. Portadas, valores nulos/cero, colecciones vacías y atributos ausentes tienen estados explícitos. Favoritos y valoraciones recientes navegan a la ficha de disco existente. Tras cambiar una valoración desde esa ficha, el cierre del diálogo propaga el cambio y refresca la consulta consolidada activa.

Comentarios, respuestas, votos y las filas de los dos rankings de «Top usuarios» del módulo Community enlazan con `/profile/:userId`. La ruta está autenticada sin mínimo de rol, manteniendo el comportamiento de Atrás. Se eliminó el flujo anterior de `UserModal`, que consultaba el historial privado de otro usuario y podía provocar el error de permisos. La auditoría estática no encuentra en el perfil llamadas a `/rates/user/:userId/history`, `/public-profile/album-ranking` ni filtros temporales duplicados. El historial de actividad de la capacidad Activity (`/activity/history`) es independiente y se conserva.

## Arquitectura y limpieza

- La API, tipos y consulta consolidada quedan dentro de `src/modules/community/public-profile/`; la vista reutiliza la infraestructura de HTTP, TanStack Query, navegación y diálogo de ficha ya existente.
- Se retiraron el servicio y tipos exclusivos del historial privado sin otros consumidores frontend, la vista/ruta/fixtures temporales de preview y referencias al ranking anual anterior y a `allTimeFavoriteAlbums`.
- Los fixtures se mantienen únicamente en `test/fixtures/`; producción no carga datos ficticios.
- No se añadieron dependencias, stores, permisos, criterios estadísticos ni contratos API.
- La revisión de dependencias detecta cero aristas locales sin resolver y cero ciclos bloqueantes nuevos. La comparación contra `origin/beta` no registra violaciones nuevas de límites de Identity.

## Pruebas y verificaciones

- Suite focalizada PERF: **9 archivos, 30 pruebas aprobadas**. Incluye contrato, periodo inicial, años anteriores y `all`, consulta y caché, refrescos coordinados, posición y nulo, estados vacíos/errores, navegación, cambios rápidos y refresco tras editar una valoración.
- Typecheck: aprobado.
- Build de producción: aprobado. Vite conserva avisos ya conocidos de Browserslist desactualizado, el selector `.flex-[2]` en `src/components/DiscFilters.vue` y un chunk mayor de 500 kB.
- ESLint focalizado en las nuevas capas y pruebas de perfil: aprobado. El lint global informa 623 errores frente a 625 en `origin/beta`; la eliminación de código legacy reduce dos y no añade errores.
- Prettier: los archivos de PERF revisados y los roadmaps quedan formateados. El chequeo global informa 286 archivos de código sin formato frente a 290 en `origin/beta`; no aparecen archivos nuevos sin formato.
- Controles obligatorios de ciclos y fronteras, comparados contra `origin/beta` (`2f74956deb7bb999bf7f725addb3d52a6c2258b7`): aprobados; cero ciclos runtime/mixtos nuevos y cero violaciones nuevas de Identity. Existe un ciclo type-only histórico entre servicios legacy.
- `git diff --check`: aprobado.
- No se realizaron inspecciones visuales de navegador, capturas ni pruebas responsive manuales, conforme a la aceptación visual del usuario.

## Incidencia preexistente: entorno Vitest y `localStorage`

La suite completa termina con **25 archivos fallidos y 212 aprobados (231 pruebas fallidas, 1390 aprobadas)**. Para atribuir las fallas, ejecuté también la suite de `origin/beta` en un directorio temporal con el mismo `node_modules`: beta termina con 25 archivos fallidos y 203 aprobados (231 pruebas fallidas, 1360 aprobadas). Los 25 archivos y las 224 descripciones de fallo coinciden exactamente; no hay archivos ni casos fallidos exclusivos de PERF. La diferencia de pruebas aprobadas corresponde a las nuevas pruebas de la iniciativa.

`SidebarMenuPermissions.test.ts` falla en el `beforeEach`, antes de montar el componente, porque `localStorage` es `undefined` aunque el archivo declara el entorno `happy-dom`. El archivo tiene el mismo blob que `origin/beta` (`a1bcf11509e11437aeae95b0109f3c80bf3675e4`) y el fallo también se reproduce aislando esa prueba. `router/calendarPermissions.test.ts` presenta la misma causa en su inicialización.

El resto de las fallas globales se concentra en pruebas de identidad, rutas, preferencias, filtros y vistas que también intentan leer o escribir el `localStorage` ausente; algunas aserciones fallan en cascada tras esa inicialización. PERF no modifica la configuración Vitest ni los tests de Sidebar/Calendar. La suite focalizada PERF, incluida la prueba de permisos de su ruta, sí pasa. La incidencia se registra como configuración global preexistente del entorno de pruebas; no se modificaron ni desactivaron pruebas fuera de alcance.

El formateo global y ESLint global tampoco están limpios en la base de código legacy. Se preservó evidencia de sus resultados completos; los controles focalizados de PERF y la comparación arquitectónica no presentan regresiones atribuibles a la iniciativa.

## Aceptación y cierre

El usuario confirmó la aceptación visual y funcional de PERF-03a/03b el 2026-11-30 y solicitó estos últimos detalles, ya conservados: nombre junto al avatar, posición centrada, sin total de usuarios ni `#`, medallas de podio coherentes con Top Discs y eliminación del título visible «Perfil musical». PERF-03a y PERF-03b quedan completadas; PERF-04 cierra PERF. La limitación global de Vitest se documenta por separado y no constituye un defecto del perfil.

Como ajuste posterior al cierre, las filas de Top usuarios en las pestañas de discos y portadas se hicieron enlaces al perfil público, con foco de teclado visible y cobertura de navegación en `DashboardCommunityWidget.test.ts`.

La rama se publica en `origin/feat/perf-03a-public-user-profile`; no se integra en `beta` ni se despliega.
