import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

type SortKey = "featured" | "newest" | "price-asc" | "price-desc";
import heroImg from "@/assets/hero.jpg";
import christmasHero from "@/assets/hero-christmas.jpg";
import vanessaAvatar from "@/assets/vanessa.png";
import christmasVanessa from "@/assets/vanessa-christmas.png";
import { useChristmasSeason } from "@/components/ChristmasSeason";
import ariaNoir from "@/assets/gallery-aria-noir.jpg";
import koblaGold from "@/assets/gallery-kobla-gold.jpg";
import makolaSmoked from "@/assets/gallery-makola-smoked.jpg";
import nimaTortoise from "@/assets/gallery-nima-tortoise.jpg";
import { Reviews } from "@/components/Reviews";
import { WelcomeVoice } from "@/components/WelcomeVoice";
import { LetterPromotion } from "@/components/LetterPromotion";
import { ChristmasCountdown, ChristmasEffects } from "@/components/ChristmasEffects";
import { supabase } from "@/integrations/supabase/client";
import { cedis, useCart, type Product } from "@/lib/cart";
import { orderFeaturedProducts } from "@/lib/product-order";
import { useOnline } from "@/hooks/use-online";
import {
  DIRECTIONS_URL,
  getShopStatus,
  PHONE,
  SOCIALS,
  WHATSAPP,
} from "@/lib/shop";

const fallbackImages: Record<string, string> = {
  "Aria Noir": ariaNoir,
  "Kobla Gold": koblaGold,
  "Makola Smoked": makolaSmoked,
  "Nima Tortoise": nimaTortoise,
};

/** Lazy-loads a product's photo from the database only when it scrolls near the viewport. */
function useLazyProductImage(id: string, fallback?: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(fallback ?? null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let active = true;
    let seen = false;
    const refresh = () => {
      if (!seen) return;
      void supabase.from("products").select("image_url").eq("id", id).single().then(({ data }) => {
        if (!active) return;
        if (data?.image_url) setSrc(data.image_url);
        setLoaded(true);
      });
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          seen = true;
          supabase
            .from("products")
            .select("image_url")
            .eq("id", id)
            .single()
            .then(({ data }) => {
              if (!active) return;
              const url = data?.image_url ?? null;
              setSrc(url || fallback || null);
              setLoaded(true);
            });
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    window.addEventListener("online", refresh);
    navigator.serviceWorker?.addEventListener("controllerchange", refresh);
    return () => {
      active = false;
      io.disconnect();
      window.removeEventListener("online", refresh);
      navigator.serviceWorker?.removeEventListener("controllerchange", refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return { ref, src, loaded };
}

function ProductPhoto({
  product,
  onZoom,
}: {
  product: Product;
  onZoom: () => void;
}) {
  const christmas = useChristmasSeason();
  const { ref, src } = useLazyProductImage(
    product.id,
    fallbackImages[product.name],
  );
  return (
    <div className={`relative ${christmas ? "candy-frame" : ""}`} ref={ref}>
      {christmas && <>
        <span className="snow-pile z-[1]" />
        <span className="absolute -bottom-1 -right-1 z-[2] text-2xl drop-shadow pointer-events-none" aria-hidden="true">🎄</span>
      </>}
      {src ? (
        <button
          type="button"
          onClick={onZoom}
          className="block w-full text-left"
          aria-label={`View ${product.name} larger`}
        >
          <img
            src={src}
            alt={`${product.name} — ${product.description}`}
            loading="lazy"
            className={`w-full aspect-[3/4] object-cover rounded-xl ring-1 ring-black/5 transition-transform duration-200 hover:scale-[1.03] ${
              product.in_stock ? "" : "opacity-40"
            }`}
          />
        </button>
      ) : (
        <div className="w-full aspect-[3/4] rounded-xl bg-cream/5 ring-1 ring-cream/10" />
      )}
      {!product.in_stock && (
        <span className="absolute top-2 left-2 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] uppercase tracking-wider text-cream/80 ring-1 ring-cream/20">
          Out of stock
        </span>
      )}
      {src && (
        <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] text-sand/90 backdrop-blur-sm pointer-events-none">
          🔍 Tap to view
        </span>
      )}
    </div>
  );
}

/** Fetches the full-resolution photo for the zoom modal on demand. */
function ZoomImage({ product }: { product: Product }) {
  const [src, setSrc] = useState<string | null>(
    fallbackImages[product.name] ?? null,
  );
  useEffect(() => {
    let active = true;
    supabase
      .from("products")
      .select("image_url")
      .eq("id", product.id)
      .single()
      .then(({ data }) => {
        if (!active) return;
        setSrc(data?.image_url || fallbackImages[product.name] || null);
      });
    return () => {
      active = false;
    };
  }, [product.id]);
  return src ? (
    <img
      src={src}
      alt={`${product.name} — ${product.description}`}
      className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
    />
  ) : (
    <div className="w-full aspect-[3/4] rounded-xl bg-cream/10" />
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Poshnluxury Eyewear — Luxury Sunglasses in Lashibi, Accra" },
      {
        name: "description",
        content:
          "Shop glossy designer sunglasses from Poshnluxury in Lashibi, Accra. Add to cart and order straight on WhatsApp. Call 050 804 1316.",
      },
      { property: "og:title", content: "Poshnluxury Eyewear — Shop Luxury Sunglasses" },
      {
        property: "og:description",
        content:
          "Glossy designer sunglasses, cut for the Ghanaian sun. Order straight on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

function useShopStatus() {
  const [status, setStatus] = useState({ open: false, label: "Opening hours" });
  useEffect(() => {
    setStatus(getShopStatus());
    const id = setInterval(() => setStatus(getShopStatus()), 60_000);
    return () => clearInterval(id);
  }, []);
  return status;
}

function Index() {
  const online = useOnline();
  const christmas = useChristmasSeason();
  const rootRef = useReveal();
  const cart = useCart();
  const status = useShopStatus();
  const [products, setProducts] = useState<(Product & { created_at: string; stock_qty: number | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
  const [inStockOnly, setInStockOnly] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter(
      (p) => (!q || p.name.toLowerCase().includes(q)) && (!inStockOnly || p.in_stock),
    );
    const sorted = sort === "featured" ? orderFeaturedProducts(list) : [...list];
    if (sort === "price-asc") sorted.sort((a, b) => Number(a.price_cedis) - Number(b.price_cedis));
    else if (sort === "price-desc") sorted.sort((a, b) => Number(b.price_cedis) - Number(a.price_cedis));
    else if (sort === "newest") sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return sorted;
  }, [products, query, sort, inStockOnly]);

  // Christmas gift picks: in-stock frames, newest first (uses existing product data only).
  const giftPicks = useMemo(
    () =>
      products
        .filter((p) => p.in_stock)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 8),
    [products],
  );

  useEffect(() => {
    let active = true;
    const refresh = () => { void supabase
      .from("products")
      .select("id,name,description,price_cedis,in_stock,sort_order,created_at,stock_qty")
      .order("sort_order", { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) setProducts(data.map((p) => ({ ...p, image_url: null })));
        setLoading(false);
      }); };
    refresh();
    window.addEventListener("online", refresh);
    navigator.serviceWorker?.addEventListener("controllerchange", refresh);
    return () => {
      active = false;
      window.removeEventListener("online", refresh);
      navigator.serviceWorker?.removeEventListener("controllerchange", refresh);
    };
  }, []);

  return (
    <div ref={rootRef} className="bg-ink text-sand font-body min-h-screen pb-28">
      <WelcomeVoice />
      <LetterPromotion />
      {!online && <p role="status" className="bg-ink2 text-sand px-4 py-3 text-center text-sm">
        You're browsing saved glasses. Prices and stock may have changed. Connect to the internet to order or chat with Vanessa.
      </p>}
      {christmas && <ChristmasEffects />}

      {/* CHRISTMAS BANNER */}
      {christmas && <div className="bg-gold text-ink text-center px-4 py-2.5 text-[13px] font-medium tracking-wide">
        🎄 Merry Christmas to you our lovely consumer 🎁
      </div>}

      {/* HERO */}
      <section className="relative h-[560px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-gold via-emerald to-sand" />
        <img
          src={christmas ? christmasHero : heroImg}
          alt="A confident woman wearing glossy gold-frame designer sunglasses in warm Accra sunlight"
          width={1080}
          height={1600}
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="hero-fade" />
        {christmas && <div className="snowfall" aria-hidden="true" />}
        <div className="relative h-full flex flex-col px-6 pt-10 pb-8">
          <div className="flex items-center justify-between">
            <span className="font-display italic text-hero-accent text-xl tracking-wide">Poshnluxury</span>
            <Link
              to="/cart"
              className="rounded-full bg-hero-text/10 px-3 py-1.5 text-[11px] text-hero-text ring-1 ring-hero-text/20"
            >
              Cart · {cart.count}
            </Link>
          </div>
          <div className="mt-10">
            <p className="text-[11px] uppercase tracking-[0.35em] text-hero-accent mb-4">Lashibi, Accra</p>
            <h1 className="font-display text-6xl leading-[0.95] text-hero-text max-w-[30ch]">
              Shades that <span className="italic text-hero-accent">slip</span> on sharp.
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-hero-text/70 max-w-[34ch] text-pretty">
              Glossy designer sunglasses, cut for the Ghanaian sun. Add your picks to the bag and
              order straight on WhatsApp.
            </p>
          </div>
        </div>
      </section>

      {/* FLOATING GLASS STATUS CARD */}
      <div
        data-reveal
        className="rise-on-scroll glass relative z-10 -mt-16 mx-5 rounded-2xl ring-1 ring-black/5 p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-2xl text-sand leading-tight">
              5.0 <span className="text-gold">★</span>
            </p>
            <p className="text-[11px] text-cream/50 mt-1">Sunglasses store · 2.6 km</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium ring-1 transition-colors ${
              status.open
                ? "bg-emerald/15 text-emerald ring-emerald/25"
                : "bg-gold/15 text-gold ring-gold/25"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${status.open ? "bg-emerald" : "bg-gold"}`}
            />
            {status.label}
          </span>
        </div>
        <div className="mt-4 pt-4 border-t border-cream/10 flex items-center gap-5 text-[12px] text-cream/60">
          <span>Lashibi, Accra</span>
          <span className="text-cream/25">/</span>
          <a href={`tel:${PHONE}`} className="hover:text-gold transition-colors">
            {PHONE}
          </a>
        </div>
      </div>

      <ChristmasCountdown />

      {/* ABOUT */}
      <section className="px-6 pt-16 pb-10">
        <div data-reveal className="rise-on-scroll flex items-center gap-3 mb-5">
          <span className="h-px w-6 bg-gold" />
          <h2 className="font-display italic text-3xl text-sand">The House</h2>
        </div>
        <p
          data-reveal
          className="rise-on-scroll text-base leading-relaxed text-cream/75 max-w-[46ch] text-pretty"
        >
          Poshnluxury is a small eyewear boutique in Lashibi where every frame is chosen by hand. We
          pair warm West-African light with glossy, sculpted acetate — the kind of sunglasses that
          make a plain street corner feel like a fitting room.
        </p>
      </section>

      {/* CHRISTMAS GIFT PICKS */}
      {christmas && giftPicks.length > 0 && (
        <section className="px-5 pb-12">
          <div className="rounded-2xl bg-ink2 ring-1 ring-gold/25 p-5">
            <p className="text-[11px] uppercase tracking-[0.3em] text-emerald mb-1">🎁 Christmas gift ideas</p>
            <h3 className="font-display text-3xl text-sand">Gifts they'll wear all year</h3>
            <p className="text-[13px] text-cream/70 mt-1 mb-4">
              Hand-picked frames for the season. Tick "gift wrap" in your bag when you order.
            </p>
            <div className="gallery-track">
              {giftPicks.map((p) => (
                <div key={p.id} className="snap-start-item shrink-0 w-40 flex flex-col">
                  <ProductPhoto product={p} onZoom={() => setZoomed(p)} />
                  <p className="mt-2 font-display text-base text-sand leading-tight truncate">{p.name}</p>
                  <p className="text-sm text-gold">{cedis(Number(p.price_cedis))}</p>
                  <button
                    type="button"
                    onClick={() => cart.add(p)}
                    className="mt-2 h-9 rounded-lg bg-emerald text-ink text-[13px] font-medium"
                  >
                    🎁 Add gift
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SHOP */}
      <section id="shop" className="px-5 pb-12">
        <div className="mb-4 flex items-end justify-between">
          <h3 className="font-display text-3xl text-sand">Shop</h3>
          <span className="text-[11px] uppercase tracking-[0.25em] text-cream/40">
            {visible.length} of {products.length} frames
          </span>
        </div>

        <div className="mb-5 space-y-2.5">
          <div className="relative">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search frames by name"
              aria-label="Search frames by name"
              maxLength={60}
              className="w-full h-12 rounded-xl bg-ink2 ring-1 ring-cream/15 pl-4 pr-10 text-sm text-sand placeholder:text-cream/40 focus:outline-none focus:ring-2 focus:ring-gold/60"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 size-8 grid place-items-center rounded-full text-cream/60"
              >
                ✕
              </button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2.5">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort frames"
              className="h-11 min-w-0 rounded-xl bg-ink2 ring-1 ring-cream/15 px-3 text-sm text-sand focus:outline-none focus:ring-2 focus:ring-gold/60"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
            <button
              type="button"
              aria-pressed={inStockOnly}
              onClick={() => setInStockOnly((v) => !v)}
              className={`h-11 shrink-0 rounded-xl px-3.5 text-[13px] font-medium ring-1 transition-colors ${
                inStockOnly
                  ? "bg-gold text-ink ring-gold"
                  : "bg-ink2 text-sand ring-cream/15"
              }`}
            >
              {inStockOnly ? "✓ In stock only" : "In stock only"}
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-cream/50">Loading frames…</p>
        ) : products.length === 0 ? (
          <p className="text-sm text-cream/50">No frames listed yet — check back soon.</p>
        ) : visible.length === 0 ? (
          <div className="rounded-xl bg-ink2 ring-1 ring-cream/10 p-5 text-sm text-cream/70">
            No frames match your search.
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setInStockOnly(false);
              }}
              className="ml-2 text-gold underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {visible.map((p) => {
              const line = cart.lines.find((l) => l.id === p.id);
              return (
                <div key={p.id} className="flex flex-col min-w-0">
                  <ProductPhoto product={p} onZoom={() => setZoomed(p)} />
                  <p className="mt-3 font-display text-lg text-sand leading-tight">{p.name}</p>
                  <p className="text-[12px] text-cream/50">{p.description}</p>
                  <p className="mt-1 text-sm text-gold">{cedis(Number(p.price_cedis))}</p>
                  {p.in_stock && p.stock_qty != null && p.stock_qty > 0 && (
                    <p className={`text-[11px] mt-0.5 ${p.stock_qty <= 2 ? "text-gold" : "text-cream/60"}`}>
                      {p.stock_qty <= 2 ? `Only ${p.stock_qty} left` : `${p.stock_qty} in stock`}
                    </p>
                  )}
                  {line && p.in_stock ? (
                    <div className="mt-2 h-10 grid grid-cols-[2.5rem_1fr_2.5rem] items-center rounded-lg ring-1 ring-gold/40 bg-gold/10">
                      <button
                        type="button"
                        aria-label={`Remove one ${p.name}`}
                        onClick={() => cart.setQty(p.id, line.qty - 1)}
                        className="h-full text-lg text-gold"
                      >
                        −
                      </button>
                      <span className="text-center text-sm text-sand">{line.qty} in bag</span>
                      <button
                        type="button"
                        aria-label={`Add another ${p.name}`}
                        onClick={() => cart.add(p)}
                        className="h-full text-lg text-gold"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!p.in_stock}
                      onClick={() => cart.add(p)}
                      className="mt-2 h-10 rounded-lg bg-gold text-ink text-sm font-medium disabled:bg-cream/10 disabled:text-cream/40 transition-colors"
                    >
                      {!p.in_stock ? "Unavailable" : "Add to bag"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* REVIEWS */}
      <Reviews />


      {/* SOCIALS */}
      <section className="px-6 pb-16">
        <h3 className="font-display text-2xl text-sand mb-4">Follow the house</h3>
        <div className="grid grid-cols-2 gap-3">
          {SOCIALS.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 grid place-items-center text-sm text-sand hover:bg-cream/15 transition-colors"
            >
              {s.name}
            </a>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-4 text-[11px] text-cream/40">
          <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
            Directions
          </a>
          <Link to="/auth">Owner login</Link>
        </div>
      </section>

      {/* STICKY ACTION BAR (Vanessa lives inside it so nothing floats over the page) */}
      <div className="glassbar fixed bottom-0 inset-x-0 z-20 px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-cream/10">
        <div className="flex gap-2">
          <Link
            to="/cart"
            className="flex-[1.6] min-w-0 bg-gold text-ink font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-gold transition-colors hover:brightness-95 px-2 truncate"
          >
            Bag · {cart.count} {cart.count > 0 && `· ${cedis(cart.total)}`}
          </Link>
          <a
            href={`tel:${PHONE}`}
            className="flex-1 min-w-0 bg-cream/10 text-sand font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-cream/15 transition-colors hover:bg-cream/15"
          >
            Call
          </a>
          <a
            href={`https://wa.me/${WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-0 bg-cream/10 text-sand font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-cream/15 transition-colors hover:bg-cream/15"
          >
            WhatsApp
          </a>
          <Link
            to="/chat"
            aria-label="Chat with Vanessa, our support assistant"
            className="shrink-0 size-12 rounded-xl bg-cream/10 ring-1 ring-gold/40 grid place-items-center"
          >
            <img
              src={christmas ? christmasVanessa : vanessaAvatar}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-full bg-ink object-cover"
            />
          </Link>
        </div>
      </div>

      {/* PRODUCT ZOOM MODAL */}
      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm"
          onClick={() => setZoomed(null)}
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <span className="font-display text-lg text-sand">{zoomed.name}</span>
            <button
              type="button"
              onClick={() => setZoomed(null)}
              className="size-9 rounded-full bg-cream/10 text-sand grid place-items-center ring-1 ring-cream/20 text-lg"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <div
            className="flex-1 flex items-center justify-center px-4 pb-4 overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              return <ZoomImage product={zoomed} />;
            })()}
          </div>
          <div
            className="px-4 pb-6 pt-3 bg-ink/95 border-t border-cream/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <p className="font-display text-xl text-sand">{zoomed.name}</p>
                <p className="text-[13px] text-cream/60 mt-0.5">{zoomed.description}</p>
              </div>
              <p className="text-lg text-gold font-medium whitespace-nowrap">
                {cedis(Number(zoomed.price_cedis))}
              </p>
            </div>
            <button
              type="button"
              disabled={!zoomed.in_stock}
              onClick={() => {
                cart.add(zoomed);
                setAdded(zoomed.id);
                setTimeout(() => setAdded(null), 1200);
                setZoomed(null);
              }}
              className="w-full h-12 rounded-xl bg-gold text-ink text-sm font-medium disabled:bg-cream/10 disabled:text-cream/40 transition-colors"
            >
              {!zoomed.in_stock
                ? "Unavailable"
                : added === zoomed.id
                  ? "Added ✓"
                  : "Add to bag"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
