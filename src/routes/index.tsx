import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import heroImg from "@/assets/hero.jpg";
import ariaNoir from "@/assets/gallery-aria-noir.jpg";
import koblaGold from "@/assets/gallery-kobla-gold.jpg";
import makolaSmoked from "@/assets/gallery-makola-smoked.jpg";
import nimaTortoise from "@/assets/gallery-nima-tortoise.jpg";
import reviewAma from "@/assets/review-ama.jpg";

const PHONE = "0508041316";
const WHATSAPP = "233508041316"; // Ghana country code
const DIRECTIONS_URL =
  "https://www.google.com/maps/search/?api=1&query=Poshnluxury+eyewear+Lashibi+Accra";

const gallery = [
  { name: "Aria Noir", desc: "Glossy cat-eye · UV400", img: ariaNoir },
  { name: "Kobla Gold", desc: "Metal round · tinted", img: koblaGold },
  { name: "Makola Smoked", desc: "Square frame · grey", img: makolaSmoked },
  { name: "Nima Tortoise", desc: "Oversized · brown", img: nimaTortoise },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Poshnluxury Eyewear — Luxury Sunglasses in Lashibi, Accra" },
      {
        name: "description",
        content:
          "Poshnluxury is a premium sunglasses boutique in Lashibi, Accra. Glossy designer frames cut for the Ghanaian sun. Call or WhatsApp 050 804 1316.",
      },
      { property: "og:title", content: "Poshnluxury Eyewear — Luxury Sunglasses in Lashibi" },
      {
        property: "og:description",
        content:
          "Glossy designer sunglasses, cut for the Ghanaian sun. Visit Poshnluxury in Lashibi, Accra.",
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

function Index() {
  const rootRef = useReveal();

  return (
    <div
      ref={rootRef}
      className="bg-ink text-sand font-body min-h-screen pb-28"
    >
      {/* HERO */}
      <section className="relative h-[560px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#3a2c1c] via-[#241c15] to-[#1a1410]" />
        <img
          src={heroImg}
          alt="A confident woman wearing glossy gold-frame designer sunglasses in warm Accra sunlight"
          width={1080}
          height={1600}
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="hero-fade" />
        <div className="relative h-full flex flex-col justify-between px-6 pt-10 pb-8">
          <div className="flex items-center justify-between">
            <span className="font-display italic text-gold text-xl tracking-wide">
              Poshnluxury
            </span>
            <span className="text-[10px] uppercase tracking-[0.3em] text-cream/50">
              Eyewear · GH
            </span>
          </div>
          <div className="mt-14">
            <p className="text-[11px] uppercase tracking-[0.35em] text-gold mb-4">
              Lashibi, Accra
            </p>
            <h1 className="font-display text-6xl leading-[0.95] text-sand max-w-[30ch]">
              Shades that <span className="italic text-gold">slip</span> on sharp.
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-cream/70 max-w-[34ch] text-pretty">
              Glossy designer sunglasses, cut for the Ghanaian sun. Confident
              frames, poured gold, a little glamour.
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
            <p className="text-[11px] text-cream/50 mt-1">
              Sunglasses store · 2.6 km
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1.5 text-[11px] font-medium text-gold ring-1 ring-gold/25">
            <span className="size-1.5 rounded-full bg-gold" />
            Opens 9am Wed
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
          Poshnluxury is a small eyewear boutique in Lashibi where every frame is
          chosen by hand. We pair warm West-African light with glossy, sculpted
          acetate — the kind of sunglasses that make a plain street corner feel
          like a fitting room.
        </p>
      </section>

      {/* GALLERY */}
      <section className="pb-12">
        <div className="px-6 mb-5 flex items-end justify-between">
          <h3 className="font-display text-2xl text-sand">The Collection</h3>
          <span className="text-[11px] uppercase tracking-[0.25em] text-cream/40">
            Swipe
          </span>
        </div>
        <div className="gallery-track pl-6 pr-5">
          {gallery.map((item) => (
            <div key={item.name} className="snap-start-item shrink-0 w-[240px]">
              <img
                src={item.img}
                alt={`${item.name} — ${item.desc}`}
                width={768}
                height={1024}
                loading="lazy"
                className="w-[240px] aspect-[3/4] object-cover rounded-xl ring-1 ring-black/5"
              />
              <p className="mt-3 font-display text-lg text-sand">{item.name}</p>
              <p className="text-[12px] text-cream/50">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* REVIEW */}
      <section className="px-6 pb-14">
        <div
          data-reveal
          className="rise-on-scroll glass rounded-2xl ring-1 ring-black/5 p-6"
        >
          <div
            className="flex gap-1 text-gold text-lg mb-3"
            aria-label="5.0 out of 5"
          >
            <span>★</span>
            <span>★</span>
            <span>★</span>
            <span>★</span>
            <span>★</span>
          </div>
          <p className="font-display text-2xl leading-snug text-sand italic">
            “The first thing I noticed was the fit. These sit like they were made
            for me — and the gold rim catches the sun all day.”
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

      {/* STICKY ACTION BAR */}
      <div className="glassbar fixed bottom-0 inset-x-0 z-20 px-4 pt-3 pb-4 border-t border-cream/10">
        <div className="flex gap-2.5">
          <a
            href={`tel:${PHONE}`}
            className="flex-1 bg-gold text-ink font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-gold transition-colors hover:brightness-95"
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
          <a
            href={DIRECTIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 bg-cream/10 text-sand font-medium text-sm h-12 rounded-xl grid place-items-center ring-1 ring-cream/15 transition-colors hover:bg-cream/15"
          >
            Directions
          </a>
        </div>
      </div>
    </div>
  );
}
