# Community — frontend

## Perfil público musical (PERF-03a/03b/04)

La iniciativa PERF quedó completada y aceptada visual y funcionalmente por el usuario el 2026-11-30. PERF-04 documenta la auditoría final, las verificaciones automatizadas y la incidencia global del entorno Vitest.

- [PERF-03a — Diseño visual](perf-03a-public-profile-visual-design.md): diseño inicial y decisiones visuales, conservados como historial; aceptación final completada.
- [PERF-03b — Integración consolidada](perf-03b-public-profile-integration.md): endpoint único por periodo, navegación pública, posición, favoritos, géneros, actividad reciente y estados; completada.
- [PERF-04 — Auditoría final y cierre](perf-04-public-profile-closeout.md): contrato, permisos, consultas, limpieza, resultado de pruebas y publicación de la rama.

La integración usa exclusivamente `GET /api/users/:userId/public-profile?period=YYYY|all`, según `riffvalley-app-back/roadmap/community/perf-public-profile-api.md` (referencias backend `d4c6ccd` y `07b9b70`). No se consume el historial privado de usuarios ajenos ni el endpoint legacy de ranking anual.

Las filas de «Top usuarios» en los rankings comunitarios de discos y portadas también navegan a este perfil.

## Social Update (SOC-1–SOC-4)

[Social Update](social-update.md): buzón de avisos, usuarios favoritos, recomendaciones de discos y escaparate público. En fase de diseño, sin implementar; el backend está pendiente de acordar.

## Gamificación (SOC-5)

[Gamificación](gamification.md): experiencia, niveles, rachas, logros, retos semanales y ranking público. En fase de diseño; parte de la rama de logros de Totti en el backend.
