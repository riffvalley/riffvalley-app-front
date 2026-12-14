# Tops — gestión anual frontend

**Estado:** TOP-F01, TOP-F02 y TOP-F03 completadas. Desarrollo frontend aceptado definitivamente el 2026-12-14.

**Repositorio:** `riffvalley-app-front`
**Rama:** `feat/tops-front`
**Base:** `origin/main` (`f71eb7630cb7e736631f473f043380c2f34601b4`)

## Estado inicial y auditoría acotada

- El checkout inició limpio en `feat/tops-front`, en `f71eb76`, igual a `origin/main`.
- `origin/beta` y `origin/main` divergen solo en documentación comunitaria: `main` tiene dos commits exclusivos y `beta` cuatro. No hay archivos de aplicación distintos en ese delta; se conserva `main` como base solicitada.
- La arquitectura modular tiene capacidades bajo `src/modules/`; Editorial incluye `reunions/` y `lists/`, organizadas por `api/`, `application/`, `types/` y `presentation/` según el owner.
- Rutas con `meta.requiresRole: "riffvalley"` y `hasMinimumRole` aplican la jerarquía existente. `routes.json` del Sidebar filtra las entradas por `requiredRole` y `type`.
- La referencia funcional más cercana es Reuniones para API, consultas administrativas y sesión. `ListQueryStatus` marca el patrón de carga/error, pero su texto se refiere a listas; Tops conserva el patrón accesible con mensajes propios.
- No se encontró una tabla genérica con owner transversal: `TopsTable.vue` es local al módulo y usa tabla semántica con scroll horizontal en pantallas estrechas.
- `/disc-list`, `DiscListAutocomplete.vue` y `useDiscListSuggestions` son las referencias de búsqueda remota de discos; TOP-F01 no consulta discos por fila porque el listado usa la proyección administrativa del backend.
- El selector anual existente de Mejores del Mes solo ofrece cinco años y usa la zona local; no representa la regla dinámica de Tops y no se modificará.

## Contrato administrativo

Fuente: `riffvalley-app-back/roadmap/tops/tops-crud.md`, versión integrada por el PR #225. El contrato de `GET /api/tops` admite `year` obligatorio y filtros opcionales `q` e `isPublished`; la pantalla actual envía solo `year`, conforme a la revisión visual solicitada. La respuesta es un array administrativo ordenado por `date ASC, id ASC`, con `date` calendario `YYYY-MM-DD`, `status` derivado por backend y la proyección de disco (`name`, `artistName`, `image`). No se consume el endpoint público de WordPress ni se recalculan estados en frontend.

## Componentes y patrones seleccionados

- Navegación: `src/router/index.ts` con `requiresRole: "riffvalley"`; `src/layouts/default/components/routes.json` con `type: "riff-valley"`, `requiredRole` y `fa-ranking-star`, inmediatamente debajo de «Lanzamientos Nacionales». El router conserva los guards y las rutas de acceso directo.
- Transporte y contrato: cliente compartido `@services/api/api`, `api/topsApi.ts` y `types/top.ts`; TOP-F01 tipa solo la proyección de lectura necesaria.
- Consultas: TanStack Query en `application/topsQueries.ts`, con año y usuario/generación/rol en la clave, petición cancelable y comprobación de sesión antes y después de recibir respuesta.
- Presentación: `TopsManagementView.vue` compone el selector anual y el estado de consulta; `TopsYearSelector.vue` recibe/actualiza el año; `TopsTable.vue` presenta fechas calendario, portada o placeholder, disco/artista y los dos estados separados.
- Año: `topYear.ts` centraliza 2020, Europe/Madrid y el formato de fecha; `useTopYearFilter.ts` actualiza las opciones y el año por defecto al cambiar de año.

## Auditoría TOP-F02 y selección de patrones

- Para búsqueda se reutiliza `useDiscListSuggestions` desde la entrada pública `src/modules/catalog/discs/index.ts`; la búsqueda API aplica debounce, caché y consulta remota. `DiscListAutocomplete.vue` aporta el patrón accesible y la proyección de portada/título/artista. `SearchableSelect.vue` se evaluó, pero su filtrado es local sobre opciones recibidas y solo presenta una etiqueta textual, por lo que no cubre el catálogo remoto ni las portadas requeridas.
- Para formularios se reutiliza el estilo y el ciclo accesible de diálogo de `RadarDiscEditModal.vue`; para confirmación, el patrón de foco y escape de `DeleteConfirmModal.vue`. El diálogo genérico de calendario no admite el tipo Top y sus mensajes describen otras entidades, así que Tops mantiene un diálogo pequeño con el mismo patrón.
- Las notificaciones siguen `vue-sonner`, disponible en el layout. Las operaciones y la carga de detalle extienden TanStack Query y la separación API/consulta ya adoptada por Tops. `services/imports/imports.ts` confirma el uso existente de `FormData` con campo `file` y cabecera multipart.
- La imagen del disco se conserva como proyección del catálogo. La portada del reel usa exclusivamente `reelCoverUrl`, un archivo temporal de previsualización liberado al sustituirlo o cerrar el diálogo y operaciones independientes de PATCH.

## Verificaciones iniciales

- Node `v26.13.0`, pnpm `12.19.0`.
- Typecheck: aprobado.
- Lint global: 626 errores preexistentes en el baseline.
- Ciclos: un componente de ciclos productivos solo de tipos preexistente; comparación local informativa por referencia base/head no resuelta.
- Fronteras Identity: un hallazgo `private-import` preexistente en Dashboard; comparación local informativa.
- Suite completa: 241 archivos y 1645 pruebas pasan; 3 pruebas preexistentes fallan en `SidebarMenuPermissions.test.ts` (acceso a Calendario para `user`/`collaborator` y clase activa). La ejecución se inició antes de modificar el Sidebar para Tops.
- Build: aprobado; conserva warnings preexistentes de Browserslist, una clase CSS `.flex-[2]` y chunks mayores de 500 kB.

## Tareas

| Tarea                                                | Alcance                                                                                                                                                                                                                               | Estado         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| **TOP-F01 — Navegación, integración API y listado**  | Ruta y menú con rol mínimo Riff Valley; contratos y consulta administrativa anual; selector dinámico 2020–año actual en Europe/Madrid; listado responsive con estado público y confirmación separados; pruebas y verificación visual. | **COMPLETADA** |
| **TOP-F02 — Detalle, CRUD, imágenes y validaciones** | Detalle y operaciones de crear, editar, eliminar y gestionar portada según el contrato backend; selección de discos y validaciones editoriales.                                                                                       | **COMPLETADA** |
| **TOP-F03 — Auditoría, aceptación visual y cierre**  | Auditoría final acotada, evidencia de aceptación funcional y visual, verificaciones y cierre del bloque frontend.                                                                                                                     | **COMPLETADA** |

## Resultado TOP-F01

- Navegación `/tops` bajo `riffvalley` y superiores; menú «Tops» en la sección Riff Valley con icono `fa-ranking-star`. No se añadieron acciones CRUD.
- Listado conectado exclusivamente a `GET /api/tops` mediante el cliente HTTP común. La consulta envía solo `year`; la API administrativa conserva los parámetros opcionales `q` e `isPublished`, que no se exponen en la pantalla.
- Selector dinámico descendente desde 2020 hasta el año de Europe/Madrid. Revisa el reloj cada minuto y, al cambiar el año, añade la opción y actualiza la selección solo si seguía el año actual.
- Las claves de Query separan año, usuario, generación de sesión y rol. Se comprueba la sesión antes y después de resolver cada petición; no se conservan resultados de otro año como placeholder.
- La tabla conserva el orden del backend y presenta la proyección del disco sin consultas adicionales. `status` y `isPublished` se muestran como señales independientes. Las fechas `YYYY-MM-DD` se formatean como calendario en UTC.
- Se muestran carga, reintento/error recuperable, vacío, imagen o placeholder y expiración de sesión según la integración compartida de Identity/HTTP.

## Verificaciones TOP-F01

- Pruebas focalizadas Tops/router: 30 aprobadas. Sidebar: las cuatro pruebas nuevas de visibilidad pasan.
- Suite completa final: 250 archivos, 1.679 pruebas aprobadas y 3 fallidas. Son las mismas fallas de baseline en `SidebarMenuPermissions.test.ts`: Calendario para `user`/`collaborator` y clase activa. No se modificó ese comportamiento.
- Typecheck y build: aprobados. El build conserva los warnings globales del baseline: Browserslist antiguo, minificación de `.flex-[2]` y chunks de más de 500 kB.
- ESLint focalizado en archivos añadidos/modificados: sin diagnósticos. El lint global del baseline reportó 626 errores preexistentes.
- Ciclos: un ciclo de tipos preexistente. Fronteras Identity: un `private-import` preexistente desde Dashboard. Las comparaciones de delta de ambos gates son informativas porque el árbol no está committeado y el checker no puede resolver local `HEAD` como referencia de comparación.
- Prettier para archivos afectados y `git diff --check`: aprobados.
- Detector Impeccable: `[]` en las tres superficies nuevas. `impeccable audit` no está implementado por la instalación de CLI actual (`Unknown command`), así que no se declara un audit automático.
- Revisión visual local con cuatro filas simuladas solo en un harness temporal retirado después de la captura: escritorio 1440×1000 en claro y oscuro; móvil 390×844 en claro. Se corrigió la alineación centrada heredada del estilo global. La tabla móvil usa scroll horizontal accesible.

## Revisión local

Ejecutar `pnpm dev`, iniciar sesión con una cuenta Riff Valley o superior y abrir `/tops`. Producción estaba vacía al iniciar esta tarea, por lo que se espera el mensaje vacío; las filas y los cuatro pares de estados se validan con fixtures de test y con la captura local simulada. El selector de año es el único control de filtro. No se escribieron registros contra producción.

TOP-F01 fue aceptada visual y funcionalmente por el usuario el 2026-12-14. Sus verificaciones locales quedan registradas arriba. No se hizo commit, push, merge ni despliegue.

## Resultado TOP-F02

- La ruta y el menú aceptados de TOP-F01 se conservan; Tops permanece en «Riff Valley», inmediatamente debajo de «Lanzamientos Nacionales».
- `api/topsApi.ts` implementa detalle, creación, PATCH parcial, eliminación, subida multipart del campo `file` y retirada de portada. La proyección administrativa incluye `reelCoverUrl`, estado backend, confirmación interna y disco asociado.
- `application/topOperations.ts` contiene la query de detalle y mutaciones TanStack Query. Sus claves separan usuario, generación de sesión y rol; las operaciones actualizan detalle e invalidan variantes de listado solo en la sesión solicitante.
- `TopsEditorDialog.vue` comparte creación rápida y edición completa; PATCH envía únicamente campos cambiados y usa `null` al limpiar enlaces. Fecha es calendario del año seleccionado, `status` se muestra solo lectura y `isPublished` mantiene su etiqueta interna separada.
- `TopDiscPicker.vue` reutiliza la búsqueda remota con debounce y caché de Catálogo desde su entrada pública; muestra título, artista y portada sin cargar el catálogo completo.
- Portada reel independiente: validación JPEG/PNG/WebP ≤2 MiB, preview local con liberación de URL temporal, y operaciones PUT/DELETE separadas del PATCH. La portada anterior se mantiene cuando una sustitución falla.
- `TopsTable.vue` presenta acciones de editar/eliminar. El borrado requiere confirmación, no es optimista y conserva el diálogo con error si el endpoint falla. Éxitos y fallos se comunican con `vue-sonner` y mensajes inline recuperables.
- No se ejecutó ninguna escritura contra el backend desplegado. Los datos visuales se usaron solo en un harness local temporal, ya retirado.
- A petición del usuario durante la revisión, el listado queda con el selector de año como único filtro; se retiran búsqueda y filtro de confirmación. La confirmación interna aparece bajo la cabecera «Confirmación» con interrogación/check, y las acciones usan iconos con etiquetas accesibles.
- Se elimina el texto auxiliar del encabezado de Tops.

## Verificaciones TOP-F02

- Tests focalizados Tops y permisos: 52 tests aprobados en 12 archivos (incluye contrato API, validación, selector, formularios, mutaciones/invalidation, acciones y guard de ruta).
- Suite completa con Node `v24.22.1` y pnpm `11.28.8`: 255 archivos, 1.702 tests aprobados y 3 fallidos. Son las mismas fallas de baseline en Calendario registradas en TOP-F01: acceso `/calendar` para `user`/`collaborator` y estado activo.
- Typecheck, ESLint focalizado, Prettier focalizado y `git diff --check`: aprobados. Build aprobado; conserva warnings globales de Browserslist, minificación de `.flex-[2]` y chunks superiores a 500 kB.
- Gate de ciclos: un ciclo de tipos preexistente entre `services/articles`, `contents`, `riff-valley-playlists` y `videos`. Fronteras Identity: un `private-import` preexistente desde Dashboard. Las comparaciones de delta son informativas porque no hay `HEAD` local committeado.
- Revisión visual local con fixtures temporales: escritorio para listado, creación y edición; móvil para listado y diálogo de edición oscuro. Se corrigió el campo oculto del selector y la alineación de acciones detectados durante la revisión. El detector automático Impeccable de la integración no señaló hallazgos; su CLI no está disponible en `PATH`.

## Revisión TOP-F02

Para revisar sin ejecutar escrituras automáticas, iniciar `pnpm dev`, entrar con una cuenta Riff Valley o superior y abrir `/tops`. La validación manual contra el backend desplegado puede seguir este orden:

1. Crear un top real autorizado con título, disco y fecha del año seleccionado; comprobar que aparece en el listado.
2. Abrir la edición y cambiar título, disco y/o fecha; comprobar la respuesta y el estado público del backend.
3. Añadir y guardar URL de artículo e Instagram; limpiar cada una y confirmar que se elimina.
4. Seleccionar una portada de reel, verificar preview/subida y URL visible, sustituirla y retirarla.
5. Cambiar la confirmación interna con una fecha futura y una fecha ya alcanzada; `status` debe continuar dependiendo exclusivamente de la fecha.
6. Consultar `GET /api/tops/public?year=YYYY` cuando corresponda para revisar la proyección pública y el cambio editorial por fecha.
7. Eliminar únicamente un registro cuya retirada haya autorizado quien valida.

No se automatizaron estas escrituras, no hay harness ni registros simulados persistentes en producción, y no se incorporaron credenciales al frontend.

TOP-F02 fue aceptada por el usuario el 2026-12-14. El usuario confirmó pruebas smoke desde el frontend local contra el backend desplegado: creación correcta y modificación correcta. No se atribuyen a esa validación operaciones o campos más específicos. No se hizo commit, push, merge ni despliegue.

## Resultado TOP-F03 — Auditoría final

- **Estado:** COMPLETADA. TOP-F01 y TOP-F02 siguen completadas y aceptadas. No hubo cambios de backend. A petición del usuario durante el cierre, la confirmación interna ahora se puede alternar directamente desde el listado usando el PATCH existente.
- **Rama/base:** `feat/tops-front`, base inicial `f71eb76`; cambios de TOP-F01/F02 preservados.
- **Contratos:** cotejados en modo lectura con la documentación y el código del PR backend #225 (`riffvalley-app-back`, `feat/tops-crud`, mergeado). Las siete rutas administrativas coinciden: listado y detalle GET; creación POST; PATCH parcial; borrado DELETE `204`; PUT multipart con campo `file`; DELETE de portada. La lista envía únicamente `year`; el backend admite además `q` e `isPublished`. PATCH distingue campo omitido de `null` para enlaces; el frontend manda solo cambios y usa `null` al limpiar. El DTO de creación requiere título, `discId` y fecha, con enlaces opcionales; `isPublished` se inicializa a `false` en backend. La respuesta administrativa devuelve `reelCoverUrl`, estado backend, `isPublished` y proyección del disco; no devuelve `coverKey` ni credenciales. Tops usa exclusivamente el cliente HTTP común. El GET público `/api/tops/public?year=YYYY` es backend-only en este frontend y no se añadió consumo nuevo.
- **Hallazgos y correcciones:** `artistName` podía ser `null` en el DTO administrativo backend, mientras que el tipo frontend lo declaraba siempre como `string`; el tipo se corrigió a `string | null`. La validación frontend admitía URL con usuario/contraseña aunque el backend las rechaza; ahora las rechaza también y hay una prueba de regresión. No se encontraron otros campos inventados ni incompatibilidades de transporte.
- **Negocio:** el selector usa años dinámicos desde 2020 hasta el año actual de `Europe/Madrid`, selecciona el actual y no ofrece futuros. Las fechas `YYYY-MM-DD` se mantienen como fechas civiles y se formatean en UTC para evitar desplazamientos. `status` llega del backend y el frontend no lo recalcula; `isPublished` es confirmación interna independiente y no restringe la fecha. Portada de disco sigue siendo catálogo; portada de reel es independiente. Se admiten JPEG/PNG/WebP hasta 2 MiB; 9:16 es recomendación. La manipulación de R2 permanece en backend.
- **Arquitectura y rendimiento:** Tops conserva capas presentación/aplicación/API/tipos, Query para estado remoto y cliente HTTP compartido; Catálogo se consume por `src/modules/catalog/discs/index.ts`. La búsqueda remota reutiliza la entrada pública y el debounce de Catálogo, sin descargar el catálogo ni hacer consultas por fila. Query diferencia usuario, generación de sesión, rol y año; las mutaciones actualizan detalle e invalidan listados de la sesión correspondiente. No se añadieron stores, dependencias, polling, consultas duplicadas ni abstracciones adicionales. Los timers, listeners y URLs temporales se limpian al desmontar/cerrar.
- **Seguridad y fallos parciales:** ruta y menú requieren `riffvalley` o superior; los tests cubren el acceso directo, roles inferiores y expiración local de sesión. El backend sigue siendo la autoridad de permisos. HTTP 401/403/404 y errores de red muestran mensajes recuperables; las operaciones solo notifican éxito después de resolver. El PATCH editorial y la gestión de portada son peticiones separadas y la UI informa cada resultado por separado; no se presentan como transacción atómica. Un fallo de subida conserva la portada anterior según el ciclo de vida implementado en backend.
- **Accesibilidad y revisión visual:** se revisaron etiquetas, roles, foco inicial/restaurado, cierre con Escape, contención de Tab, estados `disabled`, errores `role=alert` y `status`, control de confirmación como botón nativo con nombre dinámico y `aria-pressed`, y colores claro/oscuro en las superficies. El botón se desactiva durante el PATCH y expone el error si falla. La evidencia visual previa aceptada se conserva: TOP-F01 capturó escritorio claro/oscuro y móvil claro; TOP-F02 capturó listado, creación y edición en escritorio y listado/edición móvil oscuro. El detector mecánico Impeccable devolvió `[]` en las seis superficies; tras el botón también devolvió `[]` para vista y tabla. El comando `impeccable audit` no está implementado en la versión instalada (`Unknown command`); no se hicieron capturas nuevas en esta auditoría.
- **Código temporal:** no se encontraron logs de depuración, datos simulados permanentes, harness persistente, TODO temporal ni archivos temporales atribuibles a Tops. Las fixtures existentes en pruebas se conservan. No se eliminó código, pues no se encontró código innecesario introducido por la iniciativa.

### Validación manual del backend desplegado

El usuario comunicó el 2026-12-14 que completó satisfactoriamente las pruebas manuales de integración contra el backend desplegado. Se registra la aceptación global sin atribuir pasos u operaciones concretos que no se hayan detallado en el mensaje.

Las pruebas frontend automatizadas usan mocks y verifican contratos HTTP, parámetros, mapeos multipart, PATCH/null, invalidaciones y estados; no escriben ni validan producción. El PR #225 contiene pruebas backend automatizadas de autorización/CRUD, ciclo de vida de portada, integración aislada PostgreSQL y el contrato público. La validación manual comunicada por el usuario completa la comprobación de integración desplegada.

No se ejecutaron escrituras contra producción ni se modificaron/eliminaron registros del usuario.

### Verificaciones TOP-F03

- Node `v24.22.1`, pnpm `11.28.8`.
- Suite focalizada Tops y guard de ruta: **56 pruebas aprobadas en 12 archivos**. Pruebas de menú para Tops: **4 aprobadas**; las restantes 17 pruebas del archivo se omitieron en la ejecución filtrada.
- Suite completa: **1.705 aprobadas y 3 fallidas en 254 archivos**. Son las tres fallas de baseline en Calendario de `SidebarMenuPermissions.test.ts` (acceso para `user`/`collaborator` y clase activa); no son regresiones de Tops. La suite confirmó los mismos fallos históricos de TOP-F02.
- Typecheck: aprobado. ESLint focalizado: sin diagnósticos. Prettier para archivos afectados: aprobado. `git diff --check`: aprobado. Build: aprobado; conserva warnings globales de Browserslist obsoleto, minificación de `.flex-[2]` y chunks mayores de 500 kB.
- Gate de ciclos: un ciclo de tipos histórico entre `articles`, `contents`, `riff-valley-playlists` y `videos`; no hay ciclo que incluya Tops. Fronteras Identity: el único hallazgo sigue siendo el private-import histórico de Dashboard. La comparación delta es informativa porque el árbol está sin commit y no se puede resolver local `HEAD` como referencia fiable.
- Fixtures de ciclos (14 módulos) y de fronteras Identity: aprobados. ESLint global permanece fuera de alcance; el baseline histórico registra 626 errores. No se ejecutó el lint global para no mezclar deuda ajena con el gate focalizado.
- Checker Markdown global: 6 enlaces rotos preexistentes en roadmaps de Catálogo/Dashboard/Roles; ninguno pertenece a Tops. La comprobación de archivos afectados por Prettier y `git diff --check` pasan.
- Detector Impeccable: `[]`. No se pudo ejecutar su auditoría completa porque la CLI instalada no incluye el comando `audit`.

### Alcance y estado final

La implementación frontend cubre la gestión administrativa anual y es compatible con los contratos integrados del backend, sin cambios adicionales necesarios en backend para integrar Tops. El usuario aceptó definitivamente TOP-F03 y comunicó satisfactoriamente la integración manual contra el backend desplegado el 2026-12-14. Se conserva la deuda técnica preexistente descrita arriba. El desarrollo del frontend de Tops queda **CERRADO**; no se inician plugins de WordPress ni nuevas tareas.

### Cierre definitivo — 2026-12-14

- TOP-F01, TOP-F02 y TOP-F03: **COMPLETADAS** y aceptadas.
- Validación manual contra el backend desplegado: satisfactoria, comunicada por el usuario.
- TOP-F03 corrigió la nulabilidad de `artistName`, alineó la validación de credenciales en URLs y añadió el control inline de confirmación solicitado por el usuario, con pruebas de regresión.
- La rama queda preparada para solicitar integración mediante PR. En la comprobación previa a la publicación, `origin/main` permanece en `f71eb76`; `origin/beta` está en `e161ca6`. La divergencia entre ambas ramas afecta a `roadmap.md` y documentación de Comunidad, sin cambios de aplicación de Tops.
- No se ha integrado ni desplegado esta rama.
