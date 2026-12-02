// Installable app (PWA): service worker + the browser's "Install app" prompt.
let deferred = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; window.dispatchEvent(new Event('ajt-install-ready')); });
  window.addEventListener('appinstalled', () => { deferred = null; window.dispatchEvent(new Event('ajt-install-ready')); });
}
export const getInstallPrompt = () => deferred;
export const clearInstallPrompt = () => { deferred = null; };
export function registerSW() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
