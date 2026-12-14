import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumePageEnterSkip, markPageEnterSkip, PAGE_ENTER_SKIP_KEY } from "./page-enter";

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

describe("page enter skip", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", mockStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("consomme le skip une seule fois", () => {
    markPageEnterSkip();
    expect(sessionStorage.getItem(PAGE_ENTER_SKIP_KEY)).toBe("1");
    expect(consumePageEnterSkip()).toBe(true);
    expect(consumePageEnterSkip()).toBe(false);
  });
});
