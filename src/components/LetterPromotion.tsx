import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getLetterPromotionReveal } from "@/lib/letter-promotion";
import { WHATSAPP } from "@/lib/shop";

/** In-shop only: no push subscription, saved collection or scheduled job. */
export function LetterPromotion() {
  const [reveal, setReveal] = useState<ReturnType<typeof getLetterPromotionReveal>>(null);
  const [dismissedDay, setDismissedDay] = useState<number | null>(null);

  useEffect(() => {
    const update = () => {
      const next = getLetterPromotionReveal(Date.now());
      setReveal((previous) => previous?.day === next?.day ? previous : next);
    };
    update();
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
    };
  }, []);

  if (!reveal) return null;

  return (
    <>
      <div className="bg-ink2 border-b border-gold/30 px-4 py-3 text-center">
        <button
          type="button"
          onClick={() => setDismissedDay(null)}
          className="inline-flex min-h-11 items-center gap-2 text-sand font-medium cursor-pointer"
        >
          <Gift className="h-5 w-5 text-gold" aria-hidden="true" />
          Show tonight’s letters
        </button>
      </div>
      <Dialog
        open={dismissedDay !== reveal.day}
        onOpenChange={(open) => setDismissedDay(open ? null : reveal.day)}
      >
        <DialogContent className="w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border-gold/40 bg-ink text-sand p-6 text-center motion-reduce:animate-none">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/15 text-gold">
            <Gift className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">Christmas letter challenge · Day {reveal.day} of 6</p>
          <DialogTitle className="font-display text-3xl">Tonight’s bonus letters</DialogTitle>
          <DialogDescription className="text-sand/75">
            Collect three letters each night, December 20–25, from 12:00–12:05 a.m. Ghana time.
          </DialogDescription>
          <div aria-label={`Tonight’s letters: ${reveal.letters.split("").join(", ")}`} className="flex justify-center gap-3 py-2">
            {reveal.letters.split("").map((letter, index) => (
              <span key={index} aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-xl border border-gold/40 bg-ink2 font-display text-5xl text-gold">{letter}</span>
            ))}
          </div>
          <p className="text-sm text-sand/80">Write these letters down before they disappear at 12:05 a.m. Put all six nights together and send your completed phrase to us.</p>
          <p className="rounded-xl bg-gold/10 p-3 text-sm font-medium">Grand prize: a brand-new optical frame.</p>
          <a
            href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hello! I’m entering the Christmas letter challenge. My completed phrase is: ")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center rounded-xl bg-gold px-4 py-3 text-ink font-semibold"
          >Send my completed phrase</a>
          <button type="button" onClick={() => setDismissedDay(reveal.day)} className="min-h-11 text-sm text-sand/70 cursor-pointer">Continue shopping</button>
        </DialogContent>
      </Dialog>
    </>
  );
}