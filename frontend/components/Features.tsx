import {
  Scissors,
  Subtitles,
  Wand2,
  Languages,
  Image as ImageIcon,
  Share2,
  SlidersHorizontal,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Zap,
    title: "AI Viral Clip Detection",
    desc: "Spots strong hooks, emotional peaks, storytelling moments, and quotable insights with estimated 0–100 virality scores.",
  },
  {
    icon: Subtitles,
    title: "Animated Karaoke Captions",
    desc: "Word-by-word animated captions with highlighted keywords, emoji suggestions, and SRT / VTT exports.",
  },
  {
    icon: Languages,
    title: "English & Hindi Support",
    desc: "Generate and edit subtitles in English, Hindi (Devanagari), or multilingual presets tuned for Indian & global audiences.",
  },
  {
    icon: Wand2,
    title: "AI Custom Editing Assistant",
    desc: "Control edits with natural language: “Add yellow subtitles”, “Remove pauses”, “Make this cinematic”, or “Translate to Hindi”.",
  },
  {
    icon: Scissors,
    title: "Pro Multi-Track Editor",
    desc: "Trim, split, reframe (9:16, 16:9, 1:1, 4:5), adjust speed, filters, emojis, music, SFX, and auto-save projects.",
  },
  {
    icon: ImageIcon,
    title: "AI Thumbnail Generator",
    desc: "Canvas-powered thumbnail studio with custom headlines, templates, gradients, image uploads, and PNG/JPG downloads.",
  },
  {
    icon: Share2,
    title: "AI Social Media Assistant",
    desc: "Auto-writes catchy titles, SEO descriptions, hashtags, opening hooks, CTAs, and content improvement tips.",
  },
  {
    icon: SlidersHorizontal,
    title: "Full Style Customization",
    desc: "Choose clip duration (15s–90s+), quantity, Cinematic, Podcast, Gaming, Funny, Motivational, Educational & more.",
  },
];

export default function Features() {
  return (
    <section id="features" className="max-w-7xl mx-auto px-5 py-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="text-3xl sm:text-4xl font-bold">Everything you need to go short-form</h2>
        <p className="text-white/60 mt-3 text-sm sm:text-base">
          Built for creators, podcasters, educators, and agencies scaling across YouTube Shorts, Reels & TikTok.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="glass p-6 hover:border-brand-500/40 transition group">
            <div className="h-11 w-11 rounded-xl bg-brand-500/15 border border-brand-400/20 flex items-center justify-center mb-4 group-hover:scale-105 transition">
              <Icon className="w-5 h-5 text-brand-400" />
            </div>
            <h3 className="font-semibold text-base">{title}</h3>
            <p className="text-sm text-white/60 mt-2 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
