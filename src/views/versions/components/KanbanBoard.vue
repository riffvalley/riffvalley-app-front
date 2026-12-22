<template>
  <div class="flex-1 h-full min-w-0 flex flex-col gap-3 text-gray-900 dark:text-gray-100">
    <!-- Formulario de la versión (compacto) -->
    <div class="p-3 border rounded-xl bg-white space-y-2 border-gray-200 shadow-sm dark:border-white/10 dark:bg-rv-darkCard">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-gray-900 dark:text-white">{{ form.version }}</h2>
        <div class="flex gap-2">
          <button @click="$emit('save-version')"
            class="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
            💾 Guardar versión
          </button>
          <button v-if="allItemsUploaded" @click="$emit('move-to-production')"
            class="px-3 py-1 bg-green-700 text-white rounded-lg hover:bg-green-800 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
            🚀 Mover a Producción
          </button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2 text-sm">
        <label class="text-xs text-gray-600 dark:text-gray-300">
          Versión
          <input :value="form.version" @input="updateForm('version', ($event.target as HTMLInputElement).value)"
            class="w-full p-1.5 border rounded-lg text-sm bg-white border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-rv-darkSurface dark:border-white/20 dark:text-white dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rv-pink/60"
            placeholder="1.2.3" />
        </label>
        <label class="text-xs text-gray-600 dark:text-gray-300">
          Release date
          <input type="date" :value="form.releaseDate"
            @input="updateForm('releaseDate', ($event.target as HTMLInputElement).value)"
            class="w-full p-1.5 border rounded-lg text-sm bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-white focus:outline-none focus:ring-2 focus:ring-rv-pink/60 [color-scheme:light] dark:[color-scheme:dark]" />
        </label>
      </div>
      <label class="text-xs block text-gray-600 dark:text-gray-300">
        Notas
        <textarea :value="form.notes" @input="updateForm('notes', ($event.target as HTMLTextAreaElement).value)"
          rows="2"
          class="w-full p-1.5 border rounded-lg text-sm bg-white border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-rv-darkSurface dark:border-white/20 dark:text-white dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rv-pink/60"
          placeholder="Notas de la versión"></textarea>
      </label>
    </div>

    <!-- Kanban columns (compactas) -->
    <div class="grid grid-cols-4 gap-2 flex-1 min-h-0">
      <div v-for="state in devStates" :key="state" class="rounded-xl border min-h-[100px] flex flex-col overflow-hidden transition-shadow"
        :class="[
          dragOverState === state ? 'border-purple-500 ring-2 ring-purple-300 dark:ring-purple-500/60' : getStateColor(state).border,
          getStateColor(state).bg
        ]" @dragover.prevent="$emit('dragover', state)" @dragleave="$emit('dragleave', state)"
        @drop="$emit('drop', state)">
        <!-- Cabecera columna -->
        <div class="p-2 border-b flex items-center justify-between"
          :class="[getStateColor(state).headerBg, getStateColor(state).headerBorder]">
          <h3 class="font-semibold text-xs capitalize" :class="getStateColor(state).headerText">{{ labels[state] }}</h3>
          <div class="flex items-center gap-1">
            <span class="text-xs bg-black/10 px-2 py-0.5 rounded-full font-semibold text-current shadow-sm dark:bg-white/10">{{
              itemsByState(state).length }}</span>
            <button @click="toggleNewItemForm(state)"
              class="px-1.5 py-0.5 bg-green-700 text-white rounded-lg text-xs hover:bg-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {{ showNewItemForm[state] ? '✖' : '➕' }}
            </button>
          </div>
        </div>

        <!-- Form nuevo item -->
        <div v-if="showNewItemForm[state]"
          class="p-2 bg-gray-50 border-b border-gray-200 space-y-1 dark:bg-rv-darkSurface dark:border-white/10">
          <select v-model="newItem[state].type"
            class="w-full p-1 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-rv-pink/60">
            <option v-for="t in changeTypes" :key="t" :value="t">{{ t }}</option>
          </select>
          <input v-model="newItem[state].description"
            class="w-full p-1 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rv-pink/60"
            placeholder="Descripción" />
          <input v-model="newItem[state].branch"
            class="w-full p-1 border rounded-lg font-mono text-xs bg-white border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rv-pink/60"
            placeholder="Branch" />
          <select v-model="newItem[state].priority"
            class="w-full p-1 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-rv-pink/60">
            <option v-for="p in priorities" :key="p.value" :value="p.value">{{ p.icon }} {{ p.label }}</option>
          </select>
          <div class="flex items-center justify-between">
            <button @click="$emit('create-item', state, newItem[state])"
              class="px-2 py-0.5 bg-green-700 text-white rounded-lg hover:bg-green-800 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
              Guardar
            </button>
          </div>
        </div>

        <!-- Lista items -->
        <div class="p-2 space-y-2 flex-1 overflow-y-auto">
          <div v-for="it in itemsByState(state)" :key="it.id"
            class="bg-white border border-gray-200 rounded-lg p-2 shadow-sm cursor-move transition-shadow hover:shadow-md dark:border-white/10 dark:bg-rv-darkCard"
            draggable="true"
            @dragstart="$emit('dragstart', it, state)">
            <div class="flex items-start justify-between gap-1">
              <div class="text-xs flex-1">
                <div class="flex items-start gap-1">
                  <!-- Priority indicator -->
                  <span v-if="!editing[it.id]" class="inline-block px-1.5 py-0.5 rounded text-xs"
                    :class="getPriorityColor(it.priority).bg">
                    {{ getPriorityColor(it.priority).icon }}
                  </span>
                  <select v-else v-model="editCache[it.id].priority"
                    class="p-0.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100">
                    <option v-for="p in priorities" :key="p.value" :value="p.value">{{ p.icon }} {{ p.label }}</option>
                  </select>

                  <!-- Type pill / editor -->
                  <span v-if="!editing[it.id]"
                    class="inline-block px-1.5 py-0.5 rounded text-xs font-semibold"
                    :class="getTypeColor(it.type)">
                    {{ it.type }}
                  </span>
                  <select v-else v-model="editCache[it.id].type"
                    class="p-0.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100">
                    <option v-for="t in changeTypes" :key="t" :value="t">{{ t }}</option>
                  </select>

                  <!-- Description -->
                  <span v-if="!editing[it.id]" class="flex-1">{{ it.description }}</span>
                </div>

                <input v-if="editing[it.id]" v-model="editCache[it.id].description"
                  class="w-full p-0.5 border rounded-lg text-xs mt-1 bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100" />

                <!-- Branch -->
                <div class="text-xs text-gray-600 dark:text-gray-300 mt-1 flex items-center gap-1" v-if="it.branch || editing[it.id]">
                  <i class="fa-solid fa-code-branch"></i>
                  <span v-if="!editing[it.id]" class="font-mono truncate flex-1">{{ it.branch }}</span>
                  <button v-if="!editing[it.id] && it.branch" @click="copyBranch(it.branch)"
                    class="px-1 py-0.5 bg-gray-200 hover:bg-gray-300 rounded text-xs transition-colors dark:bg-rv-darkSurface dark:hover:bg-white/10"
                    title="Copiar branch">
                    📋
                  </button>
                  <input v-else v-model="editCache[it.id].branch"
                    class="p-0.5 border rounded-lg text-xs font-mono flex-1 bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100"
                    placeholder="branch" />
                </div>

                <!-- User assignments - View mode (avatares debajo de la rama) -->
                <div v-if="!editing[it.id] && (it.backUser || it.frontUser)" class="mt-2 flex items-center gap-2">
                  <!-- Backend user -->
                  <div v-if="it.backUser"
                    class="flex items-center gap-1 bg-purple-50 border border-purple-200 rounded-lg px-2 py-1 dark:border-purple-400/30 dark:bg-purple-900/30">
                    <img :src="it.backUser.image" :alt="it.backUser.username"
                      class="w-5 h-5 rounded-full object-cover" />
                    <span class="text-xs text-purple-800 font-medium dark:text-purple-200">🔧 {{ it.backUser.username }}</span>
                  </div>
                  <!-- Frontend user -->
                  <div v-if="it.frontUser"
                    class="flex items-center gap-1 bg-cyan-50 border border-cyan-200 rounded-lg px-2 py-1 dark:border-cyan-400/30 dark:bg-cyan-900/30">
                    <img :src="it.frontUser.image" :alt="it.frontUser.username"
                      class="w-5 h-5 rounded-full object-cover" />
                    <span class="text-xs text-cyan-800 font-medium dark:text-cyan-200">🎨 {{ it.frontUser.username }}</span>
                  </div>
                </div>

                <!-- User assignments - Edit mode (selects) -->
                <div v-if="editing[it.id]" class="mt-2 space-y-1">
                  <div class="flex items-center gap-1">
                    <span class="text-xs text-gray-600 dark:text-gray-300 w-16">🔧 Backend:</span>
                    <select v-model="editCache[it.id].backUserId"
                      class="flex-1 p-0.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100">
                      <option :value="null">Sin asignar</option>
                      <option v-for="user in superusers" :key="user.id" :value="user.id">
                        {{ user.username }}
                      </option>
                    </select>
                  </div>
                  <div class="flex items-center gap-1">
                    <span class="text-xs text-gray-600 dark:text-gray-300 w-16">🎨 Frontend:</span>
                    <select v-model="editCache[it.id].frontUserId"
                      class="flex-1 p-0.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100">
                      <option :value="null">Sin asignar</option>
                      <option v-for="user in superusers" :key="user.id" :value="user.id">
                        {{ user.username }}
                      </option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="flex flex-col gap-0.5">
                <button v-if="!editing[it.id]" @click="startEdit(it)"
                  class="px-1 py-0.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                  ✏️
                </button>
                <template v-else>
                  <button @click="$emit('save-edit', it, editCache[it.id])"
                    class="px-1 py-0.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                    ✓
                  </button>
                  <button @click="cancelEdit(it)"
                    class="px-1 py-0.5 bg-gray-500 text-white rounded text-xs hover:bg-gray-600 dark:bg-rv-darkSurface dark:hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                    ✖
                  </button>
                </template>
                <button @click="$emit('remove-item', it)"
                  class="px-1 py-0.5 bg-red-600 text-white rounded text-xs hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                  🗑
                </button>
              </div>
            </div>
          </div>
          <div v-if="!itemsByState(state).length" class="text-xs text-gray-500 dark:text-gray-400 text-center py-2">
            Arrastra aquí
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, computed } from 'vue';
import { Priority, type VersionItem, type CreateVersionItemDto } from '@services/versions/versions';
import type { Superuser } from '@/modules/identity/users';

interface VersionForm {
  version: string;
  releaseDate: string | null;
  publishedAt: string | null;
  isActive: boolean;
  notes: string;
}

const props = defineProps<{
  items: VersionItem[];
  form: VersionForm;
  dragOverState: string | null;
  superusers: Superuser[];
}>();

const emit = defineEmits<{
  (e: 'update:form', form: VersionForm): void;
  (e: 'save-version'): void;
  (e: 'move-to-production'): void;
  (e: 'create-item', state: string, payload: Partial<CreateVersionItemDto> & { branch?: string }): void;
  (e: 'dragstart', item: VersionItem, from: string): void;
  (e: 'dragover', state: string): void;
  (e: 'dragleave', state: string): void;
  (e: 'drop', state: string): void;
  (e: 'save-edit', item: VersionItem, data: { description: string; type: any; branch: string; priority: Priority; backUserId: string | null; frontUserId: string | null }): void;
  (e: 'remove-item', item: VersionItem): void;
}>();

// Computed: verificar si todos los items están en estado "done"
const allItemsUploaded = computed(() => {
  if (props.items.length === 0) return false;
  return props.items.every(item => item.state === 'done');
});

const devStates = ['todo', 'in_progress', 'in_review', 'done'] as const;
const labels: Record<(typeof devStates)[number], string> = {
  todo: 'Por hacer',
  in_progress: 'En progreso',
  in_review: 'En dev',
  done: 'Subido',
};
const changeTypes = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'] as const;

// Solo Alta, Media y Baja para kanban (sin Sugerencia)
const priorities = [
  { value: Priority.HIGH, label: 'Alta', icon: '🟢', bg: 'bg-green-200 text-green-800 dark:bg-green-900/40 dark:text-green-200' },
  { value: Priority.MEDIUM, label: 'Media', icon: '🟡', bg: 'bg-yellow-200 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200' },
  { value: Priority.LOW, label: 'Baja', icon: '🔴', bg: 'bg-red-200 text-red-800 dark:bg-red-900/40 dark:text-red-200' },
];

function getPriorityColor(priority?: Priority) {
  const p = priorities.find(x => x.value === priority);
  return p || { icon: '⚪', bg: 'bg-gray-200 text-gray-800 dark:bg-rv-darkSurface dark:text-gray-200', label: 'Sin prioridad' };
}

// Colores para las columnas del kanban
function getStateColor(state: string) {
  const colors: Record<string, any> = {
    todo: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      border: 'border-red-300 dark:border-red-500/40',
      headerBg: 'bg-red-600 dark:bg-red-700',
      headerBorder: 'border-red-700 dark:border-red-800',
      headerText: 'text-white'
    },
    in_progress: {
      bg: 'bg-yellow-50 dark:bg-yellow-900/20',
      border: 'border-yellow-300 dark:border-yellow-500/40',
      headerBg: 'bg-yellow-400 dark:bg-yellow-600',
      headerBorder: 'border-yellow-500 dark:border-yellow-700',
      headerText: 'text-yellow-950'
    },
    in_review: {
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      border: 'border-blue-300 dark:border-blue-500/40',
      headerBg: 'bg-blue-600 dark:bg-blue-700',
      headerBorder: 'border-blue-700 dark:border-blue-800',
      headerText: 'text-white'
    },
    done: {
      bg: 'bg-green-50 dark:bg-green-900/20',
      border: 'border-green-300 dark:border-green-500/40',
      headerBg: 'bg-green-700 dark:bg-green-800',
      headerBorder: 'border-green-800 dark:border-green-900',
      headerText: 'text-white'
    }
  };
  return colors[state] || {
    bg: 'bg-gray-50 dark:bg-rv-darkSurface',
    border: 'border-gray-300 dark:border-white/10',
    headerBg: 'bg-gray-100 dark:bg-rv-darkCard',
    headerBorder: 'border-gray-300 dark:border-white/10',
    headerText: 'text-gray-800 dark:text-gray-100'
  };
}

// Colores para los tipos de cambio
function getTypeColor(type: string) {
  const colors: Record<string, string> = {
    feat: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
    fix: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    docs: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
    style: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200',
    refactor: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
    perf: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
    test: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-200',
    build: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200',
    ci: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-200',
    chore: 'bg-gray-100 text-gray-700 dark:bg-rv-darkSurface dark:text-gray-200',
    revert: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200',
  };
  return colors[type] || 'bg-gray-100 text-gray-700 dark:bg-rv-darkSurface dark:text-gray-200';
}

// Form helpers
function updateForm(key: keyof VersionForm, value: any) {
  emit('update:form', { ...props.form, [key]: value });
}

// New item logic
const newItem = reactive<Record<string, Partial<CreateVersionItemDto> & { branch?: string }>>({});
const showNewItemForm = reactive<Record<string, boolean>>({});

// Initialize on mount
for (const s of devStates) {
  newItem[s] = { type: 'feat', description: '', state: s as any, branch: '', priority: Priority.MEDIUM };
  showNewItemForm[s] = false;
}

function toggleNewItemForm(state: string) {
  showNewItemForm[state] = !showNewItemForm[state];
}

function resetNewItem(state: string) {
  newItem[state] = { type: 'feat', description: '', state: state as any, branch: '', priority: Priority.MEDIUM };
  showNewItemForm[state] = false;
}

// Items by state (ordenados por prioridad: Alta -> Media -> Baja)
function itemsByState(state: string) {
  const priorityOrder: Record<Priority, number> = {
    [Priority.HIGH]: 1,
    [Priority.MEDIUM]: 2,
    [Priority.LOW]: 3,
    [Priority.SUGGESTION]: 4
  };

  return props.items
    .filter(it => it.state === state)
    .sort((a, b) => {
      const aPriority = a.priority ?? Priority.MEDIUM;
      const bPriority = b.priority ?? Priority.MEDIUM;
      return (priorityOrder[aPriority] || 99) - (priorityOrder[bPriority] || 99);
    });
}

// Edit logic
const editing = reactive<Record<string, boolean>>({});
const editCache = reactive<Record<string, { description: string; type: any; branch: string; priority: Priority; backUserId: string | null; frontUserId: string | null }>>({});

function startEdit(it: VersionItem) {
  editing[it.id] = true;
  editCache[it.id] = {
    description: it.description,
    type: it.type,
    branch: it.branch ?? '',
    priority: it.priority ?? Priority.MEDIUM,
    backUserId: it.backUser?.id ?? null,
    frontUserId: it.frontUser?.id ?? null,
  };
}

function cancelEdit(it: VersionItem) {
  editing[it.id] = false;
}

// Copy branch to clipboard
async function copyBranch(branch: string) {
  try {
    await navigator.clipboard.writeText(branch);
    // Visual feedback could be added here if needed
  } catch (err) {
    console.error('Failed to copy branch:', err);
  }
}

// Expose methods and state for parent
defineExpose({ resetNewItem, cancelEdit, editing });
</script>
