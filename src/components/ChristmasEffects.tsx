import { useEffect, useState } from "react";
import sleigh from "@/assets/santa-sleigh.png";

type Flake = { left: number; size: number; dur: number; delay: number; drift: number };

/** Snow falling over the whole site, plus Santa's sleigh crossing the screen dropping gifts. */
export function ChristmasEffects() {
  const [flakes, setFlakes] = useState<Flake[]>([]);
  useEffect(() => {
    setFlakes(
      Array.from({ length: 45 }, () => ({
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        dur: 7 + Math.random() * 8,
        delay: -Math.random() * 15,
        drift: (Math.random() - 0.5) * 60,
      })),
    );
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
      <div className="sleigh-run">
        <img src={sleigh} alt="" width={1536} height={640} className="w-[260px] h-auto" />
        {[0, 1, 2, 3].map((g) => (
          <span key={g} className="gift-drop" style={{ animationDelay: `${g * 0.9}s` }}>
            🎁
          </span>
        ))}
      </div>
    </div>
  );
}

/** Days / hours / minutes / seconds until Christmas Day (25 December, Accra time = UTC). */
export function ChristmasCountdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <div className="h-[92px]" />;

  const d = new Date(now);
  const y = d.getUTCFullYear();
  const isChristmas = d.getUTCMonth() === 11 && (d.getUTCDate() === 25 || d.getUTCDate() === 26);
  let target = Date.UTC(y, 11, 25);
  if (now >= Date.UTC(y, 11, 27)) target = Date.UTC(y + 1, 11, 25);
  const diff = Math.max(0, target - now);
  const parts = [
    ["Days", Math.floor(diff / 86_400_000)],
    ["Hours", Math.floor(diff / 3_600_000) % 24],
    ["Mins", Math.floor(diff / 60_000) % 60],
    ["Secs", Math.floor(diff / 1000) % 60],
  ] as const;

  return (
    <div className="mx-5 mt-6 rounded-2xl bg-emerald text-ink p-4 text-center ring-1 ring-xmas-gold/50">
      {isChristmas ? (
        <p className="font-display text-2xl">🎄 It's Christmas! Merry Christmas! 🎅</p>
      ) : (
        <>
          <p className="text-[11px] uppercase tracking-[0.3em] text-xmas-gold">🎄 Countdown to Christmas</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {parts.map(([label, n]) => (
              <div key={label} className="rounded-xl bg-ink/15 py-2">
                <p className="font-display text-3xl leading-none tabular-nums">{String(n).padStart(2, "0")}</p>
                <p className="text-[10px] uppercase tracking-wider mt-1 opacity-80">{label}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
