import { allowOfflineWorker } from "./offline-policy";

/** Only the published app gets a worker. Development and previews clear our worker. */
export async function registerOfflineShop(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const allowed = allowOfflineWorker(window.location.hostname, import.meta.env.PROD,
    window.self !== window.top, new URLSearchParams(window.location.search).get("sw") === "off");
  if (!allowed) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter((r) => {
      const worker = r.active ?? r.waiting ?? r.installing;
      return worker && new URL(worker.scriptURL).pathname === "/sw.js";
    }).map((r) => r.unregister()));
    return;
  }
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  await navigator.serviceWorker.ready;
  // SSR has no index.html; seed just the public shop navigation on first visit.
  if (window.location.pathname === "/") {
    try {
      const cache = await caches.open(`workbox-runtime-${registration.scope}`);
      if (!(await cache.match("/"))) await cache.add("/");
    } catch { /* The next successful online visit can seed it. */ }
  }
}