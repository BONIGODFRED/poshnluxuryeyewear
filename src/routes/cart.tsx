import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { cedis, useCart } from "@/lib/cart";
import { WHATSAPP } from "@/lib/shop";
import { PAY_NAME, PAY_NUMBER } from "@/lib/orders";
import { useChristmasSeason } from "@/components/ChristmasSeason";
import { useOnline } from "@/hooks/use-online";
import { canSendOnlineOrder } from "@/lib/offline-policy";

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
    .regex(/^[0-9+\-\s()]+$/, "Phone can only contain numbers")
    .refine((v) => {
      const digits = v.replace(/\D/g, "");
      return digits.length >= 9 && digits.length <= 13;
    }, "Please enter a valid phone number, e.g. 050 000 0000"),
  location: z.string().trim().min(3, "Please enter your delivery location").max(140),
  note: z.string().trim().max(300).optional(),
});

function CartPage() {
  const online = useOnline();
  const christmas = useChristmasSeason();
  const { lines, total, count, setQty, remove, clear } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", location: "", note: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pay, setPay] = useState<"" | "delivery" | "now">("");
  const [shot, setShot] = useState<string | null>(null);
  const [giftWrap, setGiftWrap] = useState(false);

  const onShot = (file: File | undefined) => {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      setShot(c.toDataURL("image/jpeg", 0.8));
      setErrors((e) => ({ ...e, pay: "" }));
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const canSend = pay === "delivery" || (pay === "now" && !!shot);

  const sendOrder = () => {
    if (!canSendOnlineOrder(navigator.onLine)) {
      setErrors({ pay: "Connect to the internet to send your order on WhatsApp." });
      return;
    }
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        next[String(i.path[0])] = i.message;
      });
      if (!pay) next["pay"] = "Please choose how you'll pay";
      setErrors(next);
      return;
    }
    if (!pay || (pay === "now" && !shot)) {
      setErrors({ pay: !pay ? "Please choose how you'll pay" : "Please upload your payment screenshot" });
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
        note: [christmas && giftWrap ? "🎁 Gift wrap please" : "", d.note ?? ""].filter(Boolean).join(" — "),
        items: lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty, price: l.price })),
        item_count: count,
        total_cedis: total,
        status: "new",
        payment_method: pay,
        payment_screenshot: pay === "now" ? shot : null,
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
      christmas && giftWrap ? "*🎁 Gift wrap:* Yes please" : "",
      d.note ? `*Note:* ${d.note}` : "",
      "",
      `*Items (${count}):*`,
      items,
      "",
      `*Total: ${cedis(total)}*`,
      "",
      pay === "now"
        ? `*Payment:* Paid now by mobile money to ${PAY_NUMBER} (${PAY_NAME}). I'm attaching my payment screenshot below 👇`
        : "*Payment:* Pay on delivery",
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
              <div key={l.id} className="glass rounded-xl ring-1 ring-black/5 p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-lg text-sand leading-tight truncate">{l.name}</p>
                    <p className="text-[12px] text-cream/60">{cedis(l.price)} each</p>
                  </div>
                  <p className="font-medium text-gold whitespace-nowrap">{cedis(l.price * l.qty)}</p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="grid grid-cols-[2.75rem_2.5rem_2.75rem] items-center h-11 rounded-xl ring-1 ring-cream/15 bg-cream/5">
                    <button
                      aria-label={`Reduce ${l.name}`}
                      onClick={() => setQty(l.id, l.qty - 1)}
                      className="h-full text-lg text-sand"
                    >
                      −
                    </button>
                    <span className="text-center text-sm font-medium" aria-live="polite">{l.qty}</span>
                    <button
                      aria-label={`Add another ${l.name}`}
                      onClick={() => setQty(l.id, l.qty + 1)}
                      className="h-full text-lg text-sand"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => remove(l.id)}
                    className="h-11 px-3 rounded-xl text-[13px] text-cream/70 ring-1 ring-cream/15 hover:text-gold"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-cream/10 pt-4">
            <span className="text-sm text-cream/60">Total ({count} {count === 1 ? "item" : "items"})</span>
            <span className="font-display text-2xl text-gold">{cedis(total)}</span>
          </div>

          <h2 className="font-display text-2xl text-sand mt-10 mb-1">Your details</h2>
          <p className="text-[12px] text-cream/55 mb-4">One quick step — then we open WhatsApp for you.</p>
          <div className="space-y-3">
            {(
              [
                { key: "name", label: "Full name", placeholder: "Ama Darko", auto: "name" },
                { key: "phone", label: "Phone number", placeholder: "050 000 0000", auto: "tel" },
                { key: "location", label: "Delivery location", placeholder: "Lashibi, Accra", auto: "street-address" },
                { key: "note", label: "Note (optional)", placeholder: "Any extra details", auto: "off" },
              ] as const
            ).map((f) => (
              <div key={f.key}>
                <label htmlFor={`f-${f.key}`} className="block text-[11px] uppercase tracking-[0.2em] text-cream/55 mb-1.5">
                  {f.label}
                </label>
                <input
                  id={`f-${f.key}`}
                  value={form[f.key]}
                  onChange={(e) => {
                    setForm({ ...form, [f.key]: e.target.value });
                    if (errors[f.key]) setErrors({ ...errors, [f.key]: "" });
                  }}
                  placeholder={f.placeholder}
                  maxLength={f.key === "phone" ? 20 : f.key === "name" ? 80 : f.key === "location" ? 140 : 300}
                  inputMode={f.key === "phone" ? "tel" : "text"}
                  type={f.key === "phone" ? "tel" : "text"}
                  autoComplete={f.auto}
                  aria-invalid={!!errors[f.key]}
                  className={`w-full h-12 rounded-xl bg-cream/8 ring-1 px-4 text-base text-sand placeholder:text-cream/30 focus:outline-none focus:ring-2 focus:ring-gold/60 ${
                    errors[f.key] ? "ring-destructive" : "ring-cream/15"
                  }`}
                />
                {errors[f.key] && (
                  <p className="mt-1 text-[12px] text-destructive">{errors[f.key]}</p>
                )}
              </div>
            ))}
          </div>

          {christmas && <label className="mt-4 flex items-center gap-3 rounded-xl bg-gold/10 ring-1 ring-gold/30 px-4 h-12 text-sm text-sand cursor-pointer">
            <input
              type="checkbox"
              checked={giftWrap}
              onChange={(e) => setGiftWrap(e.target.checked)}
              className="size-5 accent-gold"
            />
            🎁 Wrap it as a Christmas gift
          </label>}

          <h2 className="font-display text-2xl text-sand mt-8 mb-3">How would you like to pay?</h2>
          <div className="space-y-2">
            {(
              [
                { v: "delivery", t: "1. Pay on delivery", s: "Pay when your frames arrive" },
                { v: "now", t: "2. Pay now (Mobile Money)", s: `Send to ${PAY_NUMBER}` },
              ] as const
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => {
                  setPay(o.v);
                  setErrors((e) => ({ ...e, pay: "" }));
                }}
                aria-pressed={pay === o.v}
                className={`w-full text-left rounded-xl p-4 ring-1 ${
                  pay === o.v ? "ring-2 ring-gold bg-gold/10" : "ring-cream/15 bg-cream/5"
                }`}
              >
                <p className="text-sm font-medium text-sand">{o.t}</p>
                <p className="text-[12px] text-cream/60">{o.s}</p>
              </button>
            ))}
          </div>

          {pay === "now" && (
            <div className="mt-4 glass rounded-xl ring-1 ring-black/5 p-4 space-y-3">
              <p className="text-sm text-sand">
                Send <span className="font-semibold text-gold">{cedis(total)}</span> to{" "}
                <span className="font-semibold">{PAY_NUMBER}</span>
              </p>
              <p className="text-[12px] text-cream/70">
                Name that will show: <span className="font-semibold text-sand">{PAY_NAME}</span>
              </p>
              <p className="text-[12px] text-cream/60">
                After paying, take a screenshot and upload it here.
              </p>
              <label className="flex h-11 items-center justify-center rounded-xl ring-1 ring-gold/60 text-sm text-gold cursor-pointer">
                {shot ? "Change screenshot" : "Upload payment screenshot"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => onShot(e.target.files?.[0])}
                />
              </label>
              {shot && <img src={shot} alt="Your payment screenshot" className="max-h-56 rounded-lg mx-auto" />}
            </div>
          )}
          {errors["pay"] && <p className="mt-2 text-[12px] text-destructive">{errors["pay"]}</p>}

          <button
            onClick={sendOrder}
            disabled={!canSend || !canSendOnlineOrder(online)}
            className="mt-6 w-full h-13 py-4 rounded-xl bg-gold text-ink font-medium text-sm disabled:opacity-40"
          >
            Send order on WhatsApp · {cedis(total)}
          </button>
          {!online && <p role="status" className="mt-3 text-sm text-gold text-center">Your bag is saved. Connect to the internet to place your order.</p>}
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
