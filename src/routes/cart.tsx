import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { cedis, useCart } from "@/lib/cart";
import { WHATSAPP } from "@/lib/shop";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Bag — Poshnluxury Eyewear" },
      {
        name: "description",
        content:
          "Review your Poshnluxury sunglasses selection and send your order straight to our WhatsApp with your name, number and location.",
      },
      { property: "og:title", content: "Your Bag — Poshnluxury Eyewear" },
      {
        property: "og:description",
        content: "Send your sunglasses order straight to Poshnluxury on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .min(9, "Please enter a valid phone number")
    .max(20)
    .regex(/^[0-9+\-\s()]+$/, "Phone can only contain numbers"),
  location: z.string().trim().min(3, "Please enter your delivery location").max(140),
  note: z.string().trim().max(300).optional(),
});

function CartPage() {
  const { lines, total, count, setQty, remove, clear } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", location: "", note: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sendOrder = () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        next[String(i.path[0])] = i.message;
      });
      setErrors(next);
      return;
    }
    setErrors({});
    const d = parsed.data;

    // Keep a copy of the order in the shop's record book.
    // Must call .then() — the query only runs once it's awaited/then'd.
    supabase
      .from("orders")
      .insert({
        customer_name: d.name,
        customer_phone: d.phone,
        location: d.location,
        note: d.note ?? "",
        items: lines.map((l) => ({ name: l.name, qty: l.qty, price: l.price })),
        item_count: count,
        total_cedis: total,
        status: "new",
      })
      .then(({ error }) => {
        if (error) console.error("Order save failed", error);
      });

    const items = lines
      .map((l) => `• ${l.name} × ${l.qty} — ${cedis(l.price * l.qty)}`)
      .join("\n");
    const message = [
      "*New order — Poshnluxury Eyewear*",
      "",
      `*Name:* ${d.name}`,
      `*Phone:* ${d.phone}`,
      `*Location:* ${d.location}`,
      d.note ? `*Note:* ${d.note}` : "",
      "",
      `*Items (${count}):*`,
      items,
      "",
      `*Total: ${cedis(total)}*`,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, "_blank");
  };

  return (
    <div className="bg-ink text-sand font-body min-h-screen px-6 pt-10 pb-16">
      <div className="flex items-center justify-between mb-8">
        <span className="font-display italic text-gold text-xl">Poshnluxury</span>
        <Link to="/" className="text-[12px] text-cream/60 hover:text-gold">
          ← Keep shopping
        </Link>
      </div>

      <h1 className="font-display text-4xl text-sand mb-6">Your bag</h1>

      {lines.length === 0 ? (
        <div className="glass rounded-2xl p-6 ring-1 ring-black/5">
          <p className="text-sm text-cream/70">Your bag is empty.</p>
          <Link
            to="/"
            className="mt-4 inline-grid h-11 px-5 place-items-center rounded-xl bg-gold text-ink text-sm font-medium"
          >
            Browse frames
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {lines.map((l) => (
              <div
                key={l.id}
                className="glass rounded-xl ring-1 ring-black/5 p-4 flex items-center gap-3"
              >
                <div className="flex-1">
                  <p className="font-display text-lg text-sand leading-tight">{l.name}</p>
                  <p className="text-[12px] text-gold">{cedis(l.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    aria-label={`Reduce ${l.name}`}
                    onClick={() => setQty(l.id, l.qty - 1)}
                    className="size-8 rounded-lg bg-cream/10 ring-1 ring-cream/15 text-sand"
                  >
                    −
                  </button>
                  <span className="w-5 text-center text-sm">{l.qty}</span>
                  <button
                    aria-label={`Add another ${l.name}`}
                    onClick={() => setQty(l.id, l.qty + 1)}
                    className="size-8 rounded-lg bg-cream/10 ring-1 ring-cream/15 text-sand"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => remove(l.id)}
                  className="text-[11px] text-cream/40 hover:text-gold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-cream/10 pt-4">
            <span className="text-sm text-cream/60">Total ({count} items)</span>
            <span className="font-display text-2xl text-gold">{cedis(total)}</span>
          </div>

          <h2 className="font-display text-2xl text-sand mt-10 mb-4">Your details</h2>
          <div className="space-y-3">
            {(
              [
                { key: "name", label: "Full name", placeholder: "Ama Darko" },
                { key: "phone", label: "Phone number", placeholder: "050 000 0000" },
                { key: "location", label: "Delivery location", placeholder: "Lashibi, Accra" },
                { key: "note", label: "Note (optional)", placeholder: "Any extra details" },
              ] as const
            ).map((f) => (
              <div key={f.key}>
                <label className="block text-[11px] uppercase tracking-[0.2em] text-cream/45 mb-1.5">
                  {f.label}
                </label>
                <input
                  value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  maxLength={300}
                  inputMode={f.key === "phone" ? "tel" : "text"}
                  className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
                />
                {errors[f.key] && (
                  <p className="mt-1 text-[11px] text-red-300">{errors[f.key]}</p>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={sendOrder}
            className="mt-6 w-full h-13 py-4 rounded-xl bg-gold text-ink font-medium text-sm"
          >
            Send order on WhatsApp · {cedis(total)}
          </button>
          <button
            onClick={clear}
            className="mt-3 w-full h-11 rounded-xl bg-cream/8 ring-1 ring-cream/15 text-cream/70 text-sm"
          >
            Empty bag
          </button>
          <p className="mt-4 text-[11px] text-cream/40 text-center">
            Your order opens in WhatsApp with your name, number, location and total already filled
            in.
          </p>
        </>
      )}
    </div>
  );
}
