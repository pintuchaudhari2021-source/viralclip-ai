"use client";
import { useEffect, useState } from "react";
import { Check, CreditCard, Tag, Zap } from "lucide-react";
import { api, Plan, User } from "@/lib/api";

export default function SubscriptionPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.publicConfig().then((r) => setPlans(r.plans));
    api.me().then(setUser);
  }, []);

  async function redeem(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await api.redeemCoupon(couponCode);
      setMsg(res.message);
      setUser(res.user);
      localStorage.setItem("vc_user", JSON.stringify(res.user));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Invalid coupon");
    }
  }

  async function selectPlan(planId: string) {
    setMsg(null);
    setErr(null);
    try {
      const res = await api.checkout(planId, couponCode || undefined);
      setMsg(res.message);
      setUser(res.user);
      localStorage.setItem("vc_user", JSON.stringify(res.user));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Checkout failed");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-brand-400" /> Subscription & AI Credits
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Development test mode — switches plans and logs test transactions without charging real cards.
          </p>
        </div>
        {user && (
          <div className="glass px-4 py-2.5 text-xs flex items-center gap-3">
            <span>Plan: <strong className="text-brand-300">{user.plan}</strong></span>
            <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-300" /> {user.unlimited_credits ? "Unlimited" : `${user.credits} credits`}</span>
          </div>
        )}
      </div>

      {/* Coupon box */}
      <form onSubmit={redeem} className="glass p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Tag className="w-4 h-4 text-brand-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input-dark pl-9 py-2 text-xs uppercase"
            placeholder="Enter coupon code (e.g. WELCOME50 or VIRAL25)"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
          />
        </div>
        <button className="btn-gradient py-2 px-5 text-xs">Redeem Code</button>
      </form>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-red-500/10 border border-red-400/30 text-red-300 text-xs">{err}</div>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((p) => {
          const isCurrent = user?.plan === p.name;
          return (
            <div key={p.id} className={`glass p-6 flex flex-col ${p.popular ? "border-brand-500/60 shadow-glow" : ""}`}>
              <h3 className="font-bold text-lg">{p.name}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold">${p.price_monthly}</span>
                <span className="text-xs text-white/50">/mo</span>
              </div>
              <p className="text-xs text-brand-200 mt-1">{p.credits} AI credits · {p.max_resolution}</p>
              <ul className="mt-4 space-y-2 text-xs text-white/75 flex-1">
                {(p.features || []).map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-brand-400 mt-0.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => selectPlan(p.id)}
                disabled={isCurrent}
                className={`mt-5 text-xs py-2.5 ${isCurrent ? "btn-ghost opacity-60" : p.popular ? "btn-gradient" : "btn-ghost"}`}
              >
                {isCurrent ? "Current Plan" : `Switch to ${p.name} (Test)`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
