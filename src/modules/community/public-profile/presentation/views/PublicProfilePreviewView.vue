<script setup lang="ts">
import { computed, shallowRef } from "vue";
import { useRoute } from "vue-router";
import PublicProfileView from "./PublicProfileView.vue";
import {
  publicProfileAnnualPreview,
  publicProfileEmptyPreview,
  publicProfilePreview,
} from "./publicProfilePreviewFixtures";

const route = useRoute();
const year = shallowRef(new Date().getUTCFullYear());
const state = computed(() => String(route.query.state ?? "complete"));
const profile = computed(() =>
  state.value === "empty" ? publicProfileEmptyPreview : publicProfilePreview
);
const annualRanking = computed(() =>
  state.value !== "empty" && year.value === publicProfileAnnualPreview.year
    ? publicProfileAnnualPreview
    : { year: year.value, items: [] }
);
const loading = computed(() => state.value === "loading");
const error = computed(() =>
  state.value === "error" ? "Prueba de estado de error del preview." : null
);
</script>

<template>
  <PublicProfileView
    :profile="profile"
    :annual-ranking="annualRanking"
    :year="year"
    :loading="loading"
    :error="error"
    @update:year="year = $event"
  />
</template>
