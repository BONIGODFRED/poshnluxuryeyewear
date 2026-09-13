import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import heroImg from "@/assets/hero.jpg";
import ariaNoir from "@/assets/gallery-aria-noir.jpg";
import koblaGold from "@/assets/gallery-kobla-gold.jpg";
import makolaSmoked from "@/assets/gallery-makola-smoked.jpg";
import nimaTortoise from "@/assets/gallery-nima-tortoise.jpg";
import reviewAma from "@/assets/review-ama.jpg";
import { supabase } from "@/integrations/supabase/client";
import { cedis, useCart, type Product } from "@/lib/cart";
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
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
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
    return () => {
      active = false;
      io.disconnect();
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
  const { ref, src } = useLazyProductImage(
    product.id,
    fallbackImages[product.name],
  );
  return (
    <div className="relative" ref={ref}>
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

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Poshnluxury Eyewear — Shop Luxury Sunglasses in Lashibi, Accra" },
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
  const [status, setStatus] = useState(() => getShopStatus());
  useEffect(() => {
    setStatus(getShopStatus());
    const id = setInterval(() => setStatus(getShopStatus()), 60_000);
    return () => clearInterval(id);
  }, []);
  return status;
}

function Index() {
  const rootRef = useReveal();
  const cart = useCart();
  const status = useShopStatus();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState<Product | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("products")
      .select("id,name,description,price_cedis,in_stock,sort_order")
      .order("sort_order", { ascending: true })
      .then(({ data }) => {
        if (!active) return;
        setProducts(
          (data ?? []).map((p) => ({ ...p, image_url: null }) as Product[]),
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div ref={rootRef} className="bg-ink text-sand font-body min-h-screen pb-28">
      {/* HERO */}
      <section className="relative h-[560px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#2a1f4d] via-[#1d1539] to-[#120c24]" />
        <img
          src={heroImg}
          alt="A confident woman wearing glossy gold-frame designer sunglasses in warm Accra sunlight"
          width={1080}
          height={1600}
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="hero-fade" />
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

      {/* SHOP */}
      <section id="shop" className="px-6 pb-12">
        <div className="mb-5 flex items-end justify-between">
          <h3 className="font-display text-3xl text-sand">Shop</h3>
          <span className="text-[11px] uppercase tracking-[0.25em] text-cream/40">
            {products.length} frames
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-cream/50">Loading frames…</p>
        ) : products.length === 0 ? (
          <p className="text-sm text-cream/50">No frames listed yet — check back soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {products.map((p) => {
              const img = p.image_url || fallbackImages[p.name];
              return (
                <div key={p.id} className="flex flex-col">
                  <div className="relative">
                    {img ? (
                      <button
                        type="button"
                        onClick={() => setZoomed(p)}
                        className="block w-full text-left"
                        aria-label={`View ${p.name} larger`}
                      >
                        <img
                          src={img}
                          alt={`${p.name} — ${p.description}`}
                          loading="lazy"
                          className={`w-full aspect-[3/4] object-cover rounded-xl ring-1 ring-black/5 transition-transform duration-200 hover:scale-[1.03] ${
                            p.in_stock ? "" : "opacity-40"
                          }`}
                        />
                      </button>
                    ) : (
                      <div className="w-full aspect-[3/4] rounded-xl bg-cream/5 ring-1 ring-cream/10" />
                    )}
                    {!p.in_stock && (
                      <span className="absolute top-2 left-2 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] uppercase tracking-wider text-cream/80 ring-1 ring-cream/20">
                        Out of stock
                      </span>
                    )}
                    {img && (
                      <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] text-sand/90 backdrop-blur-sm pointer-events-none">
                        🔍 Tap to view
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-display text-lg text-sand leading-tight">{p.name}</p>
                  <p className="text-[12px] text-cream/50">{p.description}</p>
                  <p className="mt-1 text-sm text-gold">{cedis(Number(p.price_cedis))}</p>
                  <button
                    type="button"
                    disabled={!p.in_stock}
                    onClick={() => {
                      cart.add(p);
                      setAdded(p.id);
                      setTimeout(() => setAdded(null), 1200);
                    }}
                    className="mt-2 h-10 rounded-lg bg-gold text-ink text-sm font-medium disabled:bg-cream/10 disabled:text-cream/40 transition-colors"
                  >
                    {!p.in_stock ? "Unavailable" : added === p.id ? "Added ✓" : "Add to bag"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* REVIEW */}
      <section className="px-6 pb-12">
        <div data-reveal className="rise-on-scroll glass rounded-2xl ring-1 ring-black/5 p-6">
          <div className="flex gap-1 text-gold text-lg mb-3" aria-label="5.0 out of 5">
            <span>★</span>
            <span>★</span>
            <span>★</span>
            <span>★</span>
            <span>★</span>
          </div>
          <p className="font-display text-2xl leading-snug text-sand italic">
            “The first thing I noticed was the fit. These sit like they were made for me — and the
            gold rim catches the sun all day.”
          </p>
          <div className="mt-5 flex items-center gap-3">
            <img
              src={reviewAma}
              alt="Ama D., reviewer"
              width={40}
              height={40}
              loading="lazy"
              className="size-10 rounded-full object-cover ring-1 ring-black/5"
            />
            <div>
              <p className="text-sm font-medium text-sand">Ama D.</p>
              <p className="text-[11px] text-cream/50">Local Guide · 1 review</p>
            </div>
          </div>
        </div>
      </section>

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

      {/* STICKY ACTION BAR */}
      <div className="glassbar fixed bottom-0 inset-x-0 z-20 px-4 pt-3 pb-4 border-t border-cream/10">
        <div className="flex gap-2.5">
          <Link
            to="/cart"
            className="flex-[1.4] bg-gold text-ink font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-gold transition-colors hover:brightness-95"
          >
            Bag · {cart.count} {cart.count > 0 && `· ${cedis(cart.total)}`}
          </Link>
          <a
            href={`tel:${PHONE}`}
            className="flex-1 bg-cream/10 text-sand font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-cream/15 transition-colors hover:bg-cream/15"
          >
            Call
          </a>
          <a
            href={`https://wa.me/${WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 bg-cream/10 text-sand font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-cream/15 transition-colors hover:bg-cream/15"
          >
            WhatsApp
          </a>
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
              const zImg = zoomed.image_url || fallbackImages[zoomed.name];
              return zImg ? (
                <img
                  src={zImg}
                  alt={`${zoomed.name} — ${zoomed.description}`}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
                />
              ) : (
                <div className="w-full aspect-[3/4] rounded-xl bg-cream/10" />
              );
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
