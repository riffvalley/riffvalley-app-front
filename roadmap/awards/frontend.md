# Riff Valley Awards — roadmap frontend

**Estado AWD-F01: COMPLETADA. AWD-F02: EN REVISIÓN.** AWD-F03 permanece pendiente de aprobación expresa.

**Repositorio:** `riffvalley-app-front`  
**Rama:** `feat/awards-management`  
**Base:** `origin/main`, `4b5574bc74e4a865f752a1ddb2c50ecdbce6be2a` (2026-12-14)

## Alcance e hitos

| Hito        | Alcance                                                                                                                                                 | Estado          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| **AWD-F01** | Estructura, navegación protegida y gestión de géneros premio y ediciones. Auditoría del cartel Top Discos para AWD-W01.                                 | **COMPLETADA**  |
| **AWD-F02** | Búsqueda remota, selección y orden de hasta diez discos; edición compatible con borradores/publicados; controles de publicación según contrato backend. | **EN REVISIÓN** |
| **AWD-F03** | Auditoría visual y funcional, regresión, integración en `main` mediante PR y cierre frontend.                                                           | PENDIENTE       |
| **AWD-W01** | Plugin WordPress para Awards; reutilizar tras auditoría el lenguaje visual/export del cartel existente de Top Discos.                                   | PENDIENTE       |

AWD-F02 completa el editor de discos y publicación, y queda EN REVISIÓN. No se han iniciado AWD-F03 ni AWD-W01. Esta entrega no incluye commit, push, merge, despliegue, cambios de backend, ranking automático ni exportación de imágenes.

## Estado inicial y referencia

- El checkout inició limpio en `feat/tops-front`; no había cambios locales sin guardar.
- Se actualizó solo la referencia remota de lectura de `main` y se creó la rama solicitada desde `FETCH_HEAD` (`4b5574b`). No se reescribió ninguna rama remota.
- El código de backend se cotejó en modo lectura con `riffvalley-app-back/src/editorial/awards/` y `roadmap/awards/awards-crud.md`. La implementación es la fuente contractual vigente; el roadmap backend conserva además la propuesta original.
- La autorización del backend usa `@Auth(ValidRoles.riffvalley)`. El frontend filtra navegación y guarda rutas con el mismo mínimo, sin introducir roles ni sustituir la autoridad del servidor.

## Decisiones de arquitectura y contratos

- Owner frontend: `src/modules/editorial/awards/`, separado en `api/`, `types/`, `application/`, `presentation/components/`, `presentation/composables/` y `presentation/views/`.
- Transporte: cliente Axios autenticado existente `@services/api/api`. Estado remoto: TanStack Query; claves separadas por usuario, generación de sesión y rol. Las mutaciones validan que la sesión no cambió y actualizan/invalidad los datos de la misma sesión.
- Los formularios son específicos de Awards porque no existe un formulario genérico compartido que represente estos DTOs. Se adopta la presentación de Tops. La confirmación reutiliza `SwalService.confirm`, y el resultado usa las notificaciones compartidas de `vue-sonner`.
- Los géneros son conceptos editoriales sin relación con los géneros musicales del catálogo.
- Los datos tipados reflejan `AwardGenreAdminView`, `AwardEditionSummaryView` y `AwardEditionAdminView` de `awards-contracts.dto.ts`. La lista incluye `editions[]` con `id`, `year`, `isPublished` y `discCount`; el detalle de edición incluye fechas ISO y una proyección `discs[]` con artista/país nullable.
- Endpoints consumidos: `GET /award-genres`, `GET /award-genres/:id`, `GET /award-genres/:id/editions`, `GET /award-genres/:id/editions/:editionId`, `POST /award-genres`, `PATCH /award-genres/:id`, `DELETE /award-genres/:id`, `POST /award-genres/:id/editions`, `PATCH /award-genres/:id/editions/:editionId` y `DELETE /award-genres/:id/editions/:editionId`. El prefijo `/api` y la autorización se aplican en backend/cliente existentes.
- El servidor crea ediciones con `isPublished: false`; la vista muestra el estado y `discCount / 10`. Los listados se presentan descendentes por año. La API puede responder `409` ante un año duplicado; el formulario lo explica y permite corregir el año.
- El detalle de edición es informativo en AWD-F01. No expone acciones para editar la selección, reordenar discos, publicar ni retirar publicación.
- Los borrados requieren confirmación explícita: eliminar un género avisa de cascada sobre ediciones y selecciones y afirma que los discos del catálogo no se borran; eliminar una edición avisa sobre su selección editorial.

## Navegación y permisos

- Sidebar: grupo **Tops y Premios** dentro de la sección `Riff Valley`; agrupa ambos accesos y mantiene Font Awesome, `requiredRole: riffvalley` y los permisos de las dos rutas.
- Rutas con `requiresAuth: true` y `requiresRole: riffvalley`: `/awards`, `/awards/:genreId` y `/awards/:genreId/editions/:editionId`.
- El acceso directo se cubre junto con roles `user`, `collaborator`, `riffvalley` y `superadmin` en `src/router/awardsPermissions.test.ts`. La prueba del Sidebar cubre visibilidad para roles autorizados y ocultación para los inferiores.
- No se modificó Gestión.

## Implementación AWD-F01

- Vista principal con título/descrición, contador de ediciones, acciones de editar y borrar, navegación a ediciones, estado vacío y creación inicial.
- Alta/edición de género con título obligatorio, descripción opcional, validación, estado guardando y errores recuperables.
- Listado de ediciones con año descendente, borrador/publicado, selección `n / 10`, acciones de crear/editar año/borrar y acceso al detalle de edición.
- Conflictos `409`, no autorizado `403`, sesión caducada `401`, no encontrado `404` y errores de conectividad se representan con mensajes de recuperación.
- Invalidación y actualización de consultas tras operaciones; claves aisladas por identidad de sesión.
- Modales con foco inicial/restaurado, cierre con Escape y contención de Tab.

## Auditoría para AWD-W01: cartel exportable de Top Discos

La implementación exacta que produce el PNG para compartir es **`src/modules/catalog/top-discs/presentation/share/renderTopDiscsShareImage.ts`**. No genera HTML ni monta una plantilla DOM: dibuja con Canvas 2D (`document.createElement("canvas")`) a 480 px de ancho, DPR 2, exporta PNG mediante `canvas.toBlob`, y `copyTopDiscsShareImage` escribe con `navigator.clipboard.write`.

Composición reutilizable como referencia visual, no como dependencia de Awards:

- Fondo navy `#00021f`, construido con una portada difuminada y un overlay/vignette oscuro; cabecera centrada y separadores.
- Podio visual en orden 2.º, 1.º, 3.º, con portada, borde/distintivo plata, oro y bronce, nombre, artista y puntuación.
- Filas siguientes con número, portada, título, artista, bandera de país y puntuación; máximo compartido 11.
- Pie con `/LOGO-RIFF-VALLEY.svg` y `app.riffvalley.es`.
- Canvas dibuja texto con la pila del sistema `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`; no carga fuentes propias.
- Portada alternativa: `src/assets/disco.png`. Banderas: `/int.svg` para `int`, si no `https://flagcdn.com/w80/{isoCode}.png`. Las imágenes se cargan como `Image` con `crossOrigin = "anonymous"`; fallo/timeout de imagen no aborta el PNG.
- Dependencias de render: Canvas y Clipboard APIs nativas; no usa `html2canvas`, DOM-to-image ni otra dependencia de captura.
- El flujo lo invoca `src/modules/catalog/top-discs/presentation/views/TopDiscsView.vue`; el botón de copia vive en `TopDiscsHeader.vue`. `TopDiscsFeatured.vue` y `TopDiscsRanking.vue` pertenecen al ranking DOM normal y **no** son la fuente del cartel exportado.

Para AWD-W01 se pueden trasladar la jerarquía, dimensiones relativas, distribución del podio, placas de posición, uso de portada, filas, bandera, pie y proporciones de contraste. No acoplar WordPress a la consulta/cálculo de ranking: Awards aporta posiciones editoriales y no puntuaciones; adaptar las etiquetas y omitir puntuaciones cuando no existan. Este audit no modifica el cartel ni añade previsualización.

## Verificaciones AWD-F01

- Runtime de verificación: Node `24.22.1`, pnpm `11.28.8`. Suite completa con `NODE_OPTIONS=--no-experimental-webstorage`: **1.719 pruebas aprobadas, 3 fallidas, 259 archivos**. Las tres fallas están en `SidebarMenuPermissions.test.ts` y son las fallas históricas de Calendario: entrada `/calendar` para `user`/`collaborator` y clase activa en `/calendar`. La batería focalizada final de Awards aprobó **10/10**; la batería de Sidebar filtrada a Premios aprobó **4/4**. El test de edición de año se añadió después de la suite completa y se verificó en la batería focalizada. No se modificó el comportamiento de Calendario.
- Typecheck: aprobado. ESLint focalizado para `src/modules/editorial/awards/`, el guard de Awards y `SidebarMenuPermissions.test.ts`: aprobado. Prettier para archivos afectados: aprobado. `git diff --check`: aprobado.
- Build de producción: aprobado. Emite avisos existentes de Browserslist obsoleto, minificación CSS de `.flex-[2]` y chunks mayores de 500 kB.
- `cycles`: grafo de 698 módulos, 1.129 edges externos, 0 edges locales irresueltos y un componente de ciclo type-only entre `articles`, `contents`, `riff-valley-playlists` y `videos`. El comparador local informa que no puede resolver `HEAD`; el resultado de comparación es informativo.
- `identity:boundaries`: 698 módulos, 0 imports locales irresueltos y 1 private-import preexistente de `DashboardPage.vue` a `DashboardCustomizeDialog.vue`. El comparador local también es informativo porque no puede resolver `HEAD`. No hay import de Awards a internals de Identity; se usan exports públicos.
- `markdown:links:delta`: informativo; este checkout con cambios locales no aporta los SHA base/head y el estado limpio que exige el gate delta.
- Detector mecánico Impeccable sobre las cinco vistas/diálogos: `[]`. No se hizo smoke test contra el backend desplegado ni se afirma una validación de GitHub Actions. El código de backend y los DTOs sí se inspeccionaron localmente.

## Implementación AWD-F02

- Editor de selección en `AwardEditionView.vue`: consulta remota pública `useDiscListSuggestions`; no descarga catálogo, filtra por género/año ni aplica popularidad. Los resultados ofrecen portada, disco y artista. El contrato de sugerencias no incluye año de lanzamiento, así que no se muestra.
- La selección se mantiene local, añade al final, bloquea duplicados y el máximo de diez. Las flechas reordenan localmente; borradores admiten eliminación y publicados admiten sustitución en la misma posición sin persistir estados intermedios. El usuario puede cancelar una sustitución.
- Guardar envía una única lista completa por `PUT /award-genres/:genreId/editions/:editionId/discs`. Borradores admiten cero a diez; publicados solo permiten guardar diez. Las mutaciones actualizan el detalle cacheado e invalidan género, lista de géneros y resumen de ediciones. Los errores mantienen el borrador local.
- Publicar y retirar publicación usan `PATCH /award-genres/:genreId/editions/:editionId` con `{ isPublished }`, confirmación y bloqueo por cambios pendientes. Publicar requiere diez discos persistidos; retirar conserva la selección. Guards de ruta y `beforeunload` avisan de cambios sin guardar.
- La selección remota no expone año de lanzamiento en su DTO. No se hicieron escrituras contra producción ni smoke test conectado al backend desplegado.

## Verificaciones AWD-F02

- Pruebas focalizadas Awards + permisos + agrupación Sidebar: **30 aprobadas**; cubren carga, adición/duplicados, orden local y array completo, borrado draft, sustitución publicada, bloqueo con menos de diez, error de guardado, publicación/retirada, selección vacía, límite de diez, invalidación y permisos.
- Suite completa: **1.732 aprobadas y 3 fallidas** en 260 archivos; las tres fallas son las conocidas de Calendario en `SidebarMenuPermissions.test.ts` (visibilidad `/calendar` para `user`/`collaborator` y estado activo). No se tocó Calendario.
- Typecheck, build y ESLint focalizado: aprobados. `pnpm lint` global falla con 626 errores repartidos por el frontend; no se revisaron ni modificaron dentro de esta iniciativa. Prettier de archivos afectados y `git diff --check`: aprobados. Build conserva avisos de Browserslist, minificación `.flex-[2]` y chunks grandes.
- Gates `cycles`, `identity:boundaries` y `markdown:links:delta`: informativos. Reportan los hallazgos preexistentes documentados en F01 y no pueden comparar con `HEAD` local bajo estos cambios; no se atribuyen al trabajo de Awards. No se afirma una ejecución real de GitHub Actions.

## Revisión y pendientes

- AWD-F02 queda **EN REVISIÓN**. La validación visual y funcional manual queda para revisión de esta entrega.
- AWD-F03 sigue **PENDIENTE** y no se inicia sin aprobación expresa. AWD-W01 sigue **PENDIENTE**.
- Revisar con backend desplegado la respuesta administrativa y el comportamiento de publicación antes de la aceptación final; el código contractual se cotejó localmente y el backend no se modificó.
