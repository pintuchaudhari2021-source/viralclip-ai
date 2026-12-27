"use client";
import { useEffect, useState } from "react";
import { Copy, Check, Share2, Sparkles, Flame } from "lucide-react";
import { api, Clip } from "@/lib/api";

export default function SocialAssistantPage() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    api
      .listJobs()
      .then((res) => setClips(res.jobs.flatMap((j) => j.clips || [])))
      .catch(() => {});
  }, []);

  function copy(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Share2 className="w-6 h-6 text-brand-400" /> AI Social Media Assistant
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Copy AI-generated titles, SEO descriptions, hashtags, hooks, CTAs, and optimization tips for every clip.
        </p>
      </div>

      {clips.length === 0 ? (
        <div className="glass p-10 text-center text-sm text-white/60">
          Generate clips first in <strong>Create Project</strong> to unlock auto-written social media packs.
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {clips.map((clip) => {
            const pack = clip.social_pack;
            if (!pack) return null;
            return (
              <div key={clip.id} className="glass p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-sm">{clip.title}</h2>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 mt-1">
                      <Flame className="w-3 h-3" /> {pack.engagement_potential} engagement ({clip.virality_score}/100 est.)
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-white/55 mb-1">
                    <span>Catchy Titles</span>
                    <button
                      onClick={() => copy(`${clip.id}_t`, pack.titles.join("\n"))}
                      className="text-brand-300 flex items-center gap-1 hover:underline"
                    >
                      {copiedKey === `${clip.id}_t` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
                    </button>
                  </div>
                  <ul className="space-y-1 text-xs text-white/85">
                    {pack.titles.map((t) => (
                      <li key={t} className="bg-white/[0.03] px-3 py-1.5 rounded-lg border border-white/5">{t}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-white/55 mb-1">
                    <span>SEO Description & Hashtags</span>
                    <button
                      onClick={() => copy(`${clip.id}_d`, pack.description)}
                      className="text-brand-300 flex items-center gap-1 hover:underline"
                    >
                      {copiedKey === `${clip.id}_d` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
                    </button>
                  </div>
                  <p className="text-xs text-white/75 bg-white/[0.03] p-3 rounded-lg border border-white/5 whitespace-pre-line">
                    {pack.description}
                  </p>
                </div>

                <div className="text-xs bg-brand-500/10 border border-brand-400/20 p-3 rounded-xl space-y-1">
                  <p><strong className="text-brand-200">Opening Hook:</strong> {pack.opening_hook}</p>
                  <p><strong className="text-brand-200">Thumbnail Idea:</strong> {pack.thumbnail_suggestion}</p>
                  <p><strong className="text-brand-200">CTA:</strong> {pack.cta}</p>
                </div>

                <div className="text-[11px] text-white/55">
                  <p className="font-semibold text-white/75 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-brand-400" /> Improvement Tips
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {pack.improvement_tips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
