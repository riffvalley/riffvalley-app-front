// Contrato público de Discos: solo lo que otros módulos pueden usar.
// Top Discos reutiliza los selectores de país y género para que se vean igual.
export { default as DiscListCountrySelect } from "./presentation/components/DiscListCountrySelect.vue";
export { default as DiscListGenreSelect } from "./presentation/components/DiscListGenreSelect.vue";
export { useDiscListSuggestions } from "./application/useDiscListSuggestions";
