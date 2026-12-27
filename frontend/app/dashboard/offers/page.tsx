"use client";
import { useEffect, useState } from "react";
import { Gift, Copy, Check } from "lucide-react";
import { api, Offer } from "@/lib/api";

export default function ExclusiveOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    api.publicConfig().then((r) => setOffers(r.offers || [])).catch(() => {});
  }, []);

  async function applyCode(code: string) {
    try {
      const res = await api.redeemCoupon(code);
      setMsg(res.message);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not redeem");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Gift className="w-5 h-5 text-emerald-400" /> Exclusive Offers & Coupons
        </h1>
        <p className="text-xs text-white/60 mt-1">Limited-time deals, festival discounts, and free credit codes managed live.</p>
      </div>
      {msg && <div className="p-3 rounded-xl bg-brand-500/15 border border-brand-400/30 text-brand-200 text-xs">{msg}</div>}
      <div className="grid md:grid-cols-2 gap-5">
        {offers.map((o) => (
          <div key={o.id} className="glass p-6 border-brand-500/30 bg-gradient-to-br from-brand-500/10 to-blue-500/5">
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
              {o.badge}
            </span>
            <h2 className="text-lg font-bold mt-3">{o.title}</h2>
            <p className="text-xs text-white/65 mt-1.5">{o.description}</p>
            {o.code && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-brand-200">
                  {o.code}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(o.code);
                    setCopied(o.id);
                    setTimeout(() => setCopied(null), 1500);
                  }}
                  className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1"
                >
                  {copied === o.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy
                </button>
                <button onClick={() => applyCode(o.code)} className="btn-gradient py-1.5 px-3 text-xs">
                  Apply Now
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
