"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Link2, Upload, Wand2, PlayCircle, Sparkles, ShieldCheck } from "lucide-react";
import { useSite } from "./SiteProvider";
import { getToken } from "@/lib/api";

function extractYtId(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const i = parts.findIndex((p) => ["shorts", "embed", "live"].includes(p));
      if (i !== -1 && parts[i + 1]) return parts[i + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export default function Hero() {
  const router = useRouter();
  const { settings } = useSite();
  const [url, setUrl] = useState("");
  const ytId = extractYtId(url);

  const headline = settings?.headline || "Turn Long Videos Into Viral Shorts With AI";
  const subheading =
    settings?.subheading ||
    "Transform your videos into engaging, professionally edited short clips with the power of artificial intelligence.";

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const target = url.trim()
      ? `/dashboard/create?youtube=${encodeURIComponent(url.trim())}`
      : "/dashboard/create";
    if (getToken()) {
      router.push(target);
    } else {
      router.push(url.trim() ? `/register?youtube=${encodeURIComponent(url.trim())}` : "/register?next=create");
    }
  }

  return (
    <section className="relative overflow-hidden pt-20 pb-20 px-5">
      {/* Animated gradient blobs */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[540px] w-[900px] rounded-full bg-brand-600/25 blur-[130px] animate-float-slow" />
      <div className="pointer-events-none absolute top-40 right-[-120px] h-[360px] w-[360px] rounded-full bg-blue-600/20 blur-[120px]" />

      <div className="relative max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-medium text-brand-200 mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI Clipping · Auto Captions (EN & HI) · 9:16 Reframing · Thumbnail Studio
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]"
        >
          {headline.split("Viral Shorts").length > 1 ? (
            <>
              {headline.split("Viral Shorts")[0]}
              <span className="bg-gradient-brand bg-clip-text text-transparent">Viral Shorts</span>
              {headline.split("Viral Shorts")[1]}
            </>
          ) : (
            headline
          )}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="mt-5 text-base sm:text-lg text-white/65 max-w-2xl mx-auto"
        >
          {subheading}
        </motion.p>

        <motion.form
          onSubmit={handleGenerate}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16 }}
          className="mt-10 glass p-2.5 max-w-3xl mx-auto flex flex-col sm:flex-row gap-2.5 shadow-glow"
        >
          <div className="relative flex-1">
            <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-400" />
            <input
              className="w-full bg-white/[0.04] rounded-xl pl-10 pr-4 py-3.5 text-sm placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="Paste a YouTube video URL (youtube.com/watch?v=... or youtu.be/...)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => router.push(getToken() ? "/dashboard/create?tab=upload" : "/register?next=create")}
            className="btn-ghost py-3 px-4 text-sm flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Upload Video
          </button>
          <button type="submit" className="btn-gradient py-3 px-5 text-sm flex items-center justify-center gap-2 whitespace-nowrap">
            <Wand2 className="w-4 h-4" />
            Generate Viral Clips
          </button>
        </motion.form>

        {ytId && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-6 max-w-2xl mx-auto glass p-3"
          >
            <div className="flex items-center justify-between text-xs text-white/60 mb-2 px-1">
              <span className="flex items-center gap-1.5">
                <PlayCircle className="w-3.5 h-3.5 text-brand-400" /> Live YouTube preview detected
              </span>
              <span className="font-mono text-brand-300">{ytId}</span>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10">
              <iframe
                src={`https://www.youtube.com/embed/${ytId}?rel=0`}
                title="YouTube video preview"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </motion.div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/50">
          <span>Supports MP4, MOV, AVI, MKV & WebM</span>
          <span>·</span>
          <span>YouTube Shorts · Reels · TikTok</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Virality scores are AI estimates
          </span>
        </div>
      </div>
    </section>
  );
}
