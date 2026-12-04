import { describe, expect, it, vi } from "vitest";
import {
  appendDatedDiscGroups,
  loadRemainingPages,
  useCalendarPagination,
} from "./calendarPagination";

describe("calendar pagination helpers", () => {
  it("merges pages into matching date groups without duplicating the group", () => {
    const groups = [
      { releaseDate: "2026-10-30", discs: ["disc-1"] },
      { releaseDate: "2026-10-31", discs: ["disc-2"] },
    ];

    appendDatedDiscGroups(groups, [
      { releaseDate: "2026-10-30", discs: ["disc-3"] },
      { releaseDate: "2026-11-01", discs: ["disc-4"] },
    ]);

    expect(groups).toEqual([
      { releaseDate: "2026-10-30", discs: ["disc-1", "disc-3"] },
      { releaseDate: "2026-10-31", discs: ["disc-2"] },
      { releaseDate: "2026-11-01", discs: ["disc-4"] },
    ]);
  });

  it("guards concurrent page loads and stops when the recorded offset reaches the total", () => {
    const pagination = useCalendarPagination(2);

    expect(pagination.beginPageLoad()).toBe(true);
    expect(pagination.beginPageLoad()).toBe(false);
    pagination.recordPage(5);
    expect(pagination.offset.value).toBe(2);
    expect(pagination.hasMore.value).toBe(true);

    pagination.finishPageLoad();
    expect(pagination.beginPageLoad()).toBe(true);
    pagination.recordPage(3);
    expect(pagination.offset.value).toBe(4);
    expect(pagination.hasMore.value).toBe(false);

    pagination.finishPageLoad();
    expect(pagination.beginPageLoad()).toBe(false);
  });

  it("resets page position, loading and the end-of-results flag for a new month", () => {
    const pagination = useCalendarPagination(2);
    pagination.beginPageLoad();
    pagination.recordPage(2);
    expect(pagination.hasMore.value).toBe(false);

    pagination.resetForMonth();

    expect(pagination.offset.value).toBe(0);
    expect(pagination.hasMore.value).toBe(true);
    expect(pagination.loading.value).toBe(false);
    expect(pagination.beginPageLoad()).toBe(true);
  });

  it("loads every remaining page of the month one after another", async () => {
    const pagination = useCalendarPagination(200);
    const loadPage = vi.fn(async () => {
      pagination.beginPageLoad();
      pagination.recordPage(465);
      pagination.finishPageLoad();
      return true;
    });

    await loadRemainingPages(() => pagination.hasMore.value, () => true, loadPage);

    expect(loadPage).toHaveBeenCalledTimes(3);
    expect(pagination.hasMore.value).toBe(false);
  });

  it("stops instead of spinning when a page cannot be requested or fails", async () => {
    // Antes, con otra petición en marcha (p. ej. al buscar), el bucle giraba sin fin
    // y congelaba la pestaña: ahora se detiene al primer intento fallido.
    const loadPage = vi.fn(async () => false);

    await loadRemainingPages(() => true, () => true, loadPage);

    expect(loadPage).toHaveBeenCalledTimes(1);
  });

  it("stops when the user has moved to another month", async () => {
    let current = true;
    const loadPage = vi.fn(async () => {
      current = false;
      return true;
    });

    await loadRemainingPages(() => true, () => current, loadPage);

    expect(loadPage).toHaveBeenCalledTimes(1);
  });
});
