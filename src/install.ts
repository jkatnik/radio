// "Install the app" offer. Chrome fires beforeinstallprompt; we keep it (no mini-infobar) and show our own offer.
// iPhone/iPad have no API: the offer explains "Udostępnij → Do ekranu początkowego". Taken from ostrakon.pl.
type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISSED = "radio.install-dismissed";
const QUIET_DAYS = 30;
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();

export function captureInstallPrompt(): void {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as InstallEvent;
    listeners.forEach((listener) => listener());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((listener) => listener());
  });
}

export const onInstallChange = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const canPrompt = () => deferred !== null;
// iPadOS introduces itself as a Mac, but a Mac has no touch screen.
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isInstalled = () =>
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function dismissedRecently(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISSED) ?? 0) < QUIET_DAYS * 24 * 3600 * 1000;
  } catch {
    return false;
  }
}

export function dismiss(): void {
  try {
    localStorage.setItem(DISMISSED, String(Date.now()));
  } catch {
    // storage unavailable: the offer comes back next time
  }
}

export async function prompt(): Promise<void> {
  const event = deferred;
  if (!event) return;
  deferred = null;
  await event.prompt();
  await event.userChoice.catch(() => undefined);
  listeners.forEach((listener) => listener());
}
