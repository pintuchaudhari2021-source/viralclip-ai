const STEPS = [
  {
    step: "01",
    title: "Import or Upload",
    desc: "Paste a YouTube link for instant metadata preview, or drag-and-drop MP4, MOV, AVI, MKV, or WebM files you own.",
  },
  {
    step: "02",
    title: "Customize & Run AI",
    desc: "Pick duration, clip count, editing style, aspect ratio, language, and subtitle template — then hit Generate.",
  },
  {
    step: "03",
    title: "Edit, Brand & Export",
    desc: "Polish clips inside the editor with the AI assistant, design thumbnails, export SRT/VTT captions, and copy social packs.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="max-w-6xl mx-auto px-5 py-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl sm:text-4xl font-bold">How It Works</h2>
        <p className="text-white/60 mt-2 text-sm">From long-form video to ready-to-post shorts in three steps.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {STEPS.map((s) => (
          <div key={s.step} className="glass p-7 relative overflow-hidden">
            <span className="text-5xl font-black text-brand-500/20 absolute right-5 top-4">{s.step}</span>
            <h3 className="font-semibold text-lg mt-2">{s.title}</h3>
            <p className="text-sm text-white/65 mt-2 leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
