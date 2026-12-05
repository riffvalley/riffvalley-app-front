# SOC — Social Update

**Estado: DISEÑO. Nada implementado todavía** (2026-12-05). Este documento da forma a la iniciativa antes de programar. El backend se acordará con Totti en la reunión prevista para la semana del 2026-12-07; hasta entonces solo se avanza en lo que no depende de él.

**Fuentes revisadas:** front en `beta-kele` (`dabf734`) y backend `riffvalley-app-back` en `main` (`cbe200a`), solo lectura. No se ha arrancado el backend ni se ha llamado a la API.

## 1. Objetivo

Convertir Riff Valley en algo más social: que los usuarios se enteren de lo que pasa, se pasen discos entre ellos, sigan a quien les interesa y tengan un perfil propio que enseñar. Son cuatro piezas que se apoyan unas en otras:

| Pieza | Qué es | Depende de |
|---|---|---|
| **SOC-1 Buzón** | Avisos: comunicados de admins, respuestas a tus comentarios y discos recomendados | — (es la base) |
| **SOC-2 Usuarios favoritos** | Marcar con estrella a usuarios para seguir su actividad | — |
| **SOC-3 Recomendaciones** | Enviar tarjetas de discos a otros usuarios | SOC-1 (avisar) y SOC-2 (sugerir destinatarios) |
| **SOC-4 Escaparate** | Vitrina pública del usuario (estilo perfil de Steam) | SOC-2 (contador de seguidores) |
| **SOC-5 Gamificación** | Experiencia, niveles, logros y retos ([plan aparte](gamification.md)) | SOC-1 (avisos) y SOC-4 (medallas y nivel en el escaparate) |

Orden propuesto: **SOC-1 → SOC-2 → SOC-3 → SOC-4**. El escaparate podría adelantarse porque el modal de perfil público ya existe, pero es la pieza que más crecerá.

## 2. Decisiones del usuario (2026-12-05)

### Buzón
- **Comunicados:** solo **superadmin** puede enviarlos, a todos los usuarios o a destinatarios concretos.
- **Respuestas:** cada tarjeta de disco tiene su chat de comentarios. Si alguien responde a un comentario tuyo, te llega un aviso al buzón.
- **Avisos antiguos:** cada usuario puede borrar los suyos; no caducan solos.
- **Actualización:** no hace falta tiempo real. El contador se consulta al navegar y cada 1-2 minutos.

### Usuarios favoritos
- **Sin aviso al buzón** cuando alguien te añade a favoritos. Solo se muestra el contador en el perfil («34 usuarios siguen a xxxx»).
- **Actividad visible de tus favoritos:** votos, comentarios, discos marcados como favoritos y cambios en su escaparate.

### Recomendaciones
- **Panel:** se llama **Recomendaciones**. Las tarjetas recibidas se pueden eliminar o pasar a Pendientes.
- **Límite:** **3 recomendaciones al día** por usuario en total; se reinicia a medianoche (hora de España).
- **No se repite:** no se puede recomendar el mismo disco dos veces a la misma persona.
- **Avisos al recomendar:** si el destinatario ya votó el disco → «xxxx ya ha votado este disco». Si ya lo tiene en Pendientes → «xxxx ya tiene el disco en Pendientes». Se muestra tal cual, aunque hoy los Pendientes son privados: se acepta por ser información poco sensible.
- **Privacidad:** en Ajustes habrá un interruptor para aceptar o no recibir recomendaciones.

### Escaparate
- **Visibilidad:** visible para todos los usuarios de la app. Sin opción de ocultarlo de momento; se revisará si algún día incluye datos más personales.
- **Perfil y Ajustes:** «Perfil» pasa a ser el escaparate (por eso la antigua sección Perfil ya se llama Ajustes). Allí se configura; los demás lo ven en el modal de usuario (por ejemplo, al pulsar un nombre en Votos).
- **Personalización de la primera versión:** banner o portada y una frase o bio corta. **Los usuarios no suben imágenes:** eligen entre banners que proporciona Riff Valley, igual que los avatares. El color de acento queda para más adelante.

## 3. Qué existe ya

| Pieza existente | Dónde | Sirve para |
|---|---|---|
| Respuestas a comentarios | Backend: `Comment` tiene `parent` y `replies` (`community/comments`) | SOC-1: detectar a quién responde un comentario y avisarle |
| Novedades y versiones | Backend: `product/news`, `product/versions` | SOC-1: los comunicados pueden convivir o enlazar con ellas |
| Tiempo real (SSE) | Backend: `editorial/realtime`; front: Listas y Content Calendar | No se usará en la primera versión (decidido: basta con consultar cada 1-2 minutos); queda como mejora futura |
| Perfil público | Backend: `GET /api/users/:userId/public-profile`; front: `src/modules/community/public-profile` | SOC-4: base del modal donde se verá el escaparate |
| Votos por disco | Backend: `GET /rates/disc/:id` | SOC-3: aviso «ya ha votado este disco» |
| Pendientes | Backend: `community/pendings` | SOC-3: pasar una recomendación a Pendientes y el aviso «ya lo tiene en Pendientes» |
| Historial de actividad | Backend: `community/activity-history` | SOC-2: feed de actividad de tus favoritos |
| Galería de avatares | Front: `PasswordChangeView.vue` elige entre imágenes de `public/avatar/` y guarda la ruta en el usuario | SOC-4: los banners funcionarán igual, con imágenes que proporciona Riff Valley |
| Preferencias del usuario | Front: `identity/account/preferences` | SOC-3: interruptor «Quiero que me recomienden discos» |

**Lo que no existe:** buzón, seguidores, recomendaciones, escaparate y un buscador de usuarios para cualquier usuario. Hoy la lista completa de usuarios (`GET /auth/users`) es solo para superadmin.

## 4. SOC-1 — Buzón

### Comportamiento
- Icono de buzón (sobre o campana) en la barra/sidebar con contador de no leídos.
- Lista de avisos, del más reciente al más antiguo, con estado leído/no leído. Al pulsar uno se marca como leído y lleva a su destino.
- Botón «Marcar todo como leído» y opción de borrar avisos. No caducan solos.
- El contador se actualiza al navegar y cada 1-2 minutos (sin tiempo real en la primera versión).

### Tipos de aviso
| Tipo | Texto de ejemplo | Al pulsar |
|---|---|---|
| Comunicado | Título + texto del admin (novedad, versión, fix, agradecimiento…) | Abre el comunicado completo |
| Respuesta a comentario | «xxxx ha respondido a tu comentario en *Disco*» | Abre el chat de esa tarjeta |
| Recomendación | «xxxx te ha recomendado un nuevo disco» | Abre Recomendaciones |

Que alguien te añada a favoritos **no** genera aviso (decidido).

### Comunicados (superadmin)
- Formulario: título, texto, enlace opcional y destinatarios («Todos» o selección de usuarios).
- Solo superadmin puede enviarlos.

### Backend necesario (propuesta para acordar)
- Tabla de avisos por usuario: tipo, texto/datos, enlace de destino, leído, fecha.
- `GET /notifications` (paginado), `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id`.
- `POST /announcements` (solo superadmin) con `audience: "all"` o lista de usuarios.
- Crear el aviso automáticamente al responder un comentario de otra persona (nunca por responderte a ti mismo).

## 5. SOC-2 — Usuarios favoritos

### Comportamiento
- Estrella en el modal de perfil de cualquier usuario para añadirlo o quitarlo de favoritos. Es unidireccional: tú sigues a alguien sin que tenga que aceptarlo.
- En la sección social (nombre por decidir: «Siguiendo», «Feed social»…): actividad reciente de tus favoritos. Se muestran sus votos, comentarios, discos marcados como favoritos y cambios en su escaparate.
- Que alguien te añada a favoritos no genera aviso en el buzón.
- En el modal de recomendar (SOC-3), tus favoritos aparecen bajo el buscador. Si no tienes ninguno: «Aún no tienes a nadie guardado como favorito».
- En el perfil/escaparate: «N usuarios siguen a xxxx».

### Backend necesario (propuesta)
- Tabla «A sigue a B».
- `PUT /users/:id/follow`, `DELETE /users/:id/follow`, `GET /me/following`.
- Número de seguidores dentro de la respuesta del perfil público.
- `GET /me/following/activity` (paginado): votos, comentarios, discos favoritos y cambios de escaparate. Requiere registrar los cambios de escaparate como actividad.

## 6. SOC-3 — Recomendaciones

### Comportamiento
1. Nuevo icono de sobre en `DiscCardComponent` → abre un modal pequeño.
2. El modal tiene buscador de usuarios y, debajo, tus favoritos.
3. Al elegir destinatario se comprueba y se avisa antes de enviar:
   - «xxxx ya ha votado este disco»;
   - «xxxx ya tiene el disco en Pendientes»;
   - «xxxx no acepta recomendaciones» (si tiene el interruptor desactivado; no se puede enviar);
   - «Ya le recomendaste este disco» (no se puede enviar: no se repite el mismo disco a la misma persona).
4. Contador visible de recomendaciones restantes hoy (por ejemplo, «Te quedan 2 hoy»). Límite: 3 al día en total; se reinicia a medianoche, hora de España.
5. Al enviar, al destinatario le llega «xxxx te ha recomendado un nuevo disco» al buzón.

### Panel «Recomendaciones»
- Tarjetas recibidas con el nombre de quien la recomendó.
- Acciones por tarjeta: **Eliminar** y **Añadir a Pendientes**.

### Ajustes
- Interruptor «Quiero que me recomienden discos» (activado por defecto, por confirmar).

### Backend necesario (propuesta)
- Tabla de recomendaciones: disco, de, para, fecha, estado.
- `GET /users/search?q=` para cualquier usuario autenticado, que devuelva solo id, nombre y avatar.
- `GET /recommendations/check?discId=&userId=` → ya votado, en Pendientes, acepta recomendaciones, ya recomendado.
- `POST /recommendations`: **el servidor controla el límite (3 al día, reinicio a medianoche Europe/Madrid) y que no se repita disco + destinatario**; devuelve las que quedan.
- `GET /recommendations/received`, `DELETE /recommendations/:id`, `POST /recommendations/:id/pending` (o reutilizar `POST /pendings`).
- Preferencia `acceptsRecommendations` en el usuario.

## 7. SOC-4 — Escaparate

### Comportamiento
- **Perfil** (nueva sección, distinta de Ajustes): editor del escaparate.
  - Hasta 10 bandas, 10 discos y 10 géneros favoritos, elegidos entre los que existen en la app y con orden.
  - Personalización de la primera versión:
    - **banner o portada** elegido de una galería que proporciona Riff Valley, igual que los avatares (los usuarios no suben imágenes);
    - **frase o bio corta** bajo el nombre.
  - Más adelante: color de acento y otras opciones.
- **Modal de usuario** (Votos, rankings, Top usuarios…): muestra el escaparate, el número de seguidores y la estrella de favorito, junto a lo que ya enseña el perfil público.
- Visible para todos los usuarios de la app.

### Backend necesario (propuesta)
- Guardar el escaparate de cada usuario: listas ordenadas de artistas, discos y géneros (máximo 10 cada una), banner elegido (ruta de la galería, como el avatar) y bio corta.
- `GET /users/:id/showcase` (o dentro de `public-profile`), `PUT /me/showcase`.
- No hace falta subida de archivos: los banners son imágenes fijas del front. El backend solo debe aceptar rutas de la galería.
- Registrar «ha actualizado su escaparate» como actividad para SOC-2.

## 8. Decisiones pendientes

Las decisiones 1–9 de la primera versión de este documento se resolvieron el 2026-12-05 (ver §2). Quedan:

1. Nombre de la sección social con la actividad de tus favoritos («Siguiendo», «Feed social»…).
2. Qué banners habrá en la galería y quién los prepara.
3. Longitud máxima de la bio (propuesta: 160 caracteres).
4. Si el interruptor «Quiero que me recomienden discos» viene activado por defecto (propuesta: sí).

## 9. Qué se puede hacer sin backend

- Diseñar las pantallas con datos de prueba: buzón, modal de recomendar, panel de recomendaciones, editor del escaparate y escaparate en el modal de usuario.
- Preparar los componentes siguiendo [el sistema de diseño](../../docs/design-system.md) (modo claro/oscuro y accesibilidad obligatorios).

**Cuidado con `beta`:** `beta-kele` sube directamente a `beta`, que usa más gente. Lo que se haga con datos de prueba no debe verse en `beta` hasta que funcione con el backend real (rama aparte o funcionalidad oculta).

## 10. Para la reunión con Totti

- Revisar las tablas y endpoints propuestos en §4–§7 y ajustarlos a cómo está organizado el backend.
- Acordar el formato de las respuestas para poder seguir con el front.
- Repartir el trabajo y el orden (SOC-1 primero).
- Montar juntos el backend en local (Docker + `.env` actualizado).
