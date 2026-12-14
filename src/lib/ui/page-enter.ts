export const PAGE_ENTER_PATH_KEY = "byound-page-enter-path";
export const PAGE_ENTER_SKIP_KEY = "byound-page-enter-skip";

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
