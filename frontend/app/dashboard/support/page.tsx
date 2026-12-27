"use client";
import { useEffect, useState } from "react";
import { HelpCircle, Send } from "lucide-react";
import { api } from "@/lib/api";

type Ticket = {
  id: string;
  subject: string;
  message: string;
  priority: string;
  status: string;
  reply?: string;
  created_at: string;
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("normal");
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const r = await api.listTickets();
    setTickets(r.tickets || []);
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await api.createTicket(subject, message, priority);
    setSubject("");
    setMessage("");
    setMsg("Support ticket submitted! Our team will respond soon.");
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-brand-400" /> Help & Support
        </h1>
        <p className="text-xs text-white/60 mt-1">Submit a support ticket connected directly to the Admin Dashboard.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={submit} className="glass p-6 space-y-4 h-fit">
          <h2 className="font-semibold text-sm">Open a New Ticket</h2>
          <input className="input-dark text-sm" required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <select className="input-dark text-xs py-2" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="low" className="bg-[#0f0d1a]">Low Priority</option>
            <option value="normal" className="bg-[#0f0d1a]">Normal Priority</option>
            <option value="high" className="bg-[#0f0d1a]">High Priority</option>
          </select>
          <textarea
            rows={4}
            required
            className="input-dark text-sm"
            placeholder="Describe your issue or request…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          {msg && <p className="text-xs text-emerald-300">{msg}</p>}
          <button className="btn-gradient text-xs py-2.5 px-5 flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5" /> Submit Ticket
          </button>
        </form>

        <div className="glass p-6 space-y-3">
          <h2 className="font-semibold text-sm">Your Tickets</h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-white/50">No tickets yet.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold">{t.subject}</span>
                  <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-brand-500/20 text-brand-200">{t.status}</span>
                </div>
                <p className="text-white/65">{t.message}</p>
                {t.reply && (
                  <p className="text-emerald-300 bg-emerald-500/10 p-2 rounded-lg mt-2">
                    <strong>Admin Reply:</strong> {t.reply}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
