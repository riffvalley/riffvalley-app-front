import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useRoadmapDialogFocus(isPending: () => boolean, close: () => void) {
  const dialog = ref<HTMLElement | null>(null);
  let previousFocus: HTMLElement | null = null;

  onMounted(async () => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    await nextTick();
    (dialog.value?.querySelector<HTMLElement>("[data-initial-focus]") ?? dialog.value)?.focus();
  });

  onBeforeUnmount(() => previousFocus?.focus());

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && !isPending()) {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab" || !dialog.value) return;

    const items = Array.from(dialog.value.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    const first = items[0];
    const last = items.at(-1);

    if (!first || !last) {
      event.preventDefault();
      dialog.value.focus();
    } else if (
      event.shiftKey &&
      (document.activeElement === first || !dialog.value.contains(document.activeElement))
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || !dialog.value.contains(document.activeElement))
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  return { dialog, onKeydown };
}
