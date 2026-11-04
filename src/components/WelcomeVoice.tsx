import { useEffect, useRef, useState } from "react";

import greetingAudio from "@/assets/welcome-greeting.mp3";

/** Once a device has heard the greeting we never interrupt that visitor again. */
const HEARD_KEY = "poshn_welcome_heard";

function rememberHeard() {
  try {
    localStorage.setItem(HEARD_KEY, "1");
  } catch {
    // Private mode or full storage: the greeting simply replays next visit.
  }
}

/**
 * Speaks a short spoken welcome to customers arriving at the shop.
 *
 * The greeting is a recording shipped with the site, so it plays instantly and
 * costs nothing per visitor. We wait until the recording is actually ready, then
 * start it on its own — the visitor never has to press anything. Only when a
 * browser refuses sound before the first touch do we fall back to starting on
 * whatever the visitor does next (tap, swipe or scroll).
 */
export function WelcomeVoice() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [show, setShow] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let alreadyHeard = false;
    try {
      alreadyHeard = localStorage.getItem(HEARD_KEY) === "1";
    } catch {
      alreadyHeard = false;
    }
    if (alreadyHeard) return;

    setShow(true);

    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      rememberHeard();
      setPlaying(false);
      setShow(false);
    };

    const start = () => {
      audio
        .play()
        .then(() => {
          if (!cancelled) setPlaying(true);
        })
        .catch(() => {});
    };

    // Anything the visitor does next unlocks sound on their phone or laptop.
    const GESTURES = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;
    const unlock = () => {
      for (const event of GESTURES) document.removeEventListener(event, unlock);
      start();
    };

    const waitForGesture = () => {
      for (const event of GESTURES) {
        document.addEventListener(event, unlock, { passive: true });
      }
    };

    audio.addEventListener("ended", finish);
    audio.addEventListener("error", finish);

    // Start the moment the recording is ready to play, not before.
    const ready = () => {
      audio.removeEventListener("canplay", ready);
      audio.removeEventListener("loadeddata", ready);
      audio.play().then(() => {
        if (!cancelled) setPlaying(true);
      }).catch(() => {
        // This browser wants a touch first — start on the very next one.
        waitForGesture();
      });
    };

    if (audio.readyState >= 3) {
      ready();
    } else {
      audio.addEventListener("canplay", ready);
      audio.addEventListener("loadeddata", ready);
      // Some browsers never fire those for a short clip; try after a beat.
      window.setTimeout(() => {
        if (audio.readyState < 3) ready();
      }, 1200);
    }

    return () => {
      cancelled = true;
      audio.removeEventListener("ended", finish);
      audio.removeEventListener("error", finish);
      audio.removeEventListener("canplay", ready);
      audio.removeEventListener("loadeddata", ready);
      for (const event of GESTURES) document.removeEventListener(event, unlock);
      audio.pause();
    };
  }, []);

  const stop = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlaying(false);
  };

  const dismiss = () => {
    stop();
    rememberHeard();
    setShow(false);
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      stop();
      return;
    }
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => {});
  };

  return (
    <>
      <audio ref={audioRef} src={greetingAudio} preload="auto" className="hidden" />
      {show && (
        <div className="relative z-30 flex items-center gap-3 bg-primary/10 px-4 py-2.5 ring-1 ring-primary/20">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Stop the welcome greeting" : "Play the welcome greeting"}
            className={`grid size-9 shrink-0 place-items-center rounded-full bg-primary text-[13px] text-primary-foreground ${
              playing ? "animate-pulse" : ""
            }`}
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[16px] leading-tight text-foreground">
              Welcome to Poshnluxury Eyewear
            </p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {playing ? "Playing our greeting…" : "Hear our welcome — tap play"}
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close the welcome message"
            className="grid size-7 shrink-0 place-items-center rounded-full text-[13px] text-muted-foreground ring-1 ring-primary/20"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
