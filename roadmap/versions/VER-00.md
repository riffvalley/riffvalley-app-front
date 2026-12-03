# VER-00 — Especificación y roadmap unificados de Versions

**Estado:** COMPLETADA Y CERRADA documentalmente; decisiones D-01–D-20 aceptadas por el usuario el 2026-12-01. No autoriza ni inicia implementación; VER-B01 permanece preparada y pendiente.

**Repositorios base:** frontend `beta`; backend `main`.

**Fuente de verdad:** este documento consolida la especificación funcional y el plan de trabajo para Versiones, Kanban, Backlog y aportaciones públicas e internas. El historial de MGT se conserva en [`admin-feedback-versions-news-audit.md`](../admin-feedback-versions-news-audit.md); no se duplica aquí su evidencia ni se cambian sus estados históricos.

## 1. Propósito y límites

VER-00 une el flujo de aportaciones públicas ya existente con un flujo interno para reportes de desarrollo editorial. La solución debe reutilizar contratos y componentes donde exista semántica compartida, mantener separados los datos públicos e internos y evitar un sistema genérico de tickets.

Esta entrega fija el estado auditado, las decisiones aceptadas, las dependencias y los criterios futuros de aceptación. No modifica código, modelos, APIs, datos ni migraciones.

## 2. Evidencia y auditoría de referencia

### Ramas y límites de comprobación

- Frontend inspeccionado en `beta`.
- Backend inspeccionado por referencias Git: `origin/main` en `cbe200a82c35`; también se comprobó la referencia local `main` (`1aa7a09`). El checkout PERF revisado antes es antecesor de `origin/main`. No hay diferencias en las rutas funcionales auditadas de Versions, Suggestions o sus migraciones entre esas referencias.
- Las conclusiones sobre código son estáticas. No se verificaron las rutas contra una API viva, el esquema instalado, datos de producción, ejecuciones GitHub Actions ni comportamiento visual renderizado.
- Los estados de despliegue, las migraciones ya aplicadas y las comprobaciones manuales de usuario no se infieren del código.

### Modelo y contratos actuales

| Capacidad | Evidencia actual | Implicación para VER |
|---|---|---|
| Versiones | Backend `src/product/versions/entities/version.entity.ts`; estado `en_desarrollo`/`en_produccion`, fecha, notas, enlace, `publishedAt`, `isActive` e ítems. Nombre único. | El estado de producción, la activación y la fecha publicada son campos distintos hoy. VER define una publicación coherente que los actualice conjuntamente. |
| Ítem | Backend `src/product/versions/entities/version-item.entity.ts`; tipo, descripción, `scope`, prioridad, `branch`, `todo/in_progress/in_review/done`, versión opcional y responsables opcionales. | Backlog es un ítem sin versión; la tabla actualmente exige branch y el DTO también la valida como obligatoria. La rama opcional aprobada requiere un cambio contractual/esquema planificado. |
| Aportación | Backend `src/product/suggestions/entities/suggestion.entity.ts`; autor, título, descripción, tipo, categoría, prioridad, estado, motivo, fechas y `versionItemId` opcional. Categoría y autor admiten nulos. | Se reutiliza como registro de una aportación/report. No se debe mezclar `Requests`, que es una capacidad distinta de solicitudes de discos. |
| Vínculo actual | `Suggestion.versionItemId` es `ManyToOne` a `VersionItem`. Migración `1774800000000-CreateSuggestion` crea FK con `ON DELETE SET NULL`; `VersionItem.version` usa `ON DELETE CASCADE`. | Una aportación puede apuntar a cero o un ítem; un ítem puede recibir múltiples aportaciones. El vínculo actual ocurre junto con `done`, no durante planificación. No hace falta una nueva relación para reutilizar la cardinalidad existente. |
| Prioridad | `VersionItem.Priority` incluye `suggestion`; el Backlog actual también la representa. El tablero de tres prioridades aprobado no incluye ese valor. | La prioridad histórica `suggestion` debe conservarse sin una migración destructiva; se propone mapear visualmente a Baja y no reescribirla al leer. |
| `scope` | `VersionItem.scope` es `varchar(100)` opcional y se valida como texto. En los checkouts inspeccionados solo se almacena, transporta y devuelve; no se encontró semántica, catálogo, filtro ni uso de autorización. | No usarlo como discriminador público/interno ni como garantía de privacidad. Una etiqueta libre no es una política de acceso. |
| Roles backend | `ValidRoles`: `user < collaborator < riffvalley < superadmin`; `@Auth(minimumRole)` aplica la jerarquía. El roadmap vigente de Roles señala que `collaborator` no alcanza operaciones editoriales. | “Editor” aún debe mapearse a un rol concreto. No asumir que significa `collaborator`. |
| Categorías Feedback | MGT-2a establece nueve categorías públicas fijas; `category` es nullable y acepta históricos sin categoría. MGT-2 excluye categorías para Wiki, Editorial y herramientas internas. | Mantener intacto el catálogo público y usar el catálogo interno ya aprobado, sin reutilizar su enum. |
| Historia | Entidades conservan `createdAt`/`updatedAt`, `Suggestion.rejectionReason` y los enlaces actuales; no hay bitácora general de transiciones. | El roadmap no añade historial de auditoría salvo nueva decisión. |

### Permisos y rutas actuales

En backend `origin/main`, `@Auth` protege solo métodos/clases donde se declara; no se encontró un guard global que proteja implícitamente los demás controladores. Las mutaciones administrativas de Suggestions y Versions requieren `superadmin`; crear una sugerencia y consultar `/suggestions/my` requieren sesión y el listado propio se filtra por `userId`.

En el controller de Versions disponible, lecturas como `GET /versions/dev`, `/versions/items`, `/versions/current/items`, `/versions`, `/:id` y `/:versionId/items` no llevan `@Auth`. Estas rutas se usan también desde vistas de gestión y algunas respuestas contienen backlog, tareas o asignaciones. Hallazgo **confirmado en el código de `origin/main`**, no verificado en ejecución. VER-B01 debe clasificar cada lectura y conservar públicas únicamente las proyecciones expresamente seguras.

Rutas de implementación comprobadas: backend `src/product/versions/versions.controller.ts` y `versions.service.ts` (incluye `GET /versions/public`, `GET /versions/production/paginated`, CRUD de items/versiones y `PATCH /versions/:id/active`); backend `src/product/suggestions/suggestions.controller.ts` y `suggestions.service.ts` (create, `GET /suggestions`, `/my`, `PATCH` de prioridad/estado, `done`, `reject`, `read` y delete). Los paths están expresados bajo el prefijo `/api` configurado por la aplicación. DTOs/entities viven en sus subdirectorios `dto/` y `entities/`.

El proyecto configura `synchronize: false`; cualquier cambio de esquema necesitará migración y rollout planificado. No se ejecutó ni se generó migración en VER-00.

### Ciclo de vida y consistencia actuales

- `PATCH /suggestions/:id/done` guarda el vínculo opcional y pone la aportación en `done`. El DTO general de edición no permite modificar el vínculo por separado.
- Rechazar una aportación `done` falla; reabrir una `done` también falla. Reabrir una rechazada vuelve a `in_progress` y elimina su motivo anterior.
- Borrar un ítem deja `Suggestion` con FK nula; el estado no se reajusta. Borrar una versión en desarrollo elimina ítems en cascada, con el mismo efecto sobre la relación de Suggestions.
- No se permite borrar una versión en producción, pero el servicio permite crear, actualizar, mover y borrar sus ítems. La condición de producción no protege el contenido.
- La publicación comprueba que los ítems cargados estén `done`; creación y publicación no forman una transacción serializada con las modificaciones de ítems. No se observó una restricción de BD que garantice una única versión `en_desarrollo` ante concurrencia.
- `isActive` y `status` son independientes. `/versions/public` filtra por `isActive`, pero el historial paginado de notas filtra por producción. Activar no exige estado de producción y la ruta normal de publicación no activa automáticamente.
- Las notas de versión (`Version.notes`) son texto manual; Patch Notes presenta además ítems agrupados. No se encontró publicación automática en Telegram ni integración con Git o despliegue. Branch es texto, no prueba de una rama real.
- En el formulario actual de creación de ítem Kanban se elige prioridad, pero el manejador no la incluye en el payload; la entidad aplica `medium` por defecto. Hallazgo estático confirmado en frontend `beta`.
- Versions frontend reside en `src/views/versions/ManageVersions.vue`, `VersionKanban.vue`, `PublicVersion.vue`, `components/KanbanBoard.vue`, `components/BacklogPanel.vue` y `src/services/versions/versions.ts`. Feedback tiene owner modular `src/modules/feedback`; `presentation/views/FeedbackManagementView.vue`, `FeedbackView.vue`, `FeedbackFormModal.vue` y `FeedbackHistoryCard.vue` consumen API/application en el mismo módulo. La carga de items para Feedback pasa por `src/services/versions/currentVersionItems.ts`.
- El Kanban usa cuatro estados; las clases no tienen pares oscuros suficientes, el layout conserva `grid-cols-4` y un Backlog fijo `w-80`, y el drag-and-drop carece de alternativa explícita de movimiento. Gestión no separa carga/error/vacío. Son hallazgos de código/estructura; no se hizo medición de contraste ni prueba de navegador.

### Flujo existente observado

```mermaid
flowchart LR
  U[Usuario] -->|POST /suggestions| S[Suggestion pendiente]
  U -->|GET /suggestions/my| M[Mis aportaciones]
  A[Administrador] -->|GET /suggestions| S
  A -->|PATCH /suggestions/:id/done, opcional versionItemId| R[Suggestion resuelta]
  K[Kanban] -->|CRUD /versions/items| I[VersionItem]
  I --> V[Version]
  R -. versionItemId .-> I
  V -->|publicación| P[Version en producción]
```

El usuario crea y consulta sus aportaciones. El administrador puede moderar/priorizar y cambiar su estado; la asociación con un ítem se persiste en la acción `done`, por lo que actualmente equivale a resolver y vincular en una sola operación. El Kanban mantiene tareas y versiones por separado. Publicar comprueba el estado de tareas, pero no cambia aportaciones ni realiza Git/despliegues. El diagrama resume contratos observados en código; no implica que se hayan probado en un entorno vivo.

### Matriz de los casos públicos auditados (A–J)

| Caso | Estado actual | Evidencia y límite observado |
|---|---|---|
| A. Incorporar un bug a una versión | **Parcial** | Se puede vincular el reporte al resolverlo con un `VersionItem`; no hay acción separada para aceptarlo, crear la tarea y dejarlo pendiente mientras avanza por Kanban. |
| B. Tres reportes, un único ítem | **Parcial** | `ManyToOne` permite múltiples Suggestions por ítem, pero el flujo operativo actual vincula al completar cada reporte; no hay consolidación/vinculación como acción independiente. |
| C. Convertir sugerencia en ítem que avanza por Kanban | **Parcial** | Se crea la tarea en Kanban y se puede asociar al marcar la Suggestion como done; el reporte no sigue automáticamente los estados posteriores del ítem. |
| D. Cambiar un ítem de versión | **Funciona con límites** | La gestión Kanban permite mover tareas entre backlog/versiones; backend no bloquea la mutación por publicación, así que puede alterar una versión ya publicada. |
| E. Reabrir un ítem completado | **Parcial** | El estado de tarea admite retrocesos; no hay protección al publicar ni reconciliación automática del estado de aportaciones asociadas. |
| F. Publicar una versión con aportaciones asociadas | **Parcial** | La versión se publica si cumple la validación de sus ítems; publicar no toca Suggestions. En el flujo disponible, la asociación se hizo al resolver y no representa seguimiento abierto. |
| G. Rechazar una aportación vinculada | **No en el flujo normal** | La acción de vincular actual también pone la aportación en `done`; el servicio impide rechazar una `done`. Una FK preexistente puede quedar vinculada por otros medios y carece de una regla de transición explícita. |
| H. Eliminar ítem/versión con relaciones | **Parcial, con pérdida de trazabilidad** | Borrar el ítem pone `versionItemId` a null y conserva el estado de Suggestion; borrar una versión en desarrollo elimina sus ítems en cascada. La versión publicada no se elimina, pero sus ítems sí pueden mutarse/eliminarse. |
| I. Consultar si una aportación se resolvió | **Parcial** | El autor consulta `/suggestions/my` y ve su estado de Suggestion; no existe el estado derivado completo Pendiente/Aceptada/Planificada/En desarrollo/Próximamente/Publicada definido en VER. |
| J. Crear tarea sin aportación previa | **Funciona** | Kanban permite crear `VersionItem` directamente. Hallazgo adicional: la prioridad seleccionada no se incluye en el payload frontend actual y el backend aplica el valor por defecto. |

Las clasificaciones anteriores son inferencias estáticas de los contratos y consumidores revisados. No prueban el despliegue actual ni sustituyen las pruebas de integración previstas en VER-B06 y VER-99.

### Flujos objetivo aprobados

```mermaid
flowchart LR
  U[Usuario] -->|Crear aporte público| S[Suggestion pública]
  A[Superadmin] -->|Crear ítem o vincular| I[VersionItem público]
  S -->|Vínculo independiente| I
  I --> B[Backlog]
  B --> V[Versión en desarrollo]
  V -->|Todos los ítems públicos done| P[Publicar y activar]
  P --> N[Notas públicas: solo ítems públicos]
  A -->|Resolver o rechazar manualmente| S
  P -. no cambia estado de aportes .-> S
```

```mermaid
flowchart LR
  E[riffvalley / superadmin] -->|Crear reporte interno| R[Suggestion interna propia]
  R -->|Pendiente sin ítem| Q[Seguimiento propio]
  SA[superadmin] -->|Crear o vincular ítem interno| I[VersionItem interno]
  R -->|Vínculo de la misma audiencia| I
  I -->|todo| T[Pendiente]
  I -->|in_progress / in_review| D[En progreso]
  I -->|done| C[Completado]
  SA -->|Rechazar con motivo| X[Rechazado: prevalece sobre estado derivado]
  I -. nunca se incluye .-> N[Notas y contratos públicos]
```

En el flujo interno el rechazo es un estado del reporte, no una columna. `Rechazado` prevalece sobre el estado derivado del ítem; para los demás reportes el estado refleja el ítem asociado, y sin ítem es Pendiente.

## 3. Especificación funcional aprobada

### 3.1. Flujo público

Se mantienen todas las decisiones aprobadas en MGT-2 y en la primera solicitud VER-00:

- El usuario puede crear bugs y sugerencias categorizados y consultar su historial en Mis aportaciones.
- El administrador puede crear un ítem directamente o crear uno desde una aportación; también puede vincular una aportación a un ítem existente.
- Varias aportaciones pueden apuntar al mismo ítem. Vincular y resolver son acciones distintas.
- Solo una decisión manual del administrador resuelve una aportación. Puede resolverla asociada a un ítem o como resolución interna sin vínculo.
- Publicar una versión no resuelve aportaciones.
- Al borrar un ítem vinculado, las aportaciones se desvinculan y vuelven a Pendiente. Este comportamiento deberá ejecutarse de forma coherente para todos los vínculos afectados.
- El usuario no ve branches, responsables, datos privados de otras aportaciones ni otra información operativa interna.
- Notificaciones, conversaciones, adjuntos y sistema de tickets quedan fuera de alcance.

Estados mostrados al autor, en este orden de precedencia:

1. **Resuelta** si el administrador la resolvió manualmente.
2. **Rechazada** si el administrador la rechazó explícitamente.
3. **Pendiente** sin ítem vinculado.
4. **Aceptada** si el ítem está en Backlog.
5. **Planificada** si está en una versión y `todo`.
6. **En desarrollo** si el ítem está `in_progress` o `in_review`.
7. **Próximamente** si el ítem está `done` pero la versión no está publicada.
8. **Publicada** si el ítem pertenece a una versión publicada; esto no equivale a Resuelta.

La vista debe mostrar la versión asociada y permitir abrir las notas de una versión publicada desde Mis aportaciones.

### 3.2. Backlog

- Kanban ofrece un panel lateral desplegable, también cuando no hay versión en desarrollo.
- Se agrupa por prioridad Alta, Media y Baja. Se pueden crear ítems directamente sin aportación previa.
- Branch no es obligatoria mientras el ítem esté en Backlog o Por hacer; debe ser válida al entrar en En progreso, En beta o Completado, incluso si se saltan columnas.
- Desde cualquier estado se puede devolver al Backlog un ítem de una versión no publicada; se retira la asociación a versión y se recupera estado `todo`.
- Mover un ítem no elimina ni cambia sus vínculos de aportaciones.
- No se ejecutan operaciones Git. Toda branch se introduce manualmente.

Conservar los registros históricos `suggestion` y proyectarlos como Baja sin modificar el valor persistido. Los nuevos ítems usan Alta, Media o Baja.

### 3.3. Kanban público

Se conservan los estados persistidos: `todo` = Por hacer, `in_progress` = En progreso, `in_review` = En beta, `done` = Completado. Se permiten saltos, retrocesos y reapertura dentro de una versión no publicada. Completado no implica publicación.

Al entrar en En progreso, En beta o Completado la branch manual debe ser válida, incluso con saltos directos. No se requiere en Backlog ni Por hacer. Responsables siguen siendo opcionales. El diseño planificado tendrá cabecera compacta, progreso, cuatro columnas legibles, tarjetas compactas y Backlog desplegable. Debe conservar drag and drop y ofrecer una alternativa explícita de movimiento, con contraste claro/oscuro, responsive y accesibilidad conforme al Design System.

### 3.4. Versiones y publicación

- Como máximo una versión está en desarrollo a la vez.
- Crear y editar una versión de desarrollo incluye nombre, fecha y notas.
- Debe existir al menos un ítem público y todos los ítems públicos deben estar `done`; los internos, aunque sigan abiertos, no bloquean la publicación.
- Publicar activa la versión, la hace visible en el historial público y genera notas solo con ítems públicos. Los ítems internos quedan excluidos también de contadores y contratos públicos.
- Tras publicar se pueden corregir las notas y editar el enlace de Telegram. El número de versión, `releaseDate`, `publishedAt` y los ítems públicos publicados quedan protegidos. No se conserva historial adicional de revisiones de notas.
- Una versión publicada no se elimina. Los ítems públicos no se crean, editan, mueven ni borran; los internos asociados pueden seguir evolucionando sin alterar el contenido público.
- Desactivar una versión la oculta de la superficie pública destacada, pero no de su historial público. No se puede activar una versión en desarrollo.
- Eliminar una versión en desarrollo devuelve sus ítems al Backlog con las aportaciones asociadas conservadas.
- No se hacen operaciones de Git, despliegues ni publicación a Telegram al publicar.

### 3.5. Flujo interno

- La gestión de desarrollo tendrá las pestañas **Público** e **Interno**.
- Los roles `riffvalley` y `superadmin` pueden crear reportes internos y consultar exclusivamente los propios. `user` y `collaborator` no tienen acceso a esa función.
- La gestión global de la pestaña Interno queda reservada a administradores.
- El Kanban interno muestra únicamente **Pendiente**, **En progreso** y **Completado**. El rechazo con motivo es un estado del reporte fuera de las columnas y prevalece sobre el progreso derivado. Sin ítem, el reporte permanece Pendiente.
- Áreas internas fijas: **Editorial**, **Wiki**, **Calendario editorial**, **Importadores**, **Administración**, **Catálogo**, **Infraestructura** y **Otros**. Sus identificadores serán estables según las convenciones del proyecto y no alteran las categorías públicas MGT-2.
- El Kanban interno tendrá tres columnas, prioridades Alta/Media/Baja, filtros sencillos, asociación opcional a versión y branch y responsables siempre opcionales.
- Completar un ítem interno no exige asignarle una versión.
- Los ítems internos nunca se incluyen en notas, contadores ni contratos públicos de versiones. La audiencia se valida en backend; no se filtra solo en frontend.
- Reutilizar tarjetas, modales y Design System. Un único punto de entrada común permite reportar desde herramientas internas y consultar Mis reportes internos; no se añade un formulario independiente por herramienta.
- No se añaden notificaciones ni infraestructura adicional.

## 4. Arquitectura y contratos aprobados

### Reutilización y separación de datos

Las decisiones D-01–D-20 fueron aceptadas por el usuario. La implementación conserva la cardinalidad y entidades actuales, añadiendo clasificación de audiencia con autorización backend:

1. **Conservar `Suggestion` como reporte original** (autor, título, descripción, tipo, categoría/área y estado que ve quien reportó) y **`VersionItem` como tarea de desarrollo**. No copiar ni sobrescribir el reporte al editar la tarea; un ítem puede atender varios reportes mediante la relación existente.
2. Clasificar `Suggestion` y `VersionItem` como `public` o `internal`, validándolo en backend. Los datos existentes se consideran `public` al desplegar el cambio. `scope` sigue siendo texto de alcance de tarea y no controla audiencia ni permisos.
3. Mantener intactas las categorías públicas MGT-2. `Suggestion.category` sigue siendo el campo público. El área interna usa un campo opcional separado (`internalArea`) en el reporte y en el ítem de desarrollo: en `Suggestion` clasifica el reporte original; en `VersionItem` clasifica el trabajo, incluso si se creó sin reporte. Ambos usan el mismo catálogo fijo con IDs estables: `editorial`, `wiki`, `editorial_calendar`, `importers`, `administration`, `catalog`, `infrastructure`, `other`. No se reutiliza `scope` ni se copian valores entre reporte e ítem.
4. Conservar una entidad `VersionItem` y el enlace opcional a `Version`. Los ítems internos pueden quedar ligados a una versión publicada, continuar abiertos y cambiar sin alterar sus notas, contadores ni respuesta pública.
5. Reutilizar `Suggestion.versionItemId`: un reporte puede tener cero o un ítem, y un ítem puede recibir múltiples reportes de la misma audiencia. El backend rechaza asociaciones `public`↔`internal` incompatibles.
6. El reporte conserva su contenido original. Editar el ítem no copia ni modifica título, descripción ni autor del reporte.

### Estados y reglas de vinculación aprobados

Para el reporte interno, sin ítem o con estado `todo` = Pendiente; `in_progress`/`in_review` = En progreso; `done` = Completado. `rejected` con motivo es estado del reporte fuera del Kanban y prevalece sobre la proyección. Para aportaciones públicas se mantienen los estados derivados aprobados, y `Resuelta`/`Rechazada` tienen precedencia sobre ellos.

La implementación no duplica el estado de progreso del ítem en el reporte. Sí conserva el estado explícito de rechazo/resolución del reporte, porque estas decisiones administrativas no se derivan de la tarea.

### Matriz de permisos aprobada

| Actor | Crear aporte público / consultar los propios | Crear reporte interno / consultar los propios | Moderación global de reportes | Gestión global de ítems y versiones | Ver datos internos en contratos públicos |
|---|---:|---:|---:|---:|---:|
| Anónimo | No / No | No / No | No | No | No |
| `user` | Sí / Sí | No / No | No | No | No |
| `collaborator` | Sí / Sí | No / No | No | No | No |
| `riffvalley` | Sí / Sí | Sí / Sí, solo propios | No | No | No |
| `superadmin` | Sí / Sí | Sí / Sí | Sí | Sí | No |

El usuario normal conserva la capacidad pública existente para crear y consultar sus aportaciones. El acceso interno de editores se implementa solo para `riffvalley` y `superadmin`; `user` y `collaborator` quedan excluidos. Toda consulta “propia” deriva el titular de la sesión, no de un `userId` elegido por el cliente. La privacidad se verifica en backend; los guards frontend solo complementan la experiencia.

Las proyecciones públicas usan consultas/DTOs explícitos y excluyen de forma completa los ítems internos, su contenido, autores, responsables y contadores derivados. Esto aplica a Patch Notes, historial e iteraciones públicas, incluso si las entidades tienen relaciones eager.

### Secuenciación, publicación y concurrencia aprobadas

- Publicar exige al menos un ítem público y todos los ítems públicos en `done`. En una escritura atómica se validan y bloquean las filas relevantes, se guardan notas derivadas solo de ítems públicos, `status=en_produccion`, `isActive=true` y `publishedAt`. Los internos no bloquean.
- La audiencia y las asociaciones entre reportes e ítems se validan en servidor; no se permite enlazar audiencias distintas.
- Los cambios de ítems públicos de versiones publicadas se rechazan. Los ítems internos pueden evolucionar después de publicar, pero su respuesta no altera contenido público.
- Eliminar ítem es una transacción que elimina el ítem, desvincula todas sus aportaciones y las devuelve a Pendiente, incluidas las resueltas o rechazadas. La desvinculación manual es una acción distinta: no borra silenciosamente resolución/rechazo.
- Crear versión (una sola en desarrollo), publicación, devolución/eliminación de versión y resolución múltiple mantienen atomicidad frente a errores y concurrencia. Usar locks/constraints apropiados; no añadir workers, Redis ni colas.
- Eliminar una versión en desarrollo devuelve sus ítems al Backlog con IDs y vínculos conservados; operación atómica. No se eliminan versiones publicadas.

Las restricciones de esquema y migraciones se diseñan dentro de las tareas backend; su aprobación y ejecución en entornos reales requieren autorización posterior. No se generó ni ejecutó ninguna migración en VER-00.

## 5. Registro de decisiones aceptadas D-01–D-20

El usuario aceptó las veinte decisiones funcionales y técnicas. El estado aceptado se resume aquí; las reglas completas de comportamiento figuran en las secciones 3, 4 y en los criterios de aceptación por tarea.

| ID | Decisión aceptada |
|---|---|---|
| D-01 | Solo `riffvalley` y `superadmin` crean reportes internos y consultan los propios; solo `superadmin` gestiona globalmente. |
| D-02 | `Suggestion` conserva el reporte original; `VersionItem` conserva la tarea; varios reportes pueden compartir ítem sin alterar el contenido original. |
| D-03 | Estado interno derivado del ítem: sin ítem/todo = Pendiente; in_progress/in_review = En progreso; done = Completado. |
| D-04 | Rechazo interno con motivo fuera de las columnas; prevalece sobre el estado derivado. |
| D-05 | Catálogo interno fijo e independiente: Editorial, Wiki, Calendario editorial, Importadores, Administración, Catálogo, Infraestructura, Otros; IDs estables. |
| D-06 | `scope` sigue como texto de alcance; audiencia explícita public/internal y asociaciones de igual audiencia, validadas en backend. |
| D-07 | Solo tareas públicas bloquean publicación; debe existir al menos una y todas estar completadas. Internas excluidas de notas, contadores y contratos públicos. |
| D-08 | Tareas internas siguen evolucionando después de publicar; las tareas públicas publicadas quedan protegidas. |
| D-09 | Se permite vínculo histórico a ítem público publicado, sin alterar/reabrir/moverlo; resolución manual. |
| D-10 | Resolución manual pública con/sin ítem, independientemente de publicación; publicar no resuelve. |
| D-11 | Borrar ítem desvincula todas las aportaciones y las devuelve a Pendiente atómicamente, incluso resueltas/rechazadas; desvincular manualmente no elimina silenciosamente esos estados. |
| D-12 | Históricos `suggestion` se conservan y muestran como Baja; nuevos ítems usan Alta/Media/Baja. |
| D-13 | Conservar branch al volver al backlog como referencia manual, sin verificación Git. |
| D-14 | Branch válida al entrar en En progreso, En beta o Completado, incluidos saltos; no en backlog/Por hacer. |
| D-15 | Branch y responsables siempre opcionales en flujo interno. |
| D-16 | Resolución múltiple mediante selección explícita y confirmación; conserva vínculos individuales, permite ítems distintos y trata fallos sin parciales inesperados. |
| D-17 | Publicar activa; desactivar oculta de superficie destacada, pero conserva historial público; no activar versiones en desarrollo. |
| D-18 | Tras publicar pueden corregirse notas y enlace Telegram; número, releaseDate, publishedAt e ítems públicos protegidos; sin historial adicional de notas. |
| D-19 | Cada editor ve sus reportes y el progreso común, nunca autores ni datos privados de otros reportes. |
| D-20 | Escrituras atómicas y consistentes ante concurrencia, con transacciones/locks/constraints apropiados y sin infraestructura adicional. |

## 6. Roadmap VER unificado

**Estado tras aceptación:** VER-00 **completada y cerrada** documentalmente. VER-B01a está **completada y cerrada** por aceptación del usuario el 2026-12-01; VER-B01 sigue abierta hasta B01b. VER-B02 y las demás tareas funcionales permanecen pendientes, salvo VER-B01a. Los tests citados son criterios de implementación, no evidencia de VER-00.

### VER-00 — Especificación unificada

- **Objetivo/alcance:** consolidar decisiones aprobadas, evidencia y roadmap de los flujos público e interno.
- **Owner:** planificación cross-repo, documento canónico frontend `riffvalley-app-front/roadmap/versions/VER-00.md`.
- **Dependencias:** auditorías estáticas del frontend `beta` y backend `origin/main@cbe200a`.
- **Aceptación:** fuente única; decisiones D-01–D-20 aceptadas; flujos, permisos, contratos, privacidad, roadmap y mapeo MGT actualizados; índices enlazados; aceptación explícita del usuario registrada.
- **Pruebas/verificación:** links Markdown, `git diff --check`; no código, API, DB ni pruebas funcionales.
- **Exclusiones/riesgos:** no implementa código ni cambia contratos; branches no se combinan ni publican en esta fase.
- **Compatibilidad:** no cambia contratos ni tareas anteriores.
- **Estado:** COMPLETADA Y CERRADA documentalmente el 2026-12-01.

### Backend — `riffvalley-app-back`, base `main`

#### VER-B01 — Seguridad y permisos

- **Objetivo/alcance:** inventariar consumidores reales y clasificar cada ruta Versions/Feedback en pública, sesión propia o administración; proteger lecturas operativas, endpoints internos nuevos y proyecciones públicas en backend. La gestión global de reportes, ítems y versiones corresponde solo a `superadmin`; el acceso interno propio corresponde a `riffvalley` y `superadmin`.
- **Owner:** backend, `riffvalley-app-back`, base `main`. **Dependencias:** VER-00 aceptada. Roles y categorías ya están decididos en D-01/D-05; no queda bloqueo funcional.
- **Clasificación por consumidores:** el usuario confirma que `riffvalley-app-front` es el único consumidor de la API; no hay clientes externos ni integraciones de terceros. Patch Notes consume `GET /versions/production/paginated`. Las lecturas operativas deben requerir `superadmin`. Se mantienen públicas las rutas legítimas de producción con proyección segura. Los helpers frontend `/versions/public/infinite` y `GET /versions/items/:itemId` no tienen callers localizados ni handler backend; no se crean rutas para ellos. Los `PATCH`/`DELETE /versions/items/:itemId` sí existen.
- **Aceptación:** usuario/collaborator no leen ni crean reportes internos; `riffvalley` crea y consulta exclusivamente los propios; `superadmin` gestiona globalmente; Suggestions propias derivan titular de la sesión; respuestas/errores públicos no contienen ítems internos, autores, responsables, backlog ni datos de reportes ajenos. Los consumidores públicos legítimos conservan ruta, disponibilidad y forma compatible.
- **Casos de prueba:** anónimo/user/collaborator/riffvalley/superadmin por endpoint; suplantación con `userId`; superadmin global vs riffvalley propio; consumers Patch Notes y lectura pública; operativas bloqueadas para anónimo/roles no autorizados; proyección con drafts/backlog/reports/items internos; errores sin fugas; contract check de ruta `public/infinite` no implementada.
- **Exclusiones:** guard/frontend como única protección, renombrado general de roles, nueva infraestructura.
- **Compatibilidad:** contrastar las referencias frontend `main` (producción) y `beta`; Patch Notes requiere `id`, `version`, `notes`, `link`, `publishedAt`, `createdAt` e `items[{id,type,description}]`. No mantener campos operativos por compatibilidad externa: el usuario confirma que no existen consumidores externos. `/versions/current/items` y `/versions/dev` son operativas aunque las llamen composables compartidos.
- **Estado actual:** VER-B01a **COMPLETADA Y CERRADA**; VER-B01b pendiente y dependiente de VER-B02. VER-B01 permanece abierta.

#### VER-B01a — Endpoints existentes de Versions y Feedback

- **Estado:** COMPLETADA Y CERRADA el 2026-12-01 por aceptación del usuario.
- **Evidencia:** rama backend `feat/ver-versions-management`; commit `80449af13150ca3c853c9a9f71444c8b162aced7`. Registro de implementación: `riffvalley-app-back/roadmap/versions/VER-B01a.md`.
- **Alcance:** proteger lecturas operativas, conservar las lecturas públicas legítimas y aplicar allowlists de servidor compatibles con Patch Notes en `main` y `beta`.

#### VER-B01b — Permisos del nuevo flujo interno

- **Estado:** PENDIENTE; no iniciar hasta completar VER-B02.
- **Dependencias:** VER-B01a y VER-B02 completa.
- **Alcance:** aplicar permisos a los contratos internos ya clasificados: creación y consulta propia para `riffvalley`/`superadmin`, gestión global solo `superadmin`, sin ampliar acceso a `user`/`collaborator`; comprobar aislamiento por identidad y errores sin filtración.

#### VER-B02 — Modelo de audiencia y áreas

- **Objetivo/alcance:** añadir audiencia explícita public/internal a reportes e ítems y área interna separada con IDs estables; preservar Feedback público MGT-2.
- **Owner:** backend. **Dependencias:** VER-B01a. VER-B01b depende de completar VER-B02.
- **Aceptación:** filas actuales se interpretan como públicas; áreas internas usan únicamente el catálogo aceptado; `scope` no se usa como autorización; se rechazan vínculos entre audiencias distintas.
- **Casos de prueba:** DTO create/read/update por audiencia, históricos/null, ocho áreas válidas y desconocidas, datos existentes clasificados public, relaciones cruzadas rechazadas, projections y contratos legacy.
- **Exclusiones:** catálogo editable, nueva entidad genérica de tickets, migración ejecutada en entorno real.
- **Riesgos/compatibilidad:** migración aditiva y despliegue compatible; no convertir categorías públicas ni exponer valores internos a clientes viejos.
- **Estado inicial:** pendiente.

**Propuesta de división de VER-B02 (planificación; no inicia implementación):**

- **VER-B02a — Modelo de audiencia y privacidad:** campos aditivos `public/internal` en Suggestion y VersionItem; definir allowlists y reglas de no exposición.
- **VER-B02b — Categorías internas:** catálogo cerrado con IDs estables, separado de las categorías públicas; `scope` nunca autoriza acceso.
- **VER-B02c — Compatibilidad y migraciones:** interpretar datos históricos como públicos, definir defaults/backfill y migración aditiva, preflight y verificación; no ejecutarla en entornos.
- **VER-B02d — Contratos y validaciones:** DTOs por audiencia, categorías válidas y rechazo de vínculos entre audiencias distintas.
- **VER-B02e — Pruebas:** privacidad, contratos, categorías, vínculos y filas históricas; pruebas aisladas sin servicios reales.

#### VER-B03 — Reglas de tareas y backlog

- **Objetivo/alcance:** validar transiciones, reglas de branch por audiencia, prioridad histórica, asignación opcional, protección de tareas públicas publicadas y borrado atómico/desvinculación.
- **Owner:** backend. **Dependencias:** VER-B02.
- **Aceptación:** tareas públicas requieren branch válida para `in_progress`, `in_review` y `done`, incluidos saltos; Backlog/todo no la requieren; tareas internas nunca requieren branch ni responsables; prioridad histórica `suggestion` se conserva y se proyecta como baja; tareas públicas de versiones publicadas son inmutables; tareas internas ligadas pueden continuar; borrado resetea referencias/estado conforme a D-11 en una transacción.
- **Casos de prueba:** matriz completa de transiciones/saltos para ambas audiencias, branch nula/válida, volver al backlog conservando branch, `suggestion`, ítem interno abierto tras release, ítem público publicado bloqueado y borrado con aportes done/rejected/in_progress.
- **Exclusiones:** Git API, worker o sincronización de branch; cascada que borre reportes.
- **Riesgos/compatibilidad:** branch hoy no-null y requerida por DTO; puede requerir migración. No cambiar estados públicos sin frontend coordinado.
- **Estado inicial:** pendiente.

#### VER-B04 — Vínculo y seguimiento de aportaciones

- **Objetivo/alcance:** crear tarea desde reporte, vincular/desvincular, preservar origen, admitir varios reportes por tarea de misma audiencia, derivar estados y soportar rechazo interno con motivo y resolución múltiple.
- **Owner:** backend. **Dependencias:** VER-B01b/VER-B02/VER-B03.
- **Aceptación:** link es independiente de resolución pública; vincular a ítem publicado solo crea referencia histórica; rechazo interno prevalece sobre estado derivado; eliminar ítem desvincula y pone todos sus reportes en Pendiente atómicamente; desvinculación manual conserva resolución/rechazo explícito; resolución pública es manual y publicación no altera Suggestions; lotes pueden mezclar ítems destino y no dejan parciales inesperados; cada editor ve solo su reporte y estado compartido sin datos ajenos.
- **Casos de prueba:** create/link/unlink por audiencia, incompatibilidad cross-audience, varias Sources al mismo ítem, rechazo con motivo con y sin ítem, resolución con versión draft/publicada, borrado de item con todos los estados, batch mixto y rollback/error concurrente, own vs global y ausencia de side-effects al publicar.
- **Exclusiones:** notificaciones, comentarios, adjuntos, gestión de tickets.
- **Riesgos/compatibilidad:** el FK existe, pero el DTO `UpdateSuggestionDto` actual no acepta `versionItemId`; separar el enlace exige ampliar contrato. No cambiar semántica del public status MGT-2 sin pruebas.
- **Estado inicial:** pendiente.

#### VER-B05 — Ciclo de versión, publicación y eliminación

- **Objetivo/alcance:** una sola versión en desarrollo; publicar con al menos un ítem público y todos los públicos completados; internos abiertos no bloquean; activar/visibilizar atómicamente; notas solo públicas; edición limitada de metadatos publicados y eliminación de draft al backlog.
- **Owner:** backend. **Dependencias:** VER-B02/B03/B04; aplicar D-07/D-08/D-17/D-18/D-20 aceptadas.
- **Aceptación:** publicación valida presencia de ítems públicos y su completitud; persiste `status`, `isActive=true`, `publishedAt` y notas públicas en una operación; no cambia estado de aportes; proteger releaseDate/número/publishedAt/items públicos; permitir notas/enlace Telegram; inhabilitar activación en desarrollo; desactivar oculta destaque sin borrar historial; draft deletion conserva IDs/vínculos y devuelve items al backlog; no quedan dos versiones dev.
- **Casos de prueba:** sin ítems públicos, internos solamente, públicos incompletos, internos pendientes y públicos listos, notas sin datos internos, publicar no resuelve aportes, tarea interna evoluciona tras publicación, público y metadata protegidos, notas/link corregibles, activar versión dev denegado, historial tras deactivate, concurrencia create/publish/move/delete y rollback.
- **Exclusiones:** Git, Telegram posting, despliegue, workers, colas, cache distribuida.
- **Riesgos/compatibilidad:** requiere diseño de transacción/bloqueo y posiblemente índice único parcial/migración; preflight de duplicados antes de constraint. Mantener operaciones de notas históricas previsibles.
- **Estado inicial:** pendiente.

#### VER-B06 — Regresión y contrato backend

- **Objetivo/alcance:** integrar caracterización de seguridad, permisos, transacciones, migraciones y payloads finales de B01–B05.
- **Owner:** backend. **Dependencias:** VER-B01–B05.
- **Aceptación:** pruebas de servicios/controllers/DTOs y de integración de BD si el runner aislado autorizado está disponible; no quedan casos de privacidad/release sin cobertura; migración/rollout compatibles documentados.
- **Casos de prueba:** matrices por tarea; roles y rutas; no filtración en contratos públicos; asociaciones de audiencia; rechazo derivado; publicación con internos pendientes; protección de público publicado; errores atómicos y concurrencia.
- **Exclusiones:** despliegue/migración de producción, tests contra servicios reales sin autorización, benchmark sin evidencia.
- **Riesgos/compatibilidad:** separar pruebas unitarias de PostgreSQL real; registrar límites por ambiente.
- **Estado inicial:** pendiente.

### Frontend — `riffvalley-app-front`, base `beta`

#### VER-F01 — Owner modular y contratos frontend

- **Objetivo/alcance:** definir `src/modules/versions/` por capas y un contrato público pequeño para Feedback; mover, no duplicar, los servicios/version types consumidos.
- **Owner:** frontend. **Dependencias:** VER-00; VER-B02 para contratos finales.
- **Aceptación:** rutas/URLs se conservan; una fuente de DTOs; Feedback consume la API pública Versions, no internals; Query solo donde aporte carga/error/cache/invalidación; no store Pinia para respuestas remotas.
- **Casos de prueba:** import graph, limites del módulo, consumidores legacy, API pública y carga privada.
- **Exclusiones:** reestructurar otros módulos, DDD completo, eliminar legacy antes de confirmar cero consumers.
- **Riesgos/compatibilidad:** modularizar antes de estabilizar DTOs puede duplicar trabajo; conservar aliases/imports transitorios.
- **Estado inicial:** pendiente.

#### VER-F02 — Gestión de versiones

- **Objetivo/alcance:** alta, listado, edición permitida, vacíos/cargas/error/reintento y presentación de estado/activación/notas.
- **Owner:** frontend. **Dependencias:** VER-F01; VER-B01 y VER-B05 para permisos/contrato.
- **Aceptación:** diferenciar loading/error/empty; error conserva datos; acciones coherentes con draft/published; crear un draft no pierde formulario si falla; historial no se reordena incorrectamente tras alta.
- **Casos de prueba:** load, retry, vacío, refetch con datos, CRUD, permisos UI, operación concurrente fallida.
- **Exclusiones:** News y cambios de notas distintos de las correcciones explícitamente aprobadas en D-18.
- **Riesgos/compatibilidad:** MGT-3 actual ya cubre parte de carga/error; se amplía aquí sin declararla completada.
- **Estado inicial:** pendiente.

#### VER-F03 — Modal compartido de ítems

- **Objetivo/alcance:** reutilizar un formulario de creación/edición para público e interno con campos/tipos/reglas por audiencia.
- **Owner:** frontend. **Dependencias:** VER-F01 y VER-B02/B03.
- **Aceptación:** prioridad persiste; branch exigida según estado público y siempre opcional interno; responsables opcionales; categoría/área por audiencia; link/source visible solo según permiso; labels/foco/errores accesibles; no pierde valores ante fallo.
- **Casos de prueba:** create/edit/cancel/error, público/interno, transiciones con branch, branch interna vacía, `suggestion` histórico, audiencia y área, responsive y teclado.
- **Exclusiones:** compartir componentes genéricos sin semántica, ejecución Git.
- **Riesgos/compatibilidad:** contrato común no debe mandar campos desconocidos a DTOs con whitelist estricta.
- **Estado inicial:** pendiente.

#### VER-F04 — Kanban público

- **Objetivo/alcance:** cabecera, indicador de progreso, cuatro columnas y tarjetas; drag/drop más alternativa explícita de movimiento.
- **Owner:** frontend. **Dependencias:** VER-F03 y VER-B03.
- **Aceptación:** nombres exactos Por hacer/En progreso/En beta/Completado; rama válida requerida en los tres estados de trabajo aunque se salten columnas; visibilidad clara de rama, prioridad y responsables; drag y alternativa actualizan el mismo contrato; vínculos Feedback se conservan.
- **Casos de prueba:** toda transición/salto con rama válida/ausente, retrocesos, protección de item publicado, rollback, teclado, tema claro/oscuro y responsive.
- **Exclusiones:** prueba/integración automática con Git o deployments.
- **Riesgos/compatibilidad:** el actual `done` no implica publicado; copy y acción de publicación deben quedar separados.
- **Estado inicial:** pendiente.

#### VER-F05 — Panel lateral de Backlog

- **Objetivo/alcance:** panel desplegable utilizable con o sin versión en desarrollo y agrupado por tres prioridades.
- **Owner:** frontend. **Dependencias:** VER-F03/VER-F04 y VER-B03.
- **Aceptación:** crear directamente; mover task; prioridad `suggestion` se ve en Baja sin mutación implícita; branch no requerida en Backlog/Por hacer y se conserva al volver; enlaces se conservan.
- **Casos de prueba:** sin versión, panel abierto/cerrado, drop a/desde board, prioridades, branch vacía, fallo de persistencia.
- **Exclusiones:** nuevos endpoints innecesarios, página Backlog duplicada.
- **Riesgos/compatibilidad:** ancho fijo actual no se conserva en viewport móvil.
- **Estado inicial:** pendiente.

#### VER-F06 — Gestión administrativa de Soporte

- **Objetivo/alcance:** dos pestañas Público/Interno; crear ítem desde reporte, vincular a existente y resolver individual/lote con selección explícita.
- **Owner:** frontend. **Dependencias:** VER-F01, VER-B01/B02/B04.
- **Aceptación:** `superadmin` gestiona globalmente; `riffvalley` crea y consulta solo sus reportes internos; `user`/`collaborator` no acceden al flujo interno. Acciones distinguen vincular de resolver/rechazar; múltiples reportes de igual audiencia comparten tarea; incompatibilidad entre audiencias se explica; rechazo interno pide motivo y no crea columna; ningún estado cambia solo por publicación; resolver sin ítem; vincular históricamente a item publicado sin modificarlo; borrado de item restablece aportes; desvinculación manual conserva rechazo/resolución; lote preserva vínculos individuales y confirma selección.
- **Casos de prueba:** create/link/unlink, cross-audience error, varios reportes, rechazo con motivo, resolución individual/lote con items diferentes, deletion/rollback, published link readonly, permisos y privacidad.
- **Exclusiones:** notificaciones, comentarios, rediseño que descarte MGT-2, ticketing.
- **Riesgos/compatibilidad:** conservar formulario, tarjetas, categorías y estilos aceptados durante MGT-2; batches no deben mezclar audiencias.
- **Estado inicial:** pendiente.

#### VER-F07 — Flujo de publicación

- **Objetivo/alcance:** publicar desde gestión/Kanban mediante confirmación, notas derivadas editables y un único mensaje de estado final.
- **Owner:** frontend. **Dependencias:** VER-F02/VER-F04 y VER-B05.
- **Aceptación:** sin items públicos o con alguno incompleto no permite confirmar; tareas internas pendientes no bloquean; notas/contadores/respuestas excluyen internos; publicación activa sin activar por separado; los cambios permitidos en notas/enlace se muestran y los campos/items protegidos quedan readonly; no se ejecuta Git/Telegram.
- **Casos de prueba:** release con solo internos, públicos completos + internos pendientes, público incompleto, notas sin información interna, retry/error, corrección de notas/enlace, campos protegidos, no auto-resolución, deactivate conserva historial.
- **Exclusiones:** despliegues, operaciones remotas, automatización de Telegram.
- **Riesgos/compatibilidad:** la fuente final de activación pasa a backend; no duplicar lógica cliente como autoridad.
- **Estado inicial:** pendiente.

#### VER-F08 — Reportes y seguimiento del autor

- **Objetivo/alcance:** entrada común de reportes internos desde shell/herramientas, reusar FeedbackFormModal y mostrar a cada `riffvalley` sus propios reportes; superadmin puede gestionarlos globalmente. Mis aportaciones públicas se conserva.
- **Owner:** frontend. **Dependencias:** VER-B01/B02/B04.
- **Aceptación:** un solo acceso común, catálogo interno aprobado sin cambiar categorías públicas, lista propia derivada de sesión, rechazo visible con motivo separado de columnas; estado de reporte refleja progreso salvo rechazo; los reportes compartidos no revelan información de otros autores.
- **Casos de prueba:** roles user/collaborator/riffvalley/superadmin, own/other report, rechazo/motivo y precedencia, estados derivados y sin item, audiencia, create/error/retry, theme/responsive, visibilidad/caché por sesión.
- **Exclusiones:** controles duplicados en cada herramienta, notificaciones, alterar categorías públicas.
- **Riesgos/compatibilidad:** proteger datos en query keys/cache por sesión; no mostrar reportes de otras personas.
- **Estado inicial:** pendiente.

#### VER-F09 — Revisión UX y funcional final

- **Objetivo/alcance:** revisar soportes público e interno, administración, gestión, Kanban, Backlog y publicación contra el Design System.
- **Owner:** frontend. **Dependencias:** VER-F02–F08.
- **Aceptación:** contraste claro/oscuro, responsive, teclado/foco, carga/error/vacío, copy de estados y privacidad comprobados; resultados visuales y functional se registran por separado.
- **Casos de prueba:** checklist manual y pruebas UI acordadas, incluyendo móvil/táctil y tamaños amplios.
- **Exclusiones:** corregir deuda no relacionada, modificar `.impeccable/config.json`, declarar CI sin workflow real.
- **Riesgos/compatibilidad:** requerirá revisión visual y aceptación explícita; auditoría estática no basta.
- **Estado inicial:** pendiente.

### VER-99 — Integración, aceptación y cierre

- **Objetivo/alcance:** validar contratos desplegados secuencialmente y revisar criterios/pendientes de ambos repositorios, sin mezclar ownership de cada cambio funcional.
- **Owner:** coordinación cross-repo. **Dependencias:** VER-B06, VER-F09 y decisión sobre ejecución de migración/deployment; aceptación manual de usuario.
- **Aceptación:** ramas base/backend `main` y frontend `beta`; contracts/backend permission, public notes privacy y own report tracking funcionan integrados; issues y límites de CI etiquetados; usuario acepta y cualquier pendiente queda identificada.
- **Casos de prueba:** flujos A–J públicos además de casos internos; pruebas manuales en entorno integrado acordado y gates locales/Actions por separado.
- **Exclusiones:** merge directo, push, deploy o ejecutar migración sin autorización explícita posterior.
- **Riesgos/compatibilidad:** releases independientes; aplicar migración aditiva y backend antes de frontend si el contrato la necesita.
- **Estado inicial:** pendiente.

## 7. Dependencias resumidas y rollout

```mermaid
flowchart LR
  V0[VER-00 aceptación] --> B1a[VER-B01a rutas existentes]
  B1a --> B2a[VER-B02a modelo/privacidad]
  B2a --> B2b[VER-B02b categorías]
  B2b --> B2c[VER-B02c compatibilidad/migración]
  B2c --> B2d[VER-B02d contratos/validación]
  B2d --> B2e[VER-B02e pruebas]
  B2e --> B1b[VER-B01b permisos internos]
  B2e --> B3[VER-B03 tareas/backlog]
  B1b --> B4[VER-B04 vínculos/seguimiento]
  B3 --> B4
  B3 --> B5[VER-B05 publicación]
  B4 --> B5
  B5 --> B6[VER-B06 regresión backend]
  V0 --> F1[VER-F01 arquitectura]
  B2 --> F1
  F1 --> F2[VER-F02 gestión]
  F1 --> F3[VER-F03 modal]
  F3 --> F4[VER-F04 Kanban]
  F3 --> F5[VER-F05 Backlog]
  B4 --> F6[VER-F06 Soporte admin]
  B5 --> F7[VER-F07 publicación UI]
  B4 --> F8[VER-F08 reportes propios]
  F2 --> F9[VER-F09 revisión]
  F4 --> F9
  F5 --> F9
  F6 --> F9
  F7 --> F9
  F8 --> F9
  B6 --> V99[VER-99 aceptación integrada]
  F9 --> V99
```

El backend parte de `main`; el frontend, de `beta`. Se deben mantener PRs y gates separados por repositorio. Para rollout independiente: mantener primero compatibles los contratos backend existentes; desplegar clasificación y filtros backend con los registros actuales interpretados como públicos; verificar que todas las proyecciones públicas excluyen internos antes de habilitar su creación; después desplegar el frontend que envíe audiencia/categorías internas. Cualquier migración aditiva debe estar aprobada y verificada antes de depender de los campos nuevos. No se ejecutan migraciones ni despliegues dentro de VER-00.

## 8. Relación con MGT y documentos existentes

| Trabajo previo | Relación con VER | Estado preservado |
|---|---|---|
| MGT-1, MGT-2, MGT-2a–2e | Base del contrato/categorías y UI pública reutilizable; sus decisiones aprobadas se conservan. | Completados conforme a la evidencia ya registrada; VER no vuelve a ejecutarlos. |
| MGT-2f | Prueba de integración de Feedback en `beta`; prerequisito de cierre MGT, no verificado por VER-00. | Sigue en revisión hasta aceptación funcional registrada; no declararlo completado por esta especificación. |
| MGT-3 | Carga/error/vacío Versions. | Pendiente; cubierto por VER-F02, no completado ni eliminado. |
| MGT-4 | Caracterización CRUD/contratos Versions. | Pendiente; se reparte entre VER-B03/B05 y VER-F02/F03 según owner. |
| MGT-5 | Kanban y operabilidad. | Pendiente; VER-F04/F05/F09 cubren el alcance público revisado y el Kanban interno. |
| MGT-6 | Ownership modular Versions y contrato público para Feedback. | Pendiente; VER-F01 la amplía a los dos ámbitos. No modularizar antes de estabilizar contratos VER. |
| MGT-7–MGT-9 | News. | Fuera de VER; permanecen pendientes según el roadmap MGT, sin cambios. |
| MGT-10 | Revisión integral y cierre MGT Feedback/Versions/News. | Su parte Versions/Feedback se relaciona con VER-F09/VER-99; News y MGT-2f siguen siendo dependencias pendientes. No se sustituye el cierre completo de MGT. |
| Backend BC-PROD / Product | Cierre histórico de News/Suggestions/Versions en limpieza backend. | Se conserva como evidencia histórica. VER abre una nueva evolución funcional; no reabre ni invalida el cierre de saneamiento BC-PROD. |
| Roles | Rol editorial vigente y límites de `collaborator`. | Se conserva el contrato; D-01 está aceptada: `riffvalley` puede crear/consultar reportes internos propios y solo `superadmin` gestiona globalmente. |

Índices: el índice maestro frontend y el `roadmap.md` backend enlazan esta fuente cross-repo. El roadmap MGT apunta a VER para no duplicar las tareas MGT-3–MGT-6. El cierre histórico BC-PROD se conserva sin cambios. No se duplican especificación o roadmap completos en ambos repositorios.

## 9. Estado y siguiente secuencia de VER-B01

**Estado:** VER-B01a **COMPLETADA Y CERRADA**; VER-B01b pendiente; VER-B01 permanece abierta. **Repositorio/base:** `riffvalley-app-back`, `main`; la rama local de B01a es `feat/ver-versions-management`.

**VER-B01a:** completada con el commit backend `80449af13150ca3c853c9a9f71444c8b162aced7`. Protege lecturas operativas y conserva Patch Notes mediante proyección pública segura. El registro incluye matriz de rutas y pruebas.

**VER-B01b:** no iniciar antes de VER-B02. Una vez que existan campos y contratos explícitos de audiencia, implementar acceso propio interno para `riffvalley`/`superadmin`, gestión global solo `superadmin`, aislamiento por titular y errores sin filtración. No inferir audiencia de `scope` ni implementar permisos sobre contratos inexistentes.

**Consumidores:** el usuario confirma que `riffvalley-app-front` es el único consumidor de la API. Patch Notes en frontend `main` (producción) y `beta` consume `GET /versions/production/paginated`; la gestión Versions usa las lecturas operativas y Feedback Management consulta `/versions/current/items`. Las rutas públicas `/versions/public` y `/versions/production/latest` se conservan; no tienen callers frontend activos localizados. El helper `/versions/public/infinite` no tiene caller ni handler; `GET /versions/items/:itemId` tampoco tiene handler, aunque `PATCH` y `DELETE` con esa ruta sí existen.

**Pruebas y compatibilidad:** B01a comprueba handlers con `UserRoleGuard`, proyecciones con allowlist y los campos requeridos por Patch Notes. La rama `main` y `beta` disponible fue inspeccionada; no se verificó el SHA de los bundles desplegados. Los tests focalizados, typecheck, lint y build quedaron registrados en el roadmap backend.

**Dependencia actualizada:** VER-B02 depende de VER-B01a; VER-B01b depende de VER-B01a y VER-B02 completa. VER-B01 no se cierra hasta B01b.

**B02 se divide para planificación (sin iniciar implementación):** VER-B02a modelo de audiencia/privacidad; VER-B02b categorías internas e IDs estables; VER-B02c compatibilidad histórica y migraciones; VER-B02d contratos y validaciones; VER-B02e pruebas de privacidad, contratos y datos históricos. Cada fase conserva los IDs D-01–D-20 y depende de la fase previa.

## 10. Criterio de cierre de VER-00

VER-00 queda **COMPLETADA Y CERRADA** al registrar la aceptación explícita del usuario del 2026-12-01 y las decisiones D-01–D-20. El cierre es documental: no marca tareas funcionales como terminadas ni autoriza iniciar VER-B01. VER-B01a está cerrada por aceptación del usuario el 2026-12-01. VER-B01 continúa abierta hasta completar VER-B02 y VER-B01b; VER-B02 aún no se ha iniciado.
