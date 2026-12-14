import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PAGE_ENTER_PATH_KEY, PAGE_ENTER_PLAY_KEY, takePageEnterTurn } from "./page-enter";

function mockStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
}

describe("takePageEnterTurn", () => {
  beforeEach(() => {
    const sessionStorage = mockStorage();
    vi.stubGlobal("sessionStorage", sessionStorage);
    vi.stubGlobal("document", { documentElement: { getAttribute: () => null } });
    vi.stubGlobal("window", {
      sessionStorage,
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("n’anime pas le premier chargement", () => {
    expect(takePageEnterTurn("/dashboard/apprenant")).toBe(false);
    expect(sessionStorage.getItem(PAGE_ENTER_PATH_KEY)).toBe("/dashboard/apprenant");
  });

  it("anime un vrai changement de page", () => {
    takePageEnterTurn("/dashboard/apprenant");
    expect(takePageEnterTurn("/dashboard/apprenant/cours")).toBe(true);
    expect(sessionStorage.getItem(PAGE_ENTER_PLAY_KEY)).toBe("/dashboard/apprenant/cours");
  });

  it("n’anime pas un remount de la même page une fois le play consommé", () => {
    takePageEnterTurn("/a");
    takePageEnterTurn("/b");
    sessionStorage.removeItem(PAGE_ENTER_PLAY_KEY);
    expect(takePageEnterTurn("/b")).toBe(false);
  });
});
