"use client";
import Link from "next/link";
import { Moon, Sparkles, Sun, Menu, X } from "lucide-react";
import { useState } from "react";
import { useSite } from "./SiteProvider";

export default function Navbar() {
  const { settings, theme, toggleTheme } = useSite();
  const [open, setOpen] = useState(false);

  const logoText = settings?.logo_text || "ViralClip";
  const logoAccent = settings?.logo_accent || "AI";

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07060d]/75 dark:bg-[#07060d]/75 backdrop-blur-xl">
      {settings?.announcement_banner?.enabled && settings.announcement_banner.text && (
        <div className="bg-gradient-brand px-4 py-1.5 text-center text-xs font-medium text-white">
          <span>{settings.announcement_banner.text}</span>
          {settings.announcement_banner.cta_label && (
            <Link
              href={settings.announcement_banner.cta_href || "/register"}
              className="ml-2 underline underline-offset-2 font-semibold hover:opacity-90"
            >
              {settings.announcement_banner.cta_label} →
            </Link>
          )}
        </div>
      )}
      <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <span className="h-8 w-8 rounded-lg bg-gradient-brand flex items-center justify-center shadow-glow">
            <Sparkles className="w-4 h-4 text-white" />
          </span>
          <span>
            {logoText} <span className="text-brand-400">{logoAccent}</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm text-white/70">
          <a href="#demo" className="hover:text-white transition">Demo</a>
          <a href="#features" className="hover:text-white transition">Features</a>
          <a href="#how" className="hover:text-white transition">How It Works</a>
          <a href="#pricing" className="hover:text-white transition">Pricing</a>
          <a href="#faq" className="hover:text-white transition">FAQ</a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center hover:bg-white/5 transition"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-brand-400" />}
          </button>
          <Link href="/login" className="btn-ghost py-2 px-4 text-sm">Log in</Link>
          <Link href="/register" className="btn-gradient py-2 px-4 text-sm">Get Started Free</Link>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center"
          aria-label="Menu"
        >
          {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/10 px-5 py-4 space-y-3 bg-[#07060d]/95">
          <a onClick={() => setOpen(false)} href="#demo" className="block text-sm text-white/80">Demo</a>
          <a onClick={() => setOpen(false)} href="#features" className="block text-sm text-white/80">Features</a>
          <a onClick={() => setOpen(false)} href="#how" className="block text-sm text-white/80">How It Works</a>
          <a onClick={() => setOpen(false)} href="#pricing" className="block text-sm text-white/80">Pricing</a>
          <a onClick={() => setOpen(false)} href="#faq" className="block text-sm text-white/80">FAQ</a>
          <div className="pt-2 flex items-center gap-2">
            <button onClick={toggleTheme} className="btn-ghost py-2 px-3 text-xs">
              {theme === "dark" ? "Light" : "Dark"}
            </button>
            <Link href="/login" className="btn-ghost py-2 px-4 text-sm flex-1 text-center">Log in</Link>
            <Link href="/register" className="btn-gradient py-2 px-4 text-sm flex-1 text-center">Register</Link>
          </div>
        </div>
      )}
    </header>
  );
}
