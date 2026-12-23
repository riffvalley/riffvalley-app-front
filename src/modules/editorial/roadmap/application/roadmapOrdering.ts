import type { RoadmapObjective } from "../types/roadmap";

export function getAdjacentOrderIndex(
  currentIndex: number,
  direction: -1 | 1,
  length: number
): number | null {
  if (currentIndex < 0 || currentIndex >= length) return null;
  const targetIndex = currentIndex + direction;
  return targetIndex >= 0 && targetIndex < length ? targetIndex : null;
}

export function moveOrderedItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex < 0 || fromIndex >= items.length || toIndex < 0 || toIndex >= items.length) {
    return [...items];
  }
  const next = [...items];
  const [item] = next.splice(fromIndex, 1);
  if (item !== undefined) next.splice(toIndex, 0, item);
  return next;
}

export function getReorderedObjectiveIds(
  objectives: readonly RoadmapObjective[],
  fromIndex: number,
  toIndex: number
): string[] | null {
  if (
    fromIndex < 0 ||
    fromIndex >= objectives.length ||
    toIndex < 0 ||
    toIndex >= objectives.length
  ) {
    return null;
  }
  return moveOrderedItem(objectives, fromIndex, toIndex).map((objective) => objective.id);
}
