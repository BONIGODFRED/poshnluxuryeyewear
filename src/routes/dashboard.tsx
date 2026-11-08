import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Stars } from "@/components/Stars";
import { supabase } from "@/integrations/supabase/client";
import { cedis, type Product } from "@/lib/cart";
import {
  formatOrderDate,
  ORDER_COLUMNS,
  ORDER_STATUS_LABEL,
  type Order,
  type OrderStatus,
} from "@/lib/orders";
import { formatReviewDate, REVIEW_COLUMNS, type Review } from "@/lib/reviews";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Owner Dashboard — Poshnluxury Eyewear" },
      { name: "description", content: "Manage Poshnluxury Eyewear products, prices and stock." },
      { property: "og:title", content: "Owner Dashboard — Poshnluxury Eyewear" },
      { property: "og:description", content: "Manage Poshnluxury Eyewear products, prices and stock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

type Draft = {
  name: string;
  description: string;
  price: string;
  image: string | null;
};

const emptyDraft: Draft = { name: "", description: "", price: "", image: null };

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 900 / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}

function Dashboard() {
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [openOrder, setOpenOrder] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data }, { data: reviewData }, { data: orderData }] = await Promise.all([
      supabase
        .from("products")
        .select("id,name,description,price_cedis,image_url,in_stock,sort_order,stock_qty")
        .order("sort_order", { ascending: true }),
      supabase
        .from("reviews")
        .select(REVIEW_COLUMNS)
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select(ORDER_COLUMNS)
        .order("created_at", { ascending: false }),
    ]);
    setProducts((data ?? []) as Product[]);
    setReviews((reviewData ?? []) as Review[]);
    setOrders((orderData ?? []) as unknown as Order[]);
  }, []);

  const setApproved = async (id: string, approved: boolean) => {
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, approved } : r)));
    await supabase.from("reviews").update({ approved }).eq("id", id);
  };

  const removeReview = async (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
    await supabase.from("reviews").delete().eq("id", id);
  };

  const setOrderStatus = async (id: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    await supabase.from("orders").update({ status }).eq("id", id);
  };

  useEffect(() => {
    (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        navigate({ to: "/auth" });
        return;
      }
      const { data: isAdmin } = await supabase.rpc("has_role", {
        _user_id: sessionData.session.user.id,
        _role: "admin",
      });
      if (!isAdmin) {
        setState("denied");
        return;
      }
      await load();
      setState("ready");
    })();
  }, [navigate, load]);

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.from("products").insert({
      name: draft.name.trim(),
      description: draft.description.trim(),
      price_cedis: Number(draft.price) || 0,
      image_url: draft.image,
      in_stock: true,
      sort_order: products.length,
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setDraft(emptyDraft);
    setMessage("Product added ✓");
    load();
  };

  const update = async (id: string, patch: Partial<Product>) => {
    const local = { ...patch };
    if (patch.stock_qty !== undefined && patch.stock_qty !== null) local.in_stock = patch.stock_qty > 0;
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...local } : p)));
    await supabase.from("products").update(patch).eq("id", id);
  };

  const needsRestock = products.filter((p) => p.stock_qty === 0);
  const runningLow = products.filter(
    (p) => typeof p.stock_qty === "number" && p.stock_qty > 0 && p.stock_qty <= 2,
  );

  const remove = async (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    await supabase.from("products").delete().eq("id", id);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  if (state === "loading") {
    return (
      <div className="bg-ink text-sand font-body min-h-screen grid place-items-center">
        <p className="text-sm text-cream/50">Loading dashboard…</p>
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="bg-ink text-sand font-body min-h-screen px-6 pt-16">
        <h1 className="font-display text-3xl text-sand mb-3">No access</h1>
        <p className="text-sm text-cream/60 mb-6">
          This account isn't the shop owner. Sign in with the owner account to manage products.
        </p>
        <button onClick={signOut} className="h-11 px-5 rounded-xl bg-gold text-ink text-sm font-medium">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="bg-ink text-sand font-body min-h-screen px-6 pt-10 pb-16">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link to="/" className="text-[12px] text-cream/50 hover:text-gold">
            ← Back to shop
          </Link>
          <h1 className="font-display text-4xl text-sand mt-2">Dashboard</h1>
        </div>
        <button
          onClick={signOut}
          className="text-[12px] text-cream/50 hover:text-gold ring-1 ring-cream/15 rounded-full px-3 py-1.5"
        >
          Sign out
        </button>
      </div>

      {(needsRestock.length > 0 || runningLow.length > 0) && (
        <div className="rounded-2xl ring-1 ring-gold/40 bg-gold/10 p-4 mb-8">
          <p className="font-display text-xl text-sand mb-1">Time to restock</p>
          {needsRestock.length > 0 && (
            <p className="text-[13px] text-cream/80">
              Sold out: {needsRestock.map((p) => p.name).join(", ")}
            </p>
          )}
          {runningLow.length > 0 && (
            <p className="text-[13px] text-cream/70 mt-1">
              Running low: {runningLow.map((p) => `${p.name} (${p.stock_qty} left)`).join(", ")}
            </p>
          )}
        </div>
      )}

      {/* ADD PRODUCT */}
      <form onSubmit={addProduct} className="glass rounded-2xl ring-1 ring-black/5 p-5 mb-10 space-y-3">
        <h2 className="font-display text-2xl text-sand">Add a frame</h2>
        <input
          required
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder="Name — e.g. Aria Noir"
          className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
        />
        <input
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          placeholder="Short description"
          className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
        />
        <input
          required
          type="number"
          min="0"
          step="0.01"
          value={draft.price}
          onChange={(e) => setDraft({ ...draft, price: e.target.value })}
          placeholder="Price in GH₵"
          className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
        />
        <label className="flex items-center justify-center h-12 rounded-xl bg-cream/8 ring-1 ring-dashed ring-cream/25 text-sm text-cream/60 cursor-pointer hover:bg-cream/15">
          {draft.image ? "Photo chosen ✓" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setDraft({ ...draft, image: await fileToDataUrl(file) });
            }}
          />
        </label>
        {draft.image && (
          <img src={draft.image} alt="New product preview" className="w-24 aspect-[3/4] object-cover rounded-lg ring-1 ring-cream/15" />
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full h-12 rounded-xl bg-gold text-ink font-medium text-sm disabled:opacity-60"
        >
          {busy ? "Saving…" : "Add product"}
        </button>
        {message && <p className="text-[12px] text-gold">{message}</p>}
      </form>

      {/* ORDER RECORD BOOK */}
      <h2 className="font-display text-2xl text-sand mb-1">Record book · {orders.length}</h2>
      <p className="text-[12px] text-cream/50 mb-4">
        Every order sent from the shop, newest first.
      </p>
      {orders.length > 0 && (
        <div className="glass rounded-2xl ring-1 ring-black/5 p-4 mb-4 flex justify-between text-center">
          <div>
            <p className="font-display text-2xl text-gold">
              {orders.filter((o) => o.status === "new").length}
            </p>
            <p className="text-[11px] text-cream/50">Awaiting</p>
          </div>
          <div>
            <p className="font-display text-2xl text-emerald">
              {orders.filter((o) => o.status === "fulfilled").length}
            </p>
            <p className="text-[11px] text-cream/50">Fulfilled</p>
          </div>
          <div>
            <p className="font-display text-2xl text-sand">
              {cedis(
                orders
                  .filter((o) => o.status === "fulfilled")
                  .reduce((sum, o) => sum + Number(o.total_cedis), 0),
              )}
            </p>
            <p className="text-[11px] text-cream/50">Earned</p>
          </div>
        </div>
      )}
      {orders.length === 0 ? (
        <p className="text-sm text-cream/50 mb-10">No orders yet.</p>
      ) : (
        <div className="space-y-3 mb-10">
          {orders.map((o) => {
            const isOpen = openOrder === o.id;
            return (
              <div key={o.id} className="glass rounded-2xl ring-1 ring-black/5 p-4">
                <button
                  type="button"
                  onClick={() => setOpenOrder(isOpen ? null : o.id)}
                  className="w-full text-left"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-sand">
                        #{o.order_no} · {o.customer_name}
                      </p>
                      <p className="text-[11px] text-cream/50">
                        {formatOrderDate(o.created_at)} · {o.item_count} item
                        {o.item_count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display text-xl text-gold">
                        {cedis(Number(o.total_cedis))}
                      </p>
                      <span
                        className={`text-[11px] rounded-full px-2 py-0.5 ring-1 ${
                          o.status === "fulfilled"
                            ? "bg-emerald/15 text-emerald ring-emerald/25"
                            : o.status === "cancelled"
                              ? "bg-cream/10 text-cream/50 ring-cream/20"
                              : "bg-gold/15 text-gold ring-gold/30"
                        }`}
                      >
                        {ORDER_STATUS_LABEL[o.status]}
                      </span>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-3 border-t border-cream/10 pt-3 space-y-1.5">
                    <p className="text-[12px] text-cream/70">
                      Phone:{" "}
                      <a href={`tel:${o.customer_phone}`} className="text-gold">
                        {o.customer_phone}
                      </a>
                    </p>
                    <p className="text-[12px] text-cream/70">Deliver to: {o.location}</p>
                    {o.note && <p className="text-[12px] text-cream/70">Note: {o.note}</p>}
                    <p className="text-[12px] text-cream/70">
                      Payment: {o.payment_method === "now" ? "Paid by mobile money" : "Pay on delivery"}
                    </p>
                    {o.payment_screenshot && (
                      <a href={o.payment_screenshot} target="_blank" rel="noreferrer">
                        <img src={o.payment_screenshot} alt="Payment screenshot" className="mt-1 max-h-64 rounded-lg ring-1 ring-cream/15" />
                      </a>
                    )}
                    <ul className="pt-1 space-y-1">
                      {(o.items ?? []).map((it, i) => (
                        <li key={i} className="flex justify-between text-[12px] text-cream/70">
                          <span>
                            {it.name} × {it.qty}
                          </span>
                          <span className="text-gold">{cedis(it.price * it.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setOrderStatus(o.id, o.status === "fulfilled" ? "new" : "fulfilled")
                        }
                        className="flex-1 h-10 rounded-lg bg-gold/15 text-gold ring-1 ring-gold/30 text-sm font-medium"
                      >
                        {o.status === "fulfilled" ? "Mark as not done" : "Mark fulfilled"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOrderStatus(o.id, o.status === "cancelled" ? "new" : "cancelled")
                        }
                        className="h-10 px-4 rounded-lg bg-cream/10 text-cream/60 ring-1 ring-cream/20 text-sm"
                      >
                        {o.status === "cancelled" ? "Reopen" : "Cancel"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* REVIEWS */}
      <h2 className="font-display text-2xl text-sand mb-4">
        Customer reviews · {reviews.length}
      </h2>
      {reviews.length === 0 ? (
        <p className="text-sm text-cream/50 mb-10">No reviews yet.</p>
      ) : (
        <div className="space-y-4 mb-10">
          {reviews.map((r) => (
            <div key={r.id} className="glass rounded-2xl ring-1 ring-black/5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {r.photo_url ? (
                    <img
                      src={r.photo_url}
                      alt={r.first_name}
                      className="size-10 rounded-full object-cover ring-1 ring-cream/15"
                    />
                  ) : (
                    <span className="size-10 rounded-full bg-gold/20 text-gold grid place-items-center font-display text-lg ring-1 ring-gold/25">
                      {r.first_name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <p className="text-sm font-medium text-sand">{r.first_name}</p>
                    <p className="text-[11px] text-cream/50">
                      {formatReviewDate(r.reviewed_on)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] rounded-full px-2.5 py-1 ring-1 ${
                    r.approved
                      ? "bg-emerald/15 text-emerald ring-emerald/25"
                      : "bg-cream/10 text-cream/60 ring-cream/20"
                  }`}
                >
                  {r.approved ? "Live on site" : "Waiting"}
                </span>
              </div>
              <Stars rating={r.rating} className="text-gold text-base mt-3" />
              {r.body && <p className="mt-2 text-sm text-cream/70 italic">“{r.body}”</p>}
              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setApproved(r.id, !r.approved)}
                  className={`h-10 px-4 rounded-lg text-sm font-medium ring-1 transition-colors ${
                    r.approved
                      ? "bg-cream/10 text-cream/60 ring-cream/20"
                      : "bg-gold/15 text-gold ring-gold/30"
                  }`}
                >
                  {r.approved ? "Hide from site" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={() => removeReview(r.id)}
                  className="text-[12px] text-cream/40 hover:text-red-400"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PRODUCT LIST */}
      <h2 className="font-display text-2xl text-sand mb-4">Your frames · {products.length}</h2>
      <div className="space-y-4">
        {products.map((p) => (
          <div key={p.id} className="glass rounded-2xl ring-1 ring-black/5 p-4">
            <div className="flex gap-4">
              {p.image_url ? (
                <img
                  src={p.image_url}
                  alt={p.name}
                  className={`w-16 aspect-[3/4] object-cover rounded-lg ring-1 ring-cream/15 ${p.in_stock ? "" : "opacity-40"}`}
                />
              ) : (
                <div className="w-16 aspect-[3/4] rounded-lg bg-cream/5 ring-1 ring-cream/10" />
              )}
              <div className="flex-1 space-y-2">
                <input
                  value={p.name}
                  onChange={(e) => update(p.id, { name: e.target.value })}
                  className="w-full h-10 rounded-lg bg-cream/8 ring-1 ring-cream/15 px-3 text-sm text-sand focus:outline-none focus:ring-gold/60"
                />
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-cream/50">GH₵</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={Number(p.price_cedis)}
                    onChange={(e) => update(p.id, { price_cedis: Number(e.target.value) || 0 })}
                    className="w-28 h-10 rounded-lg bg-cream/8 ring-1 ring-cream/15 px-3 text-sm text-sand focus:outline-none focus:ring-gold/60"
                  />
                  <span className="text-[12px] text-gold">{cedis(Number(p.price_cedis))}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-cream/50">In stock</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="—"
                    value={p.stock_qty ?? ""}
                    onChange={(e) =>
                      update(p.id, {
                        stock_qty: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-20 h-10 rounded-lg bg-cream/8 ring-1 ring-cream/15 px-3 text-sm text-sand focus:outline-none focus:ring-gold/60"
                  />
                  <span className="text-[12px] text-cream/50">
                    {p.stock_qty === null || p.stock_qty === undefined
                      ? "not counted"
                      : p.stock_qty === 0
                        ? "sold out"
                        : `pair${p.stock_qty === 1 ? "" : "s"}`}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => update(p.id, { in_stock: !p.in_stock })}
                className={`h-10 px-4 rounded-lg text-sm font-medium ring-1 transition-colors ${
                  p.in_stock
                    ? "bg-gold/15 text-gold ring-gold/30"
                    : "bg-cream/10 text-cream/60 ring-cream/20"
                }`}
              >
                {p.in_stock ? "In stock — tap to mark out" : "Out of stock — tap to restock"}
              </button>
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="text-[12px] text-cream/40 hover:text-red-400"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
