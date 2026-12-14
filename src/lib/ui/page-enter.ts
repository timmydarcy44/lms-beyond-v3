export const PAGE_ENTER_PATH_KEY = "byound-page-enter-path";
export const PAGE_ENTER_SKIP_KEY = "byound-page-enter-skip";
export const PAGE_ENTER_PLAY_KEY = "byound-page-enter-play";

export function markPageEnterSkip() {
  try {
    sessionStorage.setItem(PAGE_ENTER_SKIP_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function consumePageEnterSkip() {
  try {
    const skip = sessionStorage.getItem(PAGE_ENTER_SKIP_KEY) === "1";
    if (skip) sessionStorage.removeItem(PAGE_ENTER_SKIP_KEY);
    return skip;
  } catch {
    return false;
  }
}

function motionBlocked() {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (document.documentElement.getAttribute("data-neuro") === "on") return true;
  return false;
}

/** Décide au rendu (premier paint) si le fondu doit jouer — pas après coup via classList. */
export function takePageEnterTurn(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  const blocked = motionBlocked();
  const skipWelcome = consumePageEnterSkip();
  try {
    const last = sessionStorage.getItem(PAGE_ENTER_PATH_KEY);
    const playing = sessionStorage.getItem(PAGE_ENTER_PLAY_KEY);

    if (!last) {
      sessionStorage.setItem(PAGE_ENTER_PATH_KEY, pathname);
      sessionStorage.removeItem(PAGE_ENTER_PLAY_KEY);
      return false;
    }

    if (last === pathname) {
      return !blocked && !skipWelcome && playing === pathname;
    }

    sessionStorage.setItem(PAGE_ENTER_PATH_KEY, pathname);
    if (blocked || skipWelcome) {
      sessionStorage.removeItem(PAGE_ENTER_PLAY_KEY);
      return false;
    }
    sessionStorage.setItem(PAGE_ENTER_PLAY_KEY, pathname);
    return true;
  } catch {
    return false;
  }
}

export function clearPageEnterPlay() {
  try {
    sessionStorage.removeItem(PAGE_ENTER_PLAY_KEY);
  } catch {
    /* ignore */
  }
}

export function syncNeuroHtml(enabled: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (enabled) root.setAttribute("data-neuro", "on");
  else root.removeAttribute("data-neuro");
}

export function readStoredNeuroMode() {
  try {
    if (localStorage.getItem("beyond_neuro_mode") === "on") return true;
    if (localStorage.getItem("dyslexiaMode") === "true") return true;
  } catch {
    /* ignore */
  }
  return false;
}

export function focusPageHeading(root: HTMLElement | null) {
  if (!root) return;
  const heading = root.querySelector("h1");
  if (!(heading instanceof HTMLElement)) return;
  heading.tabIndex = -1;
  heading.dataset.pageEnterFocus = "true";
  heading.focus({ preventScroll: true });
}
