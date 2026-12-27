"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Upload, Sparkles } from "lucide-react";
import { api } from "@/lib/api";

const TEMPLATES = [
  { name: "Viral Purple", bg1: "#2e1065", bg2: "#1e3a8a", text: "#FACC15", badge: "MUST WATCH" },
  { name: "Fire Red", bg1: "#450a0a", bg2: "#991b1b", text: "#FFFFFF", badge: "SECRET" },
  { name: "Neon Cyber", bg1: "#09090b", bg2: "#4c1d95", text: "#38BDF8", badge: "AI HACK" },
  { name: "Emerald Pro", bg1: "#022c22", bg2: "#0f766e", text: "#FDE047", badge: "TOP TIP" },
];

export default function ThumbnailGeneratorPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [headline, setHeadline] = useState("DO THIS NOW");
  const [subtext, setSubtext] = useState("10X YOUR VIEWS");
  const [badge, setBadge] = useState("MUST WATCH");
  const [bg1, setBg1] = useState("#2e1065");
  const [bg2, setBg2] = useState("#1e3a8a");
  const [textColor, setTextColor] = useState("#FACC15");
  const [bgImage, setBgImage] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    const drawOverlay = () => {
      // Vignette overlay for legibility
      const dark = ctx.createLinearGradient(0, 0, 0, h);
      dark.addColorStop(0, "rgba(0,0,0,0.25)");
      dark.addColorStop(1, "rgba(0,0,0,0.72)");
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, w, h);

      // Badge
      if (badge.trim()) {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(48, 48, Math.max(180, badge.length * 22), 54);
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 28px Inter, Arial, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(badge.toUpperCase(), 68, 84);
      }

      // Main Headline
      ctx.textAlign = "center";
      ctx.font = "900 108px Inter, Arial, sans-serif";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.strokeText(headline.toUpperCase(), w / 2, h / 2 + 20);
      ctx.fillStyle = textColor;
      ctx.fillText(headline.toUpperCase(), w / 2, h / 2 + 20);

      // Subtext
      if (subtext.trim()) {
        ctx.font = "800 50px Inter, Arial, sans-serif";
        ctx.lineWidth = 10;
        ctx.strokeStyle = "rgba(0,0,0,0.8)";
        ctx.strokeText(subtext.toUpperCase(), w / 2, h / 2 + 100);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(subtext.toUpperCase(), w / 2, h / 2 + 100);
      }

      // Brand pill
      ctx.font = "700 22px Inter, Arial, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.textAlign = "right";
      ctx.fillText("ViralClip AI", w - 40, h - 32);
    };

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg1);
    grad.addColorStop(1, bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (bgImage) {
      const img = new window.Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, w, h);
        drawOverlay();
      };
      img.src = bgImage;
    } else {
      drawOverlay();
    }
  }, [headline, subtext, badge, bg1, bg2, textColor, bgImage]);

  function download(format: "png" | "jpeg") {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(`image/${format}`, 0.94);
    const a = document.createElement("a");
    a.href = url;
    a.download = `viralclip-thumbnail.${format === "jpeg" ? "jpg" : "png"}`;
    a.click();
    api.recordExport({ clip_title: headline, format: format === "jpeg" ? "JPG" : "PNG", resolution: "1280x720" }).catch(() => {});
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <ImageIcon className="w-6 h-6 text-brand-400" /> AI Thumbnail Generator
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Create scroll-stopping YouTube & Shorts thumbnails and export directly in PNG or JPG.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass p-5 space-y-4">
          <h2 className="font-semibold text-sm">Templates</h2>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.name}
                onClick={() => {
                  setBg1(t.bg1);
                  setBg2(t.bg2);
                  setTextColor(t.text);
                  setBadge(t.badge);
                }}
                className="p-2.5 rounded-xl border border-white/10 text-xs font-medium text-left hover:border-brand-400 transition"
                style={{ background: `linear-gradient(135deg, ${t.bg1}, ${t.bg2})` }}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs text-white/60">Headline</label>
            <input className="input-dark mt-1 py-2 text-sm" value={headline} onChange={(e) => setHeadline(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-white/60">Subtext</label>
            <input className="input-dark mt-1 py-2 text-sm" value={subtext} onChange={(e) => setSubtext(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-white/60">Badge</label>
            <input className="input-dark mt-1 py-2 text-sm" value={badge} onChange={(e) => setBadge(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-white/50">Color 1</label>
              <input type="color" value={bg1} onChange={(e) => setBg1(e.target.value)} className="w-full h-9 rounded bg-transparent cursor-pointer" />
            </div>
            <div>
              <label className="text-[10px] text-white/50">Color 2</label>
              <input type="color" value={bg2} onChange={(e) => setBg2(e.target.value)} className="w-full h-9 rounded bg-transparent cursor-pointer" />
            </div>
            <div>
              <label className="text-[10px] text-white/50">Text</label>
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-9 rounded bg-transparent cursor-pointer" />
            </div>
          </div>

          <button
            onClick={() => {
              const ideas = [
                ["WAIT FOR IT", "SHOCKING TWIST", "VIRAL"],
                ["STOP DOING THIS", "PRO TIP", "WATCH"],
                ["GAME CHANGER", "IN 30 SECONDS", "AI"],
              ];
              const pick = ideas[Math.floor(Math.random() * ideas.length)];
              setHeadline(pick[0]);
              setSubtext(pick[1]);
              setBadge(pick[2]);
            }}
            className="btn-ghost w-full py-2 text-xs flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-400" /> AI Text Idea
          </button>

          <label className="btn-ghost w-full py-2 text-xs flex items-center justify-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Upload Background Frame
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => setBgImage(String(reader.result));
                reader.readAsDataURL(f);
              }}
            />
          </label>
        </div>

        <div className="lg:col-span-2 glass p-5 space-y-4">
          <div className="rounded-xl overflow-hidden border border-white/10 bg-black">
            <canvas ref={canvasRef} width={1280} height={720} className="w-full h-auto block" />
          </div>
          <div className="flex flex-wrap gap-3 justify-end">
            <button onClick={() => download("jpeg")} className="btn-ghost py-2 px-4 text-xs flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Download JPG
            </button>
            <button onClick={() => download("png")} className="btn-gradient py-2 px-4 text-xs flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
