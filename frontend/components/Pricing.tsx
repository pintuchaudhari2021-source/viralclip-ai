"use client";
import Link from "next/link";
import { Check, Tag } from "lucide-react";
import { useSite } from "./SiteProvider";

const FALLBACK_PLANS = [
  {
    id: "plan_free",
    name: "Free",
    price_monthly: 0,
    credits: 60,
    description: "Try AI clipping with essential captions and previews.",
    features: ["60 AI credits / month", "Up to 5 clips per video", "Basic subtitle styles", "720p watermarked exports"],
  },
  {
    id: "plan_starter",
    name: "Starter",
    price_monthly: 19,
    credits: 300,
    description: "For growing creators publishing weekly Shorts & Reels.",
    features: ["300 AI credits / month", "Karaoke & animated captions", "1080p watermark-free exports", "AI Social Media Assistant"],
  },
  {
    id: "plan_pro",
    name: "Pro",
    price_monthly: 39,
    credits: 1000,
    popular: true,
    description: "Full AI editing suite for serious creators and agencies.",
    features: ["1,000 AI credits / month", "All premium caption templates", "4K watermark-free exports", "Priority AI processing"],
  },
  {
    id: "plan_unlimited",
    name: "Unlimited",
    price_monthly: 79,
    credits: 9999,
    description: "High-volume studios and teams with priority queues.",
    features: ["Generous fair-use AI credits", "Custom AI style instructions", "4K highest-quality exports", "Dedicated support"],
  },
];

export default function Pricing() {
  const { plans, offers } = useSite();
  const displayPlans = plans.length > 0 ? plans : FALLBACK_PLANS;
  const promo = offers.find((o) => o.active && (o.type === "percentage" || o.type === "credits"));

  return (
    <section id="pricing" className="max-w-7xl mx-auto px-5 py-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="text-3xl sm:text-4xl font-bold">Simple, creator-friendly pricing</h2>
        <p className="text-white/60 mt-2 text-sm">
          Start free and upgrade anytime. Plans are managed live from the platform backend.
        </p>
        {promo && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-xs text-emerald-300">
            <Tag className="w-3.5 h-3.5" />
            <span>
              <strong>{promo.badge}:</strong> {promo.title}{" "}
              {promo.code && <span className="font-mono bg-black/40 px-1.5 py-0.5 rounded ml-1">{promo.code}</span>}
            </span>
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {displayPlans.map((p) => (
          <div
            key={p.id}
            className={`glass p-6 flex flex-col relative ${
              p.popular ? "border-brand-500/60 shadow-glow" : ""
            }`}
          >
            {p.popular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-brand text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                Most Popular
              </span>
            )}
            <h3 className="text-lg font-bold">{p.name}</h3>
            <p className="text-xs text-white/55 mt-1 min-h-[32px]">{p.description}</p>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold">${p.price_monthly}</span>
              <span className="text-xs text-white/50">/mo</span>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-white/75 flex-1">
              {(p.features || []).map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-brand-400 mt-0.5 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/register"
              className={`mt-6 text-center text-sm ${p.popular ? "btn-gradient" : "btn-ghost"}`}
            >
              Get {p.name}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
