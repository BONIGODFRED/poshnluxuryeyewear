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
 * costs nothing per visitor. Browsers refuse sound before the visitor touches
 * the page, so when autoplay is blocked we start on their first tap instead.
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

    const finish = () => {
      rememberHeard();
      setPlaying(false);
      setShow(false);
    };

    const start = () => {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
    };

    const onFirstTap = () => {
      document.removeEventListener("pointerdown", onFirstTap);
      document.removeEventListener("keydown", onFirstTap);
      start();
    };

    audio.addEventListener("ended", finish);
    audio.addEventListener("error", finish);

    // Try straight away; if the browser is waiting for a touch, wait with it.
    audio.play().then(() => setPlaying(true)).catch(() => {
      document.addEventListener("pointerdown", onFirstTap);
      document.addEventListener("keydown", onFirstTap);
    });

    return () => {
      audio.removeEventListener("ended", finish);
      audio.removeEventListener("error", finish);
      document.removeEventListener("pointerdown", onFirstTap);
      document.removeEventListener("keydown", onFirstTap);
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
      <audio ref={audioRef} src={greetingAudio} preload="none" className="hidden" />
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
