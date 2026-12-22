<template>
  <div class="w-80 flex-shrink-0 border rounded-xl bg-white h-full flex flex-col border-gray-200 shadow-sm text-gray-900 dark:border-white/10 dark:bg-rv-darkCard dark:text-gray-100">
    <!-- Header -->
    <div class="p-2 bg-gray-100 border-b border-gray-200 flex items-center justify-between rounded-t-xl dark:border-white/10 dark:bg-rv-darkSurface">
      <div>
        <h3 class="font-semibold text-sm text-gray-900 dark:text-white">📋 Backlog</h3>
        <span class="text-xs text-gray-500 dark:text-gray-400">{{ items.length }} items</span>
      </div>
      <button @click="showNewItemForm = !showNewItemForm"
        class="px-2 py-1 bg-green-700 text-white rounded-lg text-xs hover:bg-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
        {{ showNewItemForm ? '✖' : '➕' }}
      </button>
    </div>

    <!-- Form nuevo item -->
    <div v-if="showNewItemForm"
      class="p-2 bg-gray-50 border-b border-gray-200 space-y-2 dark:bg-rv-darkSurface dark:border-white/10">
      <select v-model="newItem.type"
        class="w-full p-1.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-rv-pink/60">
        <option v-for="t in changeTypes" :key="t" :value="t">{{ t }}</option>
      </select>
      <input v-model="newItem.description"
        class="w-full p-1.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rv-pink/60"
        placeholder="Descripción" />
      <input v-model="newItem.branch"
        class="w-full p-1.5 border rounded-lg font-mono text-xs bg-white border-gray-300 text-gray-900 placeholder-gray-400 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rv-pink/60"
        placeholder="Branch" />
      <select v-model="newItem.priority"
        class="w-full p-1.5 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkBg dark:border-white/20 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-rv-pink/60">
        <option v-for="p in priorities" :key="p.value" :value="p.value">{{ p.label }}</option>
      </select>
      <div class="flex justify-end">
        <button @click="handleCreateItem"
          class="px-3 py-1 bg-green-700 text-white rounded-lg text-xs hover:bg-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
          Guardar
        </button>
      </div>
    </div>

    <!-- Secciones por prioridad -->
    <div class="flex-1 min-h-0 overflow-y-auto">
      <div v-for="priority in priorities" :key="priority.value" class="border-b border-gray-200 dark:border-white/10">
        <!-- Cabecera prioridad -->
        <div class="p-2 flex items-center justify-between cursor-pointer" :class="priority.bgHeader"
          @click="toggleSection(priority.value)">
          <span class="text-xs font-semibold" :class="priority.textColor">
            {{ priority.icon }} {{ priority.label }} ({{ itemsByPriority(priority.value).length }})
          </span>
          <span class="text-xs">{{ expandedSections[priority.value] ? '▼' : '▶' }}</span>
        </div>

        <!-- Items de esa prioridad -->
        <div v-show="expandedSections[priority.value]" class="p-2 space-y-2" :class="[
          priority.bgItems,
          isDropTarget === priority.value ? 'ring-2 ring-purple-400 ring-inset dark:ring-purple-500/60' : ''
        ]" @dragover.prevent="$emit('dragover', priority.value)" @dragleave="$emit('dragleave', priority.value)"
          @drop.prevent="handleDrop(priority.value)">
          <div v-for="it in itemsByPriority(priority.value)" :key="it.id"
            class="bg-white border rounded-lg p-2 shadow-sm cursor-move text-sm transition-shadow hover:shadow-md dark:bg-rv-darkCard"
            :class="priority.borderColor"
            draggable="true" @dragstart="handleDragStart(it)" @dragend="handleDragEnd">
            <!-- Vista normal -->
            <template v-if="!editing[it.id]">
              <div class="flex items-start justify-between gap-1">
                <div class="flex-1">
                  <div class="flex items-start gap-1">
                    <span class="inline-block px-1.5 py-0.5 rounded text-xs font-semibold"
                      :class="getTypeColor(it.type)">
                      {{ it.type }}
                    </span>
                    <span class="text-xs">{{ it.description }}</span>
                  </div>
                  <div class="text-xs text-gray-600 dark:text-gray-300 mt-1 flex items-center gap-1" v-if="it.branch">
                    <i class="fa-solid fa-code-branch"></i>
                    <span class="font-mono truncate flex-1">{{ it.branch }}</span>
                    <button @click="copyBranch(it.branch)"
                      class="px-1 py-0.5 bg-gray-200 hover:bg-gray-300 rounded text-xs transition-colors dark:bg-rv-darkSurface dark:hover:bg-white/10"
                      title="Copiar branch">
                      📋
                    </button>
                  </div>
                </div>
                <div class="flex gap-0.5">
                  <button @click="startEdit(it)"
                    class="px-1 py-0.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                    ✏️
                  </button>
                  <button @click="handleRemoveItem(it)"
                    class="px-1 py-0.5 bg-red-600 text-white rounded text-xs hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                    🗑
                  </button>
                </div>
              </div>
            </template>

            <!-- Vista edición -->
            <template v-else>
              <div class="space-y-1">
                <select v-model="editCache[it.id].type"
                  class="w-full p-1 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100">
                  <option v-for="t in changeTypes" :key="t" :value="t">{{ t }}</option>
                </select>
                <input v-model="editCache[it.id].description"
                  class="w-full p-1 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100" />
                <input v-model="editCache[it.id].branch"
                  class="w-full p-1 border rounded-lg font-mono text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100" />
                <select v-model="editCache[it.id].priority"
                  class="w-full p-1 border rounded-lg text-xs bg-white border-gray-300 text-gray-900 dark:bg-rv-darkSurface dark:border-white/20 dark:text-gray-100">
                  <option v-for="p in priorities" :key="p.value" :value="p.value">{{ p.label }}</option>
                </select>
                <div class="flex gap-1 justify-end">
                  <button @click="handleSaveEdit(it)"
                    class="px-2 py-0.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                    ✓
                  </button>
                  <button @click="cancelEdit(it)"
                    class="px-2 py-0.5 bg-gray-500 text-white rounded text-xs hover:bg-gray-600 dark:bg-rv-darkSurface dark:hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple">
                    ✖
                  </button>
                </div>
              </div>
            </template>
          </div>

          <div v-if="!itemsByPriority(priority.value).length" class="text-xs text-gray-500 dark:text-gray-400 text-center py-1">
            Sin items
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { Priority, type VersionItem, type CreateVersionItemDto } from '@services/versions/versions';
import { createItem, updateItem, removeItem } from '@services/versions/versions';
import SwalService from '@services/swal/SwalService';

const props = defineProps<{
  items: VersionItem[];
  isDropTarget: string | null; // Ahora es el nombre de la prioridad o null
}>();

const emit = defineEmits<{
  (e: 'dragstart', item: VersionItem): void;
  (e: 'dragover', priority: Priority): void;
  (e: 'dragleave', priority: Priority): void;
  (e: 'drop', priority: Priority): void;
  (e: 'priority-changed', item: VersionItem, newPriority: Priority): void;
  (e: 'item-created', item: VersionItem): void;
  (e: 'item-updated', item: VersionItem): void;
  (e: 'item-removed', itemId: string): void;
}>();

// Track which item is being dragged within the backlog
const draggedItem = ref<VersionItem | null>(null);

function handleDragStart(item: VersionItem) {
  draggedItem.value = item;
  emit('dragstart', item);
}

async function handleDrop(targetPriority: Priority) {
  // If we're dragging an item from within the backlog
  if (draggedItem.value) {
    const item = draggedItem.value;

    // Don't do anything if dropping in the same priority zone
    if (item.priority === targetPriority) {
      draggedItem.value = null;
      return;
    }

    try {
      // Update the item's priority via API
      const updated = await updateItem(item.id, {
        priority: targetPriority,
      });

      emit('item-updated', updated);
      SwalService.success('Prioridad actualizada');
    } catch (e) {
      console.error(e);
      SwalService.error('No se pudo cambiar la prioridad');
    } finally {
      draggedItem.value = null;
    }
  } else {
    // Item is being dragged from Kanban board
    emit('drop', targetPriority);
  }
}

function handleDragEnd() {
  draggedItem.value = null;
}

const changeTypes = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'] as const;

const priorities = [
  { value: Priority.HIGH, label: 'Alta', icon: '🟢', bgHeader: 'bg-green-100 dark:bg-green-900/40', bgItems: 'bg-green-50 dark:bg-green-950/30', textColor: 'text-green-800 dark:text-green-300', borderColor: 'border-green-300 dark:border-green-500/30' },
  { value: Priority.MEDIUM, label: 'Media', icon: '🟡', bgHeader: 'bg-yellow-100 dark:bg-yellow-900/40', bgItems: 'bg-yellow-50 dark:bg-yellow-950/30', textColor: 'text-yellow-800 dark:text-yellow-300', borderColor: 'border-yellow-300 dark:border-yellow-500/30' },
  { value: Priority.LOW, label: 'Baja', icon: '🔴', bgHeader: 'bg-red-100 dark:bg-red-900/40', bgItems: 'bg-red-50 dark:bg-red-950/30', textColor: 'text-red-700 dark:text-red-300', borderColor: 'border-red-300 dark:border-red-500/30' },
  { value: Priority.SUGGESTION, label: 'Sugerencia', icon: '🟣', bgHeader: 'bg-purple-100 dark:bg-purple-900/40', bgItems: 'bg-purple-50 dark:bg-purple-950/30', textColor: 'text-purple-700 dark:text-purple-300', borderColor: 'border-purple-300 dark:border-purple-500/30' },
];

// Secciones expandidas
const expandedSections = reactive<Record<string, boolean>>({
  [Priority.HIGH]: true,
  [Priority.MEDIUM]: true,
  [Priority.LOW]: true,
  [Priority.SUGGESTION]: true,
});

function toggleSection(priority: string) {
  expandedSections[priority] = !expandedSections[priority];
}

function itemsByPriority(priority: Priority) {
  return props.items.filter(it => it.priority === priority);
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

// Form nuevo item
const showNewItemForm = ref(false);
const newItem = reactive<Partial<CreateVersionItemDto>>({
  type: 'feat',
  description: '',
  branch: '',
  priority: Priority.MEDIUM,
  state: 'todo',
});

function resetNewItem() {
  newItem.type = 'feat';
  newItem.description = '';
  newItem.branch = '';
  newItem.priority = Priority.MEDIUM;
  newItem.state = 'todo';
  showNewItemForm.value = false;
}

// Validación de branch (copiada de VersionKanban)
function validateBranchName(branch: string, type: string): { valid: boolean; error?: string } {
  if (!branch || !branch.trim()) {
    return { valid: false, error: 'La branch es obligatoria' };
  }

  const trimmedBranch = branch.trim();

  // Validar que solo contenga letras, números, guiones y una barra
  if (!/^[a-z0-9]+\/[a-z0-9-]+$/.test(trimmedBranch)) {
    return {
      valid: false,
      error: 'El formato de la branch debe ser: tipo/task-nombre (solo se permiten letras, números y guiones)'
    };
  }

  // Extraer el prefijo de la branch
  const [branchPrefix, taskName] = trimmedBranch.split('/');

  // Validar que no haya más de una barra
  if (trimmedBranch.split('/').length > 2) {
    return {
      valid: false,
      error: 'La branch solo puede tener una barra (/). Formato: tipo/task-nombre'
    };
  }

  // Mapear 'style' a 'ui'
  const expectedPrefix = type === 'style' ? 'ui' : type;

  // Validar que el prefijo coincida con el tipo
  if (branchPrefix !== expectedPrefix) {
    return {
      valid: false,
      error: `La branch debe empezar con "${expectedPrefix}/" para items de tipo "${type}"`
    };
  }

  // Validar que el nombre de la tarea no esté vacío
  if (!taskName || taskName.length === 0) {
    return {
      valid: false,
      error: 'El nombre de la tarea no puede estar vacío'
    };
  }

  return { valid: true };
}

async function handleCreateItem() {
  if (!newItem.description || !newItem.type) {
    SwalService.error('Falta tipo o descripción');
    return;
  }

  // Validar formato de branch
  const branchValidation = validateBranchName(newItem.branch || '', newItem.type!);
  if (!branchValidation.valid) {
    SwalService.error(branchValidation.error!);
    return;
  }

  try {
    const created = await createItem({
      type: newItem.type!,
      description: newItem.description!,
      branch: newItem.branch!.trim(),
      priority: newItem.priority,
      state: 'todo',
    });
    emit('item-created', created);
    resetNewItem();
    SwalService.success('Item creado');
  } catch (e) {
    console.error(e);
    SwalService.error('No se pudo crear el item');
  }
}

// Edición
const editing = reactive<Record<string, boolean>>({});
const editCache = reactive<Record<string, { type: string; description: string; branch: string; priority: Priority }>>({});

function startEdit(it: VersionItem) {
  editing[it.id] = true;
  editCache[it.id] = {
    type: it.type,
    description: it.description,
    branch: it.branch ?? '',
    priority: it.priority ?? Priority.MEDIUM,
  };
}

function cancelEdit(it: VersionItem) {
  editing[it.id] = false;
}

async function handleSaveEdit(it: VersionItem) {
  const dto = editCache[it.id];

  // Validar formato de branch
  const branchValidation = validateBranchName(dto.branch || '', dto.type);
  if (!branchValidation.valid) {
    SwalService.error(branchValidation.error!);
    return;
  }

  try {
    const updated = await updateItem(it.id, {
      type: dto.type as any,
      description: dto.description,
      branch: dto.branch.trim(),
      priority: dto.priority,
    });
    emit('item-updated', updated);
    editing[it.id] = false;
    SwalService.success('Item actualizado');
  } catch (e) {
    console.error(e);
    SwalService.error('No se pudo actualizar el item');
  }
}

async function handleRemoveItem(it: VersionItem) {
  const ok = await SwalService.confirm('¿Eliminar item?', 'Esta acción no se puede deshacer', 'Sí, eliminar', 'Cancelar')
    .then(r => r.isConfirmed).catch(() => false);
  if (!ok) return;
  try {
    await removeItem(it.id);
    emit('item-removed', it.id);
    SwalService.success('Item eliminado');
  } catch (e) {
    console.error(e);
    SwalService.error('No se pudo eliminar el item');
  }
}

// Copy branch to clipboard
async function copyBranch(branch: string) {
  try {
    await navigator.clipboard.writeText(branch);
  } catch (err) {
    console.error('Failed to copy branch:', err);
  }
}
</script>
