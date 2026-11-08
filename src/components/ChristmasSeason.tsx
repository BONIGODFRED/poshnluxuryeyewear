import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isChristmasSeason } from "@/lib/christmas";

const ChristmasSeasonContext = createContext(false);

export function ChristmasSeasonProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => {
      const season = isChristmasSeason();
      setActive(season);
      document.documentElement.classList.toggle("christmas-season", season);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <ChristmasSeasonContext.Provider value={active}>{children}</ChristmasSeasonContext.Provider>;
}

export function useChristmasSeason() {
  return useContext(ChristmasSeasonContext);
}