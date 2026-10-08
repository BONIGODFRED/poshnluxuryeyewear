import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { cedis, useCart } from "@/lib/cart";

type Frame = { id: string; name: string; price_cedis: number; in_stock: boolean; stock_qty: number | null };

const FRAMES_RE = /\n?\[\[frames:([0-9a-fA-F,-]+)\]\]/;

/** Splits a saved assistant message into its text and any shown frame ids. */
export function splitFrames(text: string): { text: string; ids: string[] } {
  const m = text.match(FRAMES_RE);
  if (!m) return { text, ids: [] };
  return { text: text.replace(FRAMES_RE, "").trim(), ids: (m[1] ?? "").split(",").filter(Boolean) };
}

function FrameCard({ frame }: { frame: Frame }) {
  const [src, setSrc] = useState<string | null>(null);
  const { add } = useCart();

  useEffect(() => {
    let active = true;
    void supabase
      .from("products")
      .select("image_url")
      .eq("id", frame.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setSrc(data?.image_url ?? null);
      });
    return () => {
      active = false;
    };
  }, [frame.id]);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="aspect-square bg-muted">
        {src && <img src={src} alt={frame.name} loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <div className="space-y-1 p-2">
        <p className="line-clamp-2 text-xs font-medium text-foreground">{frame.name}</p>
        <p className="text-xs text-primary">{cedis(frame.price_cedis)}</p>
        {frame.in_stock ? (
          <button
            type="button"
            onClick={() => {
              add(frame);
              toast.success(`${frame.name} added to your bag`);
            }}
            className="h-8 w-full rounded-lg bg-primary text-xs font-medium text-primary-foreground"
          >
            Add to bag
          </button>
        ) : (
          <p className="text-[11px] text-muted-foreground">Out of stock</p>
        )}
      </div>
    </div>
  );
}

/** Shows frames Vanessa picked. Pass `frames` from a live reply, or `ids` from a saved one. */
export function FrameCards({ frames, ids }: { frames?: Frame[]; ids?: string[] }) {
  const [loaded, setLoaded] = useState<Frame[] | null>(frames ?? null);
  const key = ids?.join(",") ?? "";

  useEffect(() => {
    if (frames || !ids?.length) return;
    void supabase
      .from("products")
      .select("id,name,price_cedis,in_stock,stock_qty")
      .in("id", ids)
      .then(({ data }) => {
        const rows = (data ?? []) as Frame[];
        setLoaded(ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is Frame => !!r));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, frames]);

  const list = frames ?? loaded;
  if (!list?.length) return null;
  return (
    <div className="mt-2 grid w-full grid-cols-2 gap-2">
      {list.map((f) => (
        <FrameCard key={f.id} frame={f} />
      ))}
    </div>
  );
}
