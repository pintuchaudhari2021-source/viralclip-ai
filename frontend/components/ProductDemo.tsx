"use client";
import { useState, useEffect } from "react";
import { Flame, Subtitles, Sparkles, Maximize2 } from "lucide-react";

const SAMPLE_CAPTIONS = [
  "WAIT — most creators",
  "miss THIS 3-second hook 🔥",
  "that doubles watch time",
  "Save this for later ✨",
];

const RATIOS = ["9:16", "1:1", "4:5", "16:9"] as const;

export default function ProductDemo() {
  const [captionIdx, setCaptionIdx] = useState(0);
  const [ratio, setRatio] = useState<(typeof RATIOS)[number]>("9:16");
  const [style, setStyle] = useState<"Karaoke Yellow" | "Neon Purple" | "Bold White">("Karaoke Yellow");

  useEffect(() => {
    const t = setInterval(() => setCaptionIdx((i) => (i + 1) % SAMPLE_CAPTIONS.length), 1900);
    return () => clearInterval(t);
  }, []);

  const aspectClass =
    ratio === "9:16"
      ? "aspect-[9/16] max-w-[240px]"
      : ratio === "1:1"
      ? "aspect-square max-w-[300px]"
      : ratio === "4:5"
      ? "aspect-[4/5] max-w-[260px]"
      : "aspect-video max-w-[440px]";

  const captionColor =
    style === "Karaoke Yellow"
      ? "text-yellow-300"
      : style === "Neon Purple"
      ? "text-brand-300 drop-shadow-[0_0_12px_rgba(167,139,250,0.9)]"
      : "text-white";

  return (
    <section id="demo" className="max-w-6xl mx-auto px-5 py-16">
      <div className="glass p-6 sm:p-10 grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-400">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Product Demo
          </span>
          <h2 className="text-3xl font-bold mt-2">See how your shorts look before exporting</h2>
          <p className="text-white/65 mt-3 text-sm leading-relaxed">
            Switch aspect ratios and animated caption styles live. Inside the full dashboard editor,
            you can edit timelines, adjust audio, translate captions into Hindi, generate thumbnails,
            and give natural language commands to the AI assistant.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <div className="text-xs text-white/50 mb-2 flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5" /> Aspect Ratio
              </div>
              <div className="flex flex-wrap gap-2">
                {RATIOS.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRatio(r)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                      ratio === r
                        ? "bg-gradient-brand border-transparent text-white shadow-glow"
                        : "border-white/15 text-white/70 hover:bg-white/5"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-white/50 mb-2 flex items-center gap-1.5">
                <Subtitles className="w-3.5 h-3.5" /> Animated Caption Style
              </div>
              <div className="flex flex-wrap gap-2">
                {(["Karaoke Yellow", "Neon Purple", "Bold White"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                      style === s
                        ? "bg-brand-500/25 border-brand-400 text-brand-200"
                        : "border-white/15 text-white/70 hover:bg-white/5"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <div
            className={`relative w-full ${aspectClass} rounded-2xl overflow-hidden border border-brand-400/30 bg-gradient-to-br from-[#1b1038] via-[#0e0a1f] to-[#0a1a3a] shadow-glow transition-all duration-300 flex flex-col justify-between p-4`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="px-2 py-0.5 rounded-full bg-black/50 border border-white/15 text-white/80">
                {ratio} · Auto-Reframe
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center gap-1 font-semibold">
                <Flame className="w-3 h-3" /> 91/100 est.
              </span>
            </div>

            <div className="my-auto text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-brand-500/20 border border-brand-400/40 flex items-center justify-center mb-3 animate-pulse">
                <Sparkles className="w-7 h-7 text-brand-300" />
              </div>
              <p className={`text-lg sm:text-xl font-extrabold uppercase tracking-wide leading-tight px-2 ${captionColor}`}>
                {SAMPLE_CAPTIONS[captionIdx]}
              </p>
            </div>

            <div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-brand transition-all duration-500"
                  style={{ width: `${((captionIdx + 1) / SAMPLE_CAPTIONS.length) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-white/50 mt-1.5">
                <span>{style}</span>
                <span>00:{String((captionIdx + 1) * 7).padStart(2, "0")} / 00:30</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
