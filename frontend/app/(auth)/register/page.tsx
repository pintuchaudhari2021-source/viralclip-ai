"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { api, setTokens } from "@/lib/api";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params?.get("next");
  const youtube = params?.get("youtube");

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const t = await api.register(email, password, username || undefined, name || undefined);
      setTokens(t.access_token, t.refresh_token, t.user);
      if (youtube) {
        router.push(`/dashboard/create?youtube=${encodeURIComponent(youtube)}`);
      } else {
        router.push(next === "create" ? "/dashboard/create" : "/dashboard");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass p-8 w-full max-w-md shadow-glow">
      <div className="flex items-center gap-2 mb-6">
        <span className="h-9 w-9 rounded-xl bg-gradient-brand flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-white" />
        </span>
        <div>
          <h1 className="text-xl font-bold leading-tight">Create your account</h1>
          <p className="text-white/55 text-xs">Start generating viral shorts with 60 free AI credits</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="text-xs font-medium text-white/70">Full Name</label>
          <input
            className="input-dark mt-1"
            type="text"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-white/70">Username (optional)</label>
          <input
            className="input-dark mt-1"
            type="text"
            placeholder="alexcreates"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-white/70">Email Address</label>
          <input
            className="input-dark mt-1"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-white/70">Password (min 8 characters)</label>
          <div className="relative mt-1">
            <input
              className="input-dark pr-10"
              type={showPwd ? "text" : "password"}
              required
              minLength={8}
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {err && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {err}
          </div>
        )}

        <button disabled={busy} className="btn-gradient w-full text-sm mt-2">
          {busy ? "Creating account…" : "Create Free Account"}
        </button>
      </form>

      <p className="text-center text-xs text-white/55 mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-brand-400 font-medium hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[700px] rounded-full bg-brand-600/20 blur-[130px]" />
      <Suspense fallback={<div className="text-white/50 text-sm">Loading…</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
