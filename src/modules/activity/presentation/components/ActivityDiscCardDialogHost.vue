<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, shallowRef } from "vue";
import { useRouter } from "vue-router";
import { discCardDialogKey } from "@/composables/discCardDialog";
import ActivityDiscCardDialog from "./ActivityDiscCardDialog.vue";

// Provee a toda la app la ficha votable del disco que usa Actividad en «Ver disco».
//
// El host vive fuera del <router-view>. Cada ficha recuerda en qué entrada del historial se abrió:
// si desde ella se abre un perfil público (Votos, Chat…), la ficha se oculta sin cerrarse y vuelve a
// aparecer, tal como estaba, al cerrar el perfil (marcha atrás). Al ir a cualquier otra página se cierra.
interface DialogEntry {
  id: number;
  discId: string;
  onClose?: (changed: boolean) => void;
  changed: boolean;
  path: string;
  position: number;
}

const PROFILE_ROUTE_NAME = "PublicUserProfile";
const router = useRouter();
const entries = shallowRef<DialogEntry[]>([]);
const currentPosition = ref(historyPosition());
const currentPath = ref(router?.currentRoute.value.path ?? "");
let nextId = 0;

const visibleEntry = computed(() =>
  entries.value.find((entry) => entry.position === currentPosition.value && entry.path === currentPath.value) ?? null
);

provide(discCardDialogKey, {
  isOpen: computed(() => visibleEntry.value !== null),
  open(discId, options) {
    const position = currentPosition.value;
    const path = currentPath.value;
    // Una ficha nueva en la misma pantalla sustituye a la anterior, como hasta ahora.
    const replaced = entries.value.filter((entry) => entry.position >= position);
    entries.value = [
      ...entries.value.filter((entry) => entry.position < position),
      { id: ++nextId, discId, onClose: options?.onClose, changed: false, path, position },
    ];
    replaced.forEach(finish);
  },
});

function historyPosition(): number {
  const state = window.history.state as { position?: unknown } | null;
  return typeof state?.position === "number" ? state.position : 0;
}

function finish(entry: DialogEntry): void {
  entry.onClose?.(entry.changed);
}

function close(entry: DialogEntry): void {
  entries.value = entries.value.filter((candidate) => candidate !== entry);
  finish(entry);
}

function closeWhere(shouldClose: (entry: DialogEntry) => boolean): void {
  const closing = entries.value.filter(shouldClose);
  if (!closing.length) return;
  entries.value = entries.value.filter((entry) => !shouldClose(entry));
  closing.forEach(finish);
}

const dialogLayer = ref<HTMLElement | null>(null);

if (router) {
  const stopListening = router.afterEach((to, _from, failure) => {
    if (failure) return;
    const position = historyPosition();
    currentPosition.value = position;
    currentPath.value = to.path;
    const goesToProfile = to.name === PROFILE_ROUTE_NAME;
    closeWhere((entry) => {
      // Lo que quedó «por delante» en el historial ya no se puede recuperar.
      if (entry.position > position) return true;
      if (entry.position === position) return entry.path !== to.path;
      // Por debajo de un perfil se conserva; por debajo de cualquier otra página, no.
      return !goesToProfile;
    });
    if (visibleEntry.value) {
      // Al volver a la ficha, el foco regresa a ella.
      void nextTick(() => dialogLayer.value?.querySelector<HTMLElement>("button")?.focus());
    }
  });
  onBeforeUnmount(stopListening);
}
</script>

<template>
  <slot />
  <!-- Se teletransporta al abrirse para quedar por encima del modal que la pidió (z-[100]). -->
  <Teleport v-if="entries.length" to="body">
    <div ref="dialogLayer" class="relative z-[100]">
      <div v-for="entry in entries" v-show="entry === visibleEntry" :key="entry.id">
        <ActivityDiscCardDialog :disc-id="entry.discId" @updated="entry.changed = true" @close="close(entry)" />
      </div>
    </div>
  </Teleport>
</template>
