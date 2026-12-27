"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Undo2,
  Redo2,
  Save,
  Download,
  Wand2,
  Send,
  Volume2,
  Scissors,
  Subtitles,
  Sparkles,
  Check,
} from "lucide-react";
import { api, Clip, Job } from "@/lib/api";

type EditorState = {
  aspect_ratio: string;
  subtitle_style: string;
  caption_color: string;
  language: string;
  filter: string;
  speed: number;
  volume: number;
  music: string;
  music_volume: number;
  sfx: string;
  hook_banner: string;
  zoom_effect: boolean;
  silence_removal: boolean;
  emojis: boolean;
  duration_seconds: number;
  editing_style: string;
};

const INITIAL_STATE: EditorState = {
  aspect_ratio: "9:16",
  subtitle_style: "Karaoke Yellow",
  caption_color: "#FACC15",
  language: "English",
  filter: "none",
  speed: 1,
  volume: 100,
  music: "Lo-Fi Upbeat Pulse",
  music_volume: 20,
  sfx: "None",
  hook_banner: "",
  zoom_effect: true,
  silence_removal: false,
  emojis: true,
  duration_seconds: 45,
  editing_style: "Cinematic",
};

const QUICK_PROMPTS = [
  "Add animated yellow subtitles",
  "Translate subtitles into Hindi",
  "Make this video cinematic",
  "Add funny sound effects",
  "Create a powerful opening hook",
  "Remove unnecessary pauses",
];

function VideoEditorInner() {
  const params = useSearchParams();
  const jobIdParam = params?.get("job");
  const clipIdParam = params?.get("clip");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [selectedClip, setSelectedClip] = useState<Clip | null>(null);

  const [state, setState] = useState<EditorState>(INITIAL_STATE);
  const [history, setHistory] = useState<EditorState[]>([]);
  const [future, setFuture] = useState<EditorState[]>([]);
  const [captionText, setCaptionText] = useState("WAIT — this single moment changes everything 🔥");
  const [savedNotice, setSavedNotice] = useState(false);

  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [messages, setMessages] = useState<{ role: "ai" | "user"; text: string }[]>([
    {
      role: "ai",
      text: "Hi! I’m your AI Editing Assistant. Tell me what to change — e.g. “Add yellow subtitles”, “Translate into Hindi”, or “Make it cinematic”.",
    },
  ]);

  useEffect(() => {
    api
      .listJobs()
      .then((res) => {
        setJobs(res.jobs);
        const targetJob = jobIdParam ? res.jobs.find((j) => j.id === jobIdParam) : res.jobs[0];
        if (targetJob) {
          setSelectedJob(targetJob);
          const targetClip = clipIdParam
            ? targetJob.clips.find((c) => c.id === clipIdParam)
            : targetJob.clips[0];
          if (targetClip) {
            setSelectedClip(targetClip);
            setState((prev) => ({
              ...prev,
              aspect_ratio: targetClip.aspect_ratio || "9:16",
              subtitle_style: targetClip.subtitle_style || "Karaoke Yellow",
              language: targetClip.language || "English",
              duration_seconds: targetClip.duration_seconds || 45,
            }));
            if (targetClip.subtitles?.[0]?.text) setCaptionText(targetClip.subtitles[0].text);
          }
        }
      })
      .catch(() => {});
  }, [jobIdParam, clipIdParam]);

  function applyState(next: Partial<EditorState>) {
    setHistory((h) => [...h.slice(-20), state]);
    setFuture([]);
    setState((s) => ({ ...s, ...next }));
  }

  function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [state, ...f]);
    setState(prev);
  }

  function redo() {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, state]);
    setState(next);
  }

  async function saveProject() {
    await api.saveEditorProject({
      clip_id: selectedClip?.id,
      title: selectedClip?.title || "Editor Draft",
      state: { ...state, captionText },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  async function sendAiCommand(text?: string) {
    const prompt = (text ?? chatInput).trim();
    if (!prompt) return;
    setChatInput("");
    setMessages((m) => [...m, { role: "user", text: prompt }]);
    setChatBusy(true);
    try {
      const res = await api.aiEditCommand(prompt, state as unknown as Record<string, unknown>);
      setHistory((h) => [...h.slice(-20), state]);
      setFuture([]);
      setState((prev) => ({ ...prev, ...res.updates }));
      if (res.updates?.language === "Hindi") {
        setCaptionText("यह सबसे महत्वपूर्ण मोड़ है जो सब कुछ बदल देता है 🔥");
      } else if (res.updates?.language === "English") {
        setCaptionText("WAIT — this single moment changes everything 🔥");
      }
      setMessages((m) => [...m, { role: "ai", text: res.reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "ai", text: e instanceof Error ? e.message : "Command failed." }]);
    } finally {
      setChatBusy(false);
    }
  }

  const filterClass =
    state.filter === "cinematic"
      ? "contrast-110 saturate-125 brightness-95"
      : state.filter === "high-contrast"
      ? "contrast-125 saturate-110"
      : state.filter === "bw"
      ? "grayscale"
      : "";

  const aspectClass =
    state.aspect_ratio === "9:16"
      ? "aspect-[9/16] max-w-[270px]"
      : state.aspect_ratio === "1:1"
      ? "aspect-square max-w-[340px]"
      : state.aspect_ratio === "4:5"
      ? "aspect-[4/5] max-w-[300px]"
      : "aspect-video max-w-[520px]";

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Scissors className="w-5 h-5 text-brand-400" /> Professional Video Editor
          </h1>
          <p className="text-xs text-white/55 mt-0.5">
            {selectedClip ? selectedClip.title : "Interactive timeline, captions, filters & AI editing assistant"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={undo} disabled={history.length === 0} className="btn-ghost py-2 px-3 text-xs disabled:opacity-40">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={redo} disabled={future.length === 0} className="btn-ghost py-2 px-3 text-xs disabled:opacity-40">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={saveProject} className="btn-ghost py-2 px-3 text-xs flex items-center gap-1.5">
            {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
            {savedNotice ? "Saved" : "Save Project"}
          </button>
          {selectedJob && selectedClip && (
            <button
              onClick={() => api.downloadSubtitles(selectedJob.id, selectedClip.id, "srt")}
              className="btn-ghost py-2 px-3 text-xs flex items-center gap-1.5"
            >
              <Subtitles className="w-3.5 h-3.5" /> SRT
            </button>
          )}
          <button
            onClick={async () => {
              await api.recordExport({
                job_id: selectedJob?.id,
                clip_id: selectedClip?.id,
                clip_title: selectedClip?.title || "Edited Clip",
                format: "MP4-PLAN",
                resolution: "1080p",
              });
              alert("Export plan recorded in Export History! Connect FFmpeg worker for server-side MP4 rendering.");
            }}
            className="btn-gradient py-2 px-4 text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Main Editor Grid */}
      <div className="grid xl:grid-cols-12 gap-5">
        {/* Left: Controls */}
        <div className="xl:col-span-3 glass p-4 space-y-4 text-xs">
          <div>
            <label className="text-white/55 block mb-1">Clip Source</label>
            <select
              className="input-dark py-2 text-xs"
              value={selectedClip?.id || ""}
              onChange={(e) => {
                for (const j of jobs) {
                  const found = j.clips.find((c) => c.id === e.target.value);
                  if (found) {
                    setSelectedJob(j);
                    setSelectedClip(found);
                    break;
                  }
                }
              }}
            >
              {jobs.flatMap((j) => j.clips).length === 0 && <option value="">No generated clips yet</option>}
              {jobs.flatMap((j) =>
                j.clips.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0f0d1a]">
                    {c.title.slice(0, 38)}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="text-white/55 block mb-1">Aspect Ratio</label>
            <div className="grid grid-cols-4 gap-1.5">
              {["9:16", "16:9", "1:1", "4:5"].map((r) => (
                <button
                  key={r}
                  onClick={() => applyState({ aspect_ratio: r })}
                  className={`py-1.5 rounded-lg border text-[11px] font-medium ${
                    state.aspect_ratio === r
                      ? "bg-brand-500/25 border-brand-400 text-brand-200"
                      : "border-white/10 text-white/60"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-white/55 block mb-1">Caption Style</label>
            <select
              className="input-dark py-2 text-xs"
              value={state.subtitle_style}
              onChange={(e) =>
                applyState({
                  subtitle_style: e.target.value,
                  caption_color:
                    e.target.value === "Karaoke Yellow"
                      ? "#FACC15"
                      : e.target.value === "Neon Purple"
                      ? "#A78BFA"
                      : "#FFFFFF",
                })
              }
            >
              <option value="Karaoke Yellow" className="bg-[#0f0d1a]">Karaoke Yellow</option>
              <option value="Neon Purple" className="bg-[#0f0d1a]">Neon Purple</option>
              <option value="Bold White" className="bg-[#0f0d1a]">Bold White</option>
              <option value="Minimal Clean" className="bg-[#0f0d1a]">Minimal Clean</option>
            </select>
          </div>

          <div>
            <label className="text-white/55 block mb-1">Live Caption Text</label>
            <textarea
              rows={2}
              className="input-dark text-xs py-2"
              value={captionText}
              onChange={(e) => setCaptionText(e.target.value)}
            />
          </div>

          <div>
            <label className="text-white/55 block mb-1">Color Filter</label>
            <select
              className="input-dark py-2 text-xs"
              value={state.filter}
              onChange={(e) => applyState({ filter: e.target.value })}
            >
              <option value="none" className="bg-[#0f0d1a]">Original</option>
              <option value="cinematic" className="bg-[#0f0d1a]">Cinematic</option>
              <option value="high-contrast" className="bg-[#0f0d1a]">High Contrast</option>
              <option value="bw" className="bg-[#0f0d1a]">Black & White</option>
            </select>
          </div>

          <div>
            <label className="text-white/55 flex justify-between mb-1">
              <span>Playback Speed</span>
              <span className="font-mono">{state.speed.toFixed(2)}x</span>
            </label>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.05"
              value={state.speed}
              onChange={(e) => applyState({ speed: Number(e.target.value) })}
              className="w-full accent-brand-500"
            />
          </div>

          <div>
            <label className="text-white/55 flex justify-between mb-1">
              <span className="flex items-center gap-1"><Volume2 className="w-3 h-3" /> Music Volume</span>
              <span className="font-mono">{state.music_volume}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={state.music_volume}
              onChange={(e) => applyState({ music_volume: Number(e.target.value) })}
              className="w-full accent-brand-500"
            />
          </div>

          <div className="space-y-2 pt-1">
            {[
              ["zoom_effect", "Smart Zoom Effect"],
              ["silence_removal", "Silence Removal"],
              ["emojis", "Auto Emoji Placement"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between cursor-pointer">
                <span className="text-white/75">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(state[key as keyof EditorState])}
                  onChange={(e) => applyState({ [key]: e.target.checked } as Partial<EditorState>)}
                  className="accent-brand-500"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Center: Preview Stage */}
        <div className="xl:col-span-5 glass p-5 flex flex-col items-center justify-center min-h-[430px]">
          <div
            className={`relative w-full ${aspectClass} rounded-2xl overflow-hidden border border-brand-400/35 bg-gradient-to-br from-[#190f36] via-[#0d091d] to-[#0a1d3f] shadow-glow transition-all ${filterClass}`}
          >
            {selectedClip?.embed_url ? (
              <iframe
                src={selectedClip.embed_url}
                title={selectedClip.title}
                className="w-full h-full opacity-90"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                <Sparkles className="w-10 h-10 text-brand-400 mb-2" />
                <p className="text-xs text-white/60">Preview Stage · {state.aspect_ratio}</p>
              </div>
            )}

            {state.hook_banner && (
              <div className="absolute top-3 left-3 right-3 bg-yellow-400 text-black text-center font-extrabold text-xs py-1 px-2 rounded-lg shadow">
                {state.hook_banner}
              </div>
            )}

            <div className="pointer-events-none absolute bottom-5 left-3 right-3 text-center">
              <span
                className="inline-block px-3 py-1.5 rounded-lg bg-black/65 font-extrabold text-sm sm:text-base uppercase tracking-wide"
                style={{ color: state.caption_color }}
              >
                {captionText}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] text-white/60">
            <span className="px-2 py-0.5 rounded bg-white/5">{state.editing_style}</span>
            <span className="px-2 py-0.5 rounded bg-white/5">{state.language}</span>
            <span className="px-2 py-0.5 rounded bg-white/5">Music: {state.music}</span>
            {state.sfx !== "None" && <span className="px-2 py-0.5 rounded bg-brand-500/20 text-brand-200">SFX: {state.sfx}</span>}
          </div>
        </div>

        {/* Right: AI Editing Assistant Chat */}
        <div className="xl:col-span-4 glass p-4 flex flex-col h-[520px]">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Wand2 className="w-4 h-4 text-brand-400" />
            <h2 className="font-semibold text-sm">AI Custom Editing Assistant</h2>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-brand-600/30 border border-brand-400/30 ml-6 text-white"
                    : "bg-white/[0.04] border border-white/10 mr-4 text-white/85"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 pb-2">
            {QUICK_PROMPTS.slice(0, 4).map((q) => (
              <button
                key={q}
                onClick={() => sendAiCommand(q)}
                className="text-[10px] px-2 py-1 rounded-full border border-white/15 hover:bg-brand-500/20 hover:border-brand-400 transition"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendAiCommand();
            }}
            className="flex gap-2"
          >
            <input
              className="input-dark py-2 text-xs flex-1"
              placeholder='Ask AI: "Make this cinematic"...'
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button disabled={chatBusy} className="btn-gradient py-2 px-3">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Multi-Track Timeline */}
      <div className="glass p-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span className="font-semibold text-white">Timeline Tracks</span>
          <span className="font-mono">00:00 — 00:{String(state.duration_seconds).padStart(2, "0")}</span>
        </div>
        <div className="space-y-2 text-[11px]">
          <div className="flex items-center gap-3">
            <span className="w-20 text-white/55">Video</span>
            <div className="flex-1 h-8 rounded-lg bg-brand-600/35 border border-brand-400/40 px-3 flex items-center justify-between">
              <span className="truncate font-medium">{selectedClip?.title || "Main Video Track"}</span>
              <span className="font-mono opacity-75">{state.speed.toFixed(1)}x</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-20 text-white/55">Subtitles</span>
            <div className="flex-1 h-7 rounded-lg bg-amber-500/20 border border-amber-400/35 px-3 flex items-center">
              <span className="truncate text-amber-200">{state.subtitle_style} ({state.language})</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-20 text-white/55">Audio</span>
            <div className="flex-1 h-7 rounded-lg bg-blue-500/20 border border-blue-400/35 px-3 flex items-center justify-between">
              <span className="truncate text-blue-200">{state.music}</span>
              <span className="font-mono text-blue-200">{state.music_volume}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VideoEditorPage() {
  return (
    <Suspense fallback={<div className="text-white/50 text-sm">Loading editor…</div>}>
      <VideoEditorInner />
    </Suspense>
  );
}
