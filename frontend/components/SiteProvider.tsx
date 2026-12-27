"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { api, Offer, Plan, SiteSettings } from "@/lib/api";

type SiteContextType = {
  settings: SiteSettings | null;
  plans: Plan[];
  offers: Offer[];
  theme: "dark" | "light";
  toggleTheme: () => void;
  refreshConfig: () => Promise<void>;
};

const SiteContext = createContext<SiteContextType>({
  settings: null,
  plans: [],
  offers: [],
  theme: "dark",
  toggleTheme: () => {},
  refreshConfig: async () => {},
});

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  async function refreshConfig() {
    try {
      const data = await api.publicConfig();
      setSettings(data.settings);
      setPlans(data.plans);
      setOffers(data.offers);
    } catch {
      // Backend might still be starting up
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem("vc_theme") as "dark" | "light" | null;
    if (saved) {
      setTheme(saved);
      document.documentElement.classList.toggle("dark", saved === "dark");
      document.documentElement.classList.toggle("light", saved === "light");
    }
    refreshConfig();
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("vc_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.classList.toggle("light", next === "light");
  }

  return (
    <SiteContext.Provider value={{ settings, plans, offers, theme, toggleTheme, refreshConfig }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
