/** Preview classification selects caching behavior, never access privileges. */
export function allowOfflineWorker(hostname: string, production: boolean, framed: boolean, disabled: boolean): boolean {
  const host = hostname.toLowerCase();
  const managed = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0] ?? "";
  const preview = managed && (
    /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) ||
    /^project--.+-dev$/.test(label) ||
    /^live--[0-9a-f-]{36}(?:-thr[_-][a-z0-9]+)?$/.test(label)
  );
  return production && !framed && !disabled && !preview &&
    !/(^|\.)(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(host);
}

export const canSendOnlineOrder = (online: boolean): boolean => online;

/** Shop pages whose HTML may be reopened without data. Never auth, orders, reviews or chat. */
const PUBLIC_NAVIGATION_PATHS = ["/", "/cart"] as const;

/** The canonical public shop page for this path, or null when it must never be cached. */
export function publicNavigationPath(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return (PUBLIC_NAVIGATION_PATHS as readonly string[]).includes(clean) ? clean : null;
}

export function publicCataloguePattern(origin: string): RegExp {
  const escaped = origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fields = "id,name,description,price_cedis,in_stock,sort_order,created_at,stock_qty".replaceAll(",", "(?:,|%2c)");
  return new RegExp(`^${escaped}/rest/v1/products\\?select=(?:${fields}|image_url)(?:&|$)`, "i");
}