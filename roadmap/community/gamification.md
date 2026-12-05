# SOC-5 — Gamificación: experiencia, niveles y logros

**Estado: DISEÑO. Nada implementado todavía** (2026-12-05). Forma parte de la [Social Update](social-update.md) y depende de backend, que se acordará con Totti en la reunión prevista para la semana del 2026-12-07.

**Fuentes revisadas:** front en `beta-kele` y backend `riffvalley-app-back` en `main` (`cbe200a`) más la rama sin mergear `origin/feat/achievements-system` (commits `1560b49` y `93d6bbb` de Totti), solo lectura. No se ha arrancado el backend ni se ha llamado a la API.

## 1. Objetivo

Fidelizar: que cada usuario tenga una **barra de nivel** que sube poco a poco por participar, y **medallas** que enseñar en su escaparate. Se busca un sentimiento de veteranía y pertenencia que anime a volver, votar y comentar, **sin premiar el abuso** (votar en masa sin escuchar).

## 2. Punto de partida: el sistema de logros de Totti

En el backend existe una rama **sin mergear** `feat/achievements-system` con gran parte de la base hecha (42 archivos, 4 migraciones y seeds):

| Pieza | Qué hace |
|---|---|
| `Achievement` | Logro con código, nombre, descripción, icono, categoría, **puntos**, `secret` (oculto), `active` y orden |
| `UserAchievement` | Progreso del usuario en cada logro (`progressValue`) y fecha de desbloqueo |
| `AchievementCategory` | Agrupa logros por categorías |
| Métricas | Racha de votos, votos totales, comentarios, favoritos, géneros distintos, países distintos, artistas distintos de un género, voto «polémico» |
| Disparadores | Al crear o cambiar un voto, al crear un favorito, al crear un comentario |
| Niveles | 6 niveles fijos por puntos acumulados: Oyente novato (0), Oyente habitual (50), Crítico aficionado (150), Crítico experimentado (300), Veterano de sala (600), Leyenda del riff (1000) |
| Endpoints | Listado, categorías, `mine`, `me/summary` (nivel y puntos al siguiente), **`leaderboard`**, logros de otro usuario; CRUD y recálculo para admins |

**Decisión: construir sobre esta rama, no empezar de cero.** Hay que revisarla con Totti: está desfasada respecto a `main` y sus umbrales de nivel no encajan con las cifras de XP de abajo (ver §5).

Otros datos que ya guarda el backend y sirven aquí:

- `user_app_daily_activity`: un registro por usuario y día que entra. Sirve para la XP de acceso diario y las rachas.
- `rate_vote_events`: historial de cada voto con fecha. Sirve para el tope diario y para detectar abusos.
- Votos de portada: van en el mismo voto (`rate.cover`), así que «votar una portada al día» se puede detectar.
- Feedback (`product/suggestions`): tipo `suggestion` o `bug` y estado `in_progress`, `done` o `rejected`.
- Solicitudes de disco (`community/requests`): estado `pending`, `approved` o `rejected`.

## 3. Decisiones del usuario (2026-12-05)

- **Una única XP.** Los puntos de los logros de Totti y la XP de las acciones suman en la misma barra de nivel.
- **Votos con rendimiento decreciente:** solo dan XP los **3 primeros discos votados del día**. Ejemplo orientativo, sin cerrar: 1.º = 100 XP, 2.º = 50 XP, 3.º = 25 XP. Del 4.º en adelante, 0 XP (siguen contando para logros).
- **Dónde se ve el nivel:** en el escaparate, junto al avatar (comentarios y listas) y en un **ranking público**.
- **Rachas** con incremento **muy leve**. Ejemplo: día 1 de racha = 10 XP, día 2 = 11, día 3 = 12… Que apetezca mantenerla, pero que no sea determinante.
- **Desbloqueables:** algunos avatares y banners del escaparate se desbloquean al subir de nivel.
- **Logros ocultos:** sí (la rama de Totti ya tiene el campo `secret`).
- **Retos semanales:** sí.

## 4. Fuentes de experiencia

Las cifras son orientativas; el equilibrio se hará más adelante.

### Acciones diarias (con tope)

| Acción | XP orientativa | Tope |
|---|---|---|
| Entrar en la app | 10 + 1 por día de racha (con techo, p. ej. 30) | 1 vez al día |
| Votar disco | 100 / 50 / 25 | 3 primeros del día |
| Votar portada | Por definir | 1 vez al día |
| Dejar un comentario | Por definir | 1 vez al día |

### Contribuciones aprobadas por admins (las que más dan)

| Acción | XP | Cuándo se da |
|---|---|---|
| Solicitud de disco aprobada | La más alta | Al pasar la solicitud a `approved` |
| Bug aceptado | Alta | Al marcar el feedback tipo `bug` como aceptado |
| Idea aceptada | Alta | Al marcar el feedback tipo `suggestion` como aceptado |

Cada aprobación manda un aviso al buzón (SOC-1). Ejemplo: «El disco *xxxx* ha sido aprobado. Has ganado *xxx* de experiencia, ¡gracias!».

**Duda abierta:** hoy el feedback solo tiene `in_progress`, `done` y `rejected`. Hay que decidir si «aceptado» es `done` o si hace falta un estado nuevo, porque una idea puede aceptarse mucho antes de estar hecha.

### Una sola vez

- **Escaparate completo:** XP al rellenar todas sus partes (banner, bio, bandas, discos y géneros). Se da una sola vez, aunque luego se cambie.

### Logros

Cada logro desbloqueado da sus puntos, que suman XP. Ejemplos: «¡Has votado 100 discos!», «¡Has dejado 50 comentarios!», «¡Has entrado 10 / 100 días!», «¡Has votado X géneros diferentes!».

## 5. Niveles

- Los umbrales de la rama de Totti (0 a 1000 puntos, 6 niveles) se quedan cortos con estas cifras: con 175 XP diarios de votos se llegaría al nivel máximo en una semana. Hay que **reescalar los umbrales** (curva creciente) o **bajar las cifras de XP**.
- Propuesta: más niveles (p. ej. 20–50) con una curva que se alargue, conservando los nombres de rango por tramos («Oyente novato», «Leyenda del riff»…).
- La rama guarda los niveles en código, no en base de datos. Para ajustarlos sin desplegar convendría pasarlos a una tabla configurable.

## 6. Antiabusos

- **Topes diarios** en todas las acciones repetibles (§4). Lo que más XP da depende de una aprobación humana.
- **Alertas a admins:** con `rate_vote_events` se puede detectar a quien vota muchos discos en poco tiempo (p. ej. más de 30 en 10 minutos) o pone siempre la misma nota. Se avisaría a los admins por el buzón o en un panel; no habría castigo automático.
- **Logros ocultos** para los que se podrían «farmear» (como votar géneros distintos), así nadie vota a ciegas solo por la insignia.
- **Sin XP retroactiva masiva** por votos antiguos. Al lanzar, los logros sí se recalculan con el historial (la rama tiene recálculo), pero la XP de acciones diarias empieza a contar desde el lanzamiento.

## 7. Recompensas y visibilidad

- **Barra de nivel** con nombre de rango y XP que falta para el siguiente, en el escaparate y en el perfil propio.
- **Insignia de nivel junto al avatar** en comentarios, listas de votos y «Top usuarios».
- **Ranking público** de XP (endpoint `leaderboard` en la rama). Conviene que tenga vista mensual además de la total, para que los nuevos puedan destacar.
- **Medallas** de logros en el escaparate; el usuario elige cuáles destacar.
- **Desbloqueables** por nivel: avatares y banners exclusivos del escaparate.
- **Aviso de subida de nivel** al buzón y con una animación breve en la app (que respete `prefers-reduced-motion`).

## 8. Retos semanales

Misiones que cambian cada lunes (Europe/Madrid), por ejemplo:

- «Vota 3 discos de un género que no hayas votado nunca».
- «Comenta en 2 discos de la semana».
- «Vota 5 portadas».

Dan XP extra y, en algunos casos, una medalla. Requieren una pieza nueva en el backend: tabla de retos, progreso por usuario y rotación semanal.

## 9. Otras ideas para más adelante

- **Medallas de temporada:** por participar en un mes o año concreto («Estuve en 2026»), alineadas con el ranking anual.
- **Primer voto de un disco:** pequeño extra al primero que vota un disco nuevo, para animar a descubrir. Con tope diario.
- **Comentario útil:** si el sistema de comentarios tiene reacciones algún día, XP por recibirlas, con tope.
- **Veteranía visible:** antigüedad de la cuenta en el escaparate («Miembro desde 2024»). No da XP pero refuerza la pertenencia.

## 10. Para la reunión con Totti

- [ ] Estado de `feat/achievements-system`: qué falta y cómo traerla a `main`.
- [ ] Unificar XP y puntos de logros en un solo total: tabla de eventos de XP (usuario, origen, cantidad, fecha) para auditar y recalcular.
- [ ] Topes diarios de votos (100/50/25) y racha de acceso usando `user_app_daily_activity`.
- [ ] XP al aprobar solicitudes de disco y feedback, más el aviso al buzón (SOC-1).
- [ ] Estado «aceptado» en feedback: ¿`done` o uno nuevo?
- [ ] Reescalar niveles y decidir si pasan a base de datos.
- [ ] Alertas de votos sospechosos con `rate_vote_events`.
- [ ] Retos semanales: modelo de datos y rotación.
- [ ] Desbloqueables: cómo se marca qué avatar o banner exige qué nivel.

## 11. Trabajo que se puede hacer solo en front

Nada de lo de arriba funciona sin backend. Antes de la reunión solo se puede preparar diseño (maquetas de la barra de nivel, insignias y medallas) **fuera de `beta-kele`**, porque esa rama se sincroniza directamente con `beta`.
