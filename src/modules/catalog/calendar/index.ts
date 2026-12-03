/** Componente de Calendario consumido por la tarjeta compartida de discos. */
export { default as DiscCalendar } from "./presentation/views/DiscCalendar.vue";

/** Modal «Novedades de hoy» del Dashboard: el día de hoy del Calendario según el rol. */
export { default as TodayReleasesModal } from "./presentation/components/TodayReleasesModal.vue";

/** Criterio de disco encontrado (con portada), el mismo que separa «Discos en Revisión». */
export { isFoundDisc } from "./application/foundDiscs";
