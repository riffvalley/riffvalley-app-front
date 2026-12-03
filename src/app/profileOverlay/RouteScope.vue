<script setup lang="ts">
import { computed, provide, reactive } from "vue";
import { START_LOCATION, routeLocationKey, useRouter } from "vue-router";
import type { RouteLocationNormalizedLoaded } from "vue-router";

// Hace que todo lo de dentro vea `route` como ruta actual (useRoute, enlaces activos…).
// La página que queda debajo del perfil sigue viendo su propia ruta y no reacciona al cambio de URL.
const props = defineProps<{ route: RouteLocationNormalizedLoaded | null }>();
const router = useRouter();
const source = computed(() => props.route ?? router.currentRoute.value);

type RouteKey = keyof RouteLocationNormalizedLoaded;
const scopedRoute = {} as Record<RouteKey, unknown>;
for (const key of Object.keys(START_LOCATION) as RouteKey[]) {
  scopedRoute[key] = computed(() => source.value[key]);
}
provide(routeLocationKey, reactive(scopedRoute) as unknown as RouteLocationNormalizedLoaded);
</script>

<template>
  <slot />
</template>
