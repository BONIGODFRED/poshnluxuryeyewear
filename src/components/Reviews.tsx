import { useEffect, useState } from "react";
import reviewAma from "@/assets/review-ama.jpg";
import { Stars, StarPicker } from "@/components/Stars";
import { supabase } from "@/integrations/supabase/client";
import {
  averageRating,
  formatReviewDate,
  REVIEW_COLUMNS,
  reviewPhotoToDataUrl,
  type Review,
} from "@/lib/reviews";

/** Photos for reviews that predate photo uploads. */
const legacyPhotos: Record<string, string> = { Ama: reviewAma };

type Draft = {
  first_name: string;
  rating: number;
  body: string;
  photo: string | null;
};

const emptyDraft: Draft = { first_name: "", rating: 5, body: "", photo: null };

export function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let active = true;
    supabase
      .from("reviews")
      .select(REVIEW_COLUMNS)
      .eq("approved", true)
      .order("sort_order", { ascending: true })
      .order("reviewed_on", { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        setReviews((data ?? []) as Review[]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.first_name.trim();
    const body = draft.body.trim();
    if (!name) return setError("Please add your first name.");
    if (!body) return setError("Please write a short review.");
    setBusy(true);
    setError(null);
    const { error: insertError } = await supabase.from("reviews").insert({
      first_name: name,
      rating: draft.rating,
      body,
      photo_url: draft.photo,
      approved: false,
    });
    setBusy(false);
    if (insertError) return setError("Sorry, that didn't send. Please try again.");
    setDraft(emptyDraft);
    setSent(true);
    setOpen(false);
  };

  const avg = averageRating(reviews);

  return (
    <section id="reviews" className="px-6 pb-12">
      <div className="mb-5 flex items-end justify-between">
        <h3 className="font-display text-3xl text-sand">Reviews</h3>
        {avg !== null && (
          <span className="text-[11px] uppercase tracking-[0.25em] text-cream/40">
            {avg.toFixed(1)} ★ · {reviews.length}
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-cream/50">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-cream/50">
          No reviews yet — be the first to tell us about your frames.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => {
            const photo = r.photo_url || legacyPhotos[r.first_name];
            return (
              <div
                key={r.id}
                data-reveal
                className="rise-on-scroll glass rounded-2xl ring-1 ring-black/5 p-6"
              >
                <Stars rating={r.rating} />
                {r.body && (
                  <p className="mt-3 font-display text-2xl leading-snug text-sand italic">
                    “{r.body}”
                  </p>
                )}
                <div className="mt-5 flex items-center gap-3">
                  {photo ? (
                    <img
                      src={photo}
                      alt={`${r.first_name}, reviewer`}
                      width={40}
                      height={40}
                      loading="lazy"
                      className="size-10 rounded-full object-cover ring-1 ring-black/5"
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
              </div>
            );
          })}
        </div>
      )}

      {/* WRITE A REVIEW */}
      {sent ? (
        <p className="mt-5 rounded-xl bg-emerald/15 ring-1 ring-emerald/25 px-4 py-3 text-[13px] text-emerald">
          Thank you — your review was sent to Poshnluxury and will appear here once approved.
        </p>
      ) : !open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-5 w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 text-sm text-sand hover:bg-cream/15 transition-colors"
        >
          Write a review
        </button>
      ) : (
        <form onSubmit={submit} className="mt-5 glass rounded-2xl ring-1 ring-black/5 p-5 space-y-3">
          <h4 className="font-display text-2xl text-sand">Write a review</h4>
          <StarPicker value={draft.rating} onChange={(n) => setDraft({ ...draft, rating: n })} />
          <input
            value={draft.first_name}
            onChange={(e) => setDraft({ ...draft, first_name: e.target.value })}
            placeholder="Your first name"
            maxLength={40}
            className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
          />
          <textarea
            value={draft.body}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            placeholder="How were your frames?"
            rows={4}
            maxLength={600}
            className="w-full rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 py-3 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
          />
          <label className="flex items-center justify-center h-12 rounded-xl bg-cream/8 ring-1 ring-dashed ring-cream/25 text-sm text-cream/60 cursor-pointer hover:bg-cream/15">
            {draft.photo ? "Photo chosen ✓" : "Add a photo (optional)"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) setDraft({ ...draft, photo: await reviewPhotoToDataUrl(file) });
              }}
            />
          </label>
          {draft.photo && (
            <img
              src={draft.photo}
              alt="Your review photo preview"
              className="size-16 rounded-full object-cover ring-1 ring-cream/15"
            />
          )}
          {error && <p className="text-[12px] text-gold">{error}</p>}
          <div className="flex gap-2.5">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 h-12 rounded-xl bg-gold text-ink font-medium text-sm disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send review"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-12 px-5 rounded-xl bg-cream/8 ring-1 ring-cream/15 text-sm text-sand"
            >
              Cancel
            </button>
          </div>
          <p className="text-[11px] text-cream/40">
            Reviews are checked by Poshnluxury before they appear on the site.
          </p>
        </form>
      )}
    </section>
  );
}
