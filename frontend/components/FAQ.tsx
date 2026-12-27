"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useSite } from "./SiteProvider";

const FALLBACK_FAQS = [
  {
    q: "How does ViralClip AI find the best moments?",
    a: "It analyzes video metadata and, when DeepSeek & Whisper API keys are configured, full transcripts for hooks, emotional peaks, and storytelling arcs.",
  },
  {
    q: "Can I edit YouTube videos directly?",
    a: "Paste any YouTube URL to preview it and fetch official metadata via oEmbed. To render downloadable edits legally, upload a video file you own or have permission to edit.",
  },
  {
    q: "Are virality scores guaranteed?",
    a: "No. Virality scores (0–100) are AI-assisted estimates, not guaranteed view or performance predictions.",
  },
];

export default function FAQ() {
  const { settings } = useSite();
  const items = settings?.faqs && settings.faqs.length > 0 ? settings.faqs : FALLBACK_FAQS;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="max-w-4xl mx-auto px-5 py-20">
      <h2 className="text-3xl sm:text-4xl font-bold text-center mb-10">Frequently Asked Questions</h2>
      <div className="space-y-3">
        {items.map((item, i) => {
          const open = openIdx === i;
          return (
            <div key={item.q} className="glass overflow-hidden">
              <button
                onClick={() => setOpenIdx(open ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left font-medium text-sm sm:text-base"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-brand-400 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <div className="px-6 pb-5 text-sm text-white/65 leading-relaxed border-t border-white/5 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
