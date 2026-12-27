"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Link2,
  Upload,
  Wand2,
  Flame,
  Download,
  Scissors,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Subtitles,
} from "lucide-react";
import { api, Job } from "@/lib/api";

const EDITING_STYLES = [
  "Cinematic",
  "Podcast",
  "Gaming",
  "Funny",
  "Motivational",
  "Educational",
  "Storytelling",
  "Professional",
  "Documentary",
  "Custom AI",
];

const SUBTITLE_STYLES = [
  "Karaoke Yellow",
  "Neon Purple",
  "Bold White",
  "Hormozi Style",
  "Minimal Clean",
  "Hindi Bold",
];

function CreateProjectContent() {
  const params = useSearchParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sourceType, setSourceType] = useState<"youtube" | "upload">(
    params?.get("tab") === "upload" ? "upload" : "youtube"
  );
  const [youtubeUrl, setYoutubeUrl] = useState(params?.get("youtube") || "");
  const [ytPreview, setYtPreview] = useState<{
    video_id: string;
    title: string;
    author_name: string;
    thumbnail_url: string;
    embed_url: string;
  } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [clipCount, setClipCount] = useState(3);
  const [durationSeconds, setDurationSeconds] = useState(45);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [editingStyle, setEditingStyle] = useState("Cinematic");
  const [subtitleStyle, setSubtitleStyle] = useState("Karaoke Yellow");
  const [language, setLanguage] = useState("English");
  const [platform, setPlatform] = useState("YouTube Shorts");
  const [resolution, setResolution] = useState("1080p");
  const [music, setMusic] = useState("Auto Match");
  const [intensity, setIntensity] = useState("Balanced");
  const [customInstructions, setCustomInstructions] = useState("");

  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Fetch YouTube preview automatically when URL changes
  useEffect(() => {
    if (sourceType !== "youtube" || !youtubeUrl.includes("youtu")) {
      setYtPreview(null);
      return;
    }
    const t = setTimeout(() => {
      api
        .youtubeMetadata(youtubeUrl)
        .then(setYtPreview)
        .catch(() => setYtPreview(null));
    }, 450);
    return () => clearTimeout(t);
  }, [youtubeUrl, sourceType]);

  // Poll running job for real-time progress updates
  useEffect(() => {
    if (!activeJob || ["completed", "failed"].includes(activeJob.status)) return;
    const t = setInterval(async () => {
      try {
        const res = await api.getJob(activeJob.id);
        setActiveJob(res.job);
      } catch {
        clearInterval(t);
      }
    }, 700);
    return () => clearInterval(t);
  }, [activeJob]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await api.createJob({
        youtube_url: sourceType === "youtube" ? youtubeUrl : undefined,
        file_name: sourceType === "upload" ? file?.name : undefined,
        file_size_mb: sourceType === "upload" && file ? Number((file.size / (1024 * 1024)).toFixed(2)) : undefined,
        mime_type: sourceType === "upload" && file ? file.type : undefined,
        clip_count: clipCount,
        duration_seconds: durationSeconds,
        aspect_ratio: aspectRatio,
        subtitle_style: subtitleStyle,
        editing_style: editingStyle,
        language,
        platform,
        resolution,
        music,
        editing_intensity: intensity,
        custom_instructions: customInstructions,
      });
      setActiveJob(res.job);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to start job");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">AI Viral Clip Generator</h1>
        <p className="text-white/60 text-sm mt-1">
          Import a YouTube URL or upload your own video (MP4, MOV, AVI, MKV, WebM) to generate optimized short clips.
        </p>
      </div>

      <form onSubmit={submit} className="grid lg:grid-cols-3 gap-6">
        {/* Source & Preview */}
        <div className="lg:col-span-2 space-y-5">
          <div className="glass p-6">
            <div className="flex gap-2 mb-5">
              <button
                type="button"
                onClick={() => setSourceType("youtube")}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition ${
                  sourceType === "youtube"
                    ? "bg-brand-500/20 border-brand-400 text-brand-200"
                    : "border-white/10 text-white/60 hover:bg-white/5"
                }`}
              >
                <Link2 className="w-4 h-4" /> YouTube URL Import
              </button>
              <button
                type="button"
                onClick={() => setSourceType("upload")}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition ${
                  sourceType === "upload"
                    ? "bg-brand-500/20 border-brand-400 text-brand-200"
                    : "border-white/10 text-white/60 hover:bg-white/5"
                }`}
              >
                <Upload className="w-4 h-4" /> Upload Video File
              </button>
            </div>

            {sourceType === "youtube" ? (
              <div className="space-y-4">
                <input
                  className="input-dark"
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                />
                {ytPreview && (
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-3">
                    <div className="aspect-video rounded-lg overflow-hidden">
                      <iframe
                        src={ytPreview.embed_url}
                        title={ytPreview.title}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{ytPreview.title}</p>
                        <p className="text-white/55">{ytPreview.author_name}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-brand-500/20 text-brand-200 shrink-0">
                        oEmbed Metadata
                      </span>
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-white/45">
                  Note: Official YouTube oEmbed is used for metadata & preview. To render downloadable MP4 files legally,
                  upload a video file you own or have permission to edit.
                </p>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) setFile(f);
                }}
                className="border-2 border-dashed border-brand-500/35 hover:border-brand-400 rounded-2xl p-10 text-center cursor-pointer bg-white/[0.02] transition"
              >
                <Upload className="w-8 h-8 text-brand-400 mx-auto mb-3" />
                {file ? (
                  <div>
                    <p className="font-semibold text-sm text-white">{file.name}</p>
                    <p className="text-xs text-white/55 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to process</p>
                  </div>
                ) : (
                  <div>
                    <p className="font-semibold text-sm">Drag & drop your video here, or click to browse</p>
                    <p className="text-xs text-white/50 mt-1">Supports MP4, MOV, AVI, MKV, and WebM</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/x-msvideo,video/x-matroska,video/webm"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
            )}
          </div>

          <div className="glass p-6 space-y-4">
            <h2 className="font-semibold text-sm">Custom AI Editing Instructions (Optional)</h2>
            <textarea
              rows={3}
              className="input-dark text-sm"
              placeholder='e.g. "Prioritize emotional storytelling moments, remove pauses, add Hindi karaoke captions with strong 3-second opening hooks."'
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
            />
          </div>
        </div>

        {/* Customization Controls */}
        <div className="glass p-6 space-y-4 h-fit">
          <h2 className="font-semibold text-base">Clip Settings</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-white/55">Clip Duration (sec)</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
              >
                {[15, 30, 45, 60, 90].map((d) => (
                  <option key={d} value={d} className="bg-[#0f0d1a]">
                    {d} seconds
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/55">Number of Clips</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={clipCount}
                onChange={(e) => setClipCount(Number(e.target.value))}
              >
                {[1, 3, 5, 10].map((c) => (
                  <option key={c} value={c} className="bg-[#0f0d1a]">
                    {c} {c === 1 ? "clip" : "clips"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-white/55">Editing Style</label>
            <select
              className="input-dark mt-1 py-2 text-xs"
              value={editingStyle}
              onChange={(e) => setEditingStyle(e.target.value)}
            >
              {EDITING_STYLES.map((s) => (
                <option key={s} value={s} className="bg-[#0f0d1a]">{s}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-white/55">Aspect Ratio</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
              >
                {["9:16", "16:9", "1:1", "4:5"].map((r) => (
                  <option key={r} value={r} className="bg-[#0f0d1a]">{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/55">Language</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {["English", "Hindi", "Multilingual"].map((l) => (
                  <option key={l} value={l} className="bg-[#0f0d1a]">{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-white/55">Subtitle Template</label>
            <select
              className="input-dark mt-1 py-2 text-xs"
              value={subtitleStyle}
              onChange={(e) => setSubtitleStyle(e.target.value)}
            >
              {SUBTITLE_STYLES.map((s) => (
                <option key={s} value={s} className="bg-[#0f0d1a]">{s}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-white/55">Target Platform</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
              >
                {["YouTube Shorts", "Instagram Reels", "TikTok", "Facebook Reels"].map((p) => (
                  <option key={p} value={p} className="bg-[#0f0d1a]">{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/55">Resolution</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
              >
                {["480p", "720p", "1080p", "4K"].map((r) => (
                  <option key={r} value={r} className="bg-[#0f0d1a]">{r}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-white/55">Music</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={music}
                onChange={(e) => setMusic(e.target.value)}
              >
                {["Auto Match", "Lo-Fi Pulse", "Epic Rise", "Upbeat Pop", "None"].map((m) => (
                  <option key={m} value={m} className="bg-[#0f0d1a]">{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/55">Intensity</label>
              <select
                className="input-dark mt-1 py-2 text-xs"
                value={intensity}
                onChange={(e) => setIntensity(e.target.value)}
              >
                {["Subtle", "Balanced", "High Energy"].map((i) => (
                  <option key={i} value={i} className="bg-[#0f0d1a]">{i}</option>
                ))}
              </select>
            </div>
          </div>

          {err && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 flex gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <button disabled={busy} className="btn-gradient w-full text-sm flex items-center justify-center gap-2">
            <Wand2 className="w-4 h-4" />
            {busy ? "Starting AI Pipeline…" : "Generate Viral Clips"}
          </button>
        </div>
      </form>

      {/* Real-time Processing Progress */}
      {activeJob && (
        <div className="glass p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {activeJob.status === "completed" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : activeJob.status === "failed" ? (
                <AlertCircle className="w-5 h-5 text-red-400" />
              ) : (
                <RefreshCw className="w-5 h-5 text-brand-400 animate-spin" />
              )}
              <h2 className="font-semibold text-base">{activeJob.title}</h2>
            </div>
            <span className="text-xs font-mono text-brand-300">{activeJob.progress}% · {activeJob.status}</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-brand transition-all duration-500"
              style={{ width: `${activeJob.progress}%` }}
            />
          </div>
          <p className="text-xs text-white/60">{activeJob.stage_message}</p>

          {activeJob.clips && activeJob.clips.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 pt-3">
              {activeJob.clips.map((clip) => (
                <div key={clip.id} className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden flex flex-col">
                  {clip.embed_url ? (
                    <div className="aspect-video w-full">
                      <iframe src={clip.embed_url} title={clip.title} className="w-full h-full" allowFullScreen />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gradient-to-br from-brand-900/60 to-blue-950/60 flex items-center justify-center p-4 text-center">
                      <span className="text-xs text-brand-200 font-medium">{clip.aspect_ratio} · {clip.subtitle_style}</span>
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                        <Flame className="w-3 h-3" /> {clip.virality_score}/100 est.
                      </span>
                      <span className="text-[11px] text-white/50 font-mono">
                        {clip.start_seconds}s – {clip.end_seconds}s
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm line-clamp-2">{clip.title}</h3>
                    <p className="text-xs text-brand-200/80 mt-1">{clip.hook}</p>
                    <p className="text-[11px] text-white/50 mt-1.5 flex-1">{clip.reason}</p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button
                        onClick={() => router.push(`/dashboard/editor?job=${activeJob.id}&clip=${clip.id}`)}
                        className="btn-gradient py-1.5 px-3 text-[11px] flex items-center gap-1"
                      >
                        <Scissors className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={() => api.downloadSubtitles(activeJob.id, clip.id, "srt")}
                        className="btn-ghost py-1.5 px-2.5 text-[11px] flex items-center gap-1"
                      >
                        <Subtitles className="w-3 h-3" /> SRT
                      </button>
                      <button
                        onClick={() => api.downloadSubtitles(activeJob.id, clip.id, "vtt")}
                        className="btn-ghost py-1.5 px-2.5 text-[11px] flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> VTT
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CreateProjectPage() {
  return (
    <Suspense fallback={<div className="text-white/50 text-sm">Loading generator…</div>}>
      <CreateProjectContent />
    </Suspense>
  );
}
