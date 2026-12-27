"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Lock, Sparkles, User as UserIcon } from "lucide-react";
import { api, setTokens } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params?.get("next");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await api.login(identifier.trim(), password, remember);
      setTokens(res.access_token, res.refresh_token, res.user);
      if (res.redirect_to === "/admin" || res.user?.role === "super_admin") {
        router.push("/admin");
      } else {
        router.push(next === "create" ? "/dashboard/create" : "/dashboard");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Invalid email/username or password.");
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
          <h1 className="text-xl font-bold leading-tight">Welcome back</h1>
          <p className="text-white/55 text-xs">Log in to your ViralClip AI account</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-xs font-medium text-white/70">Email or Username</label>
          <div className="relative mt-1">
            <UserIcon className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              className="input-dark pl-10"
              type="text"
              autoComplete="username"
              required
              placeholder="you@example.com or username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-white/70">Password</label>
          <div className="relative mt-1">
            <Lock className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              className="input-dark pl-10 pr-10"
              type={showPwd ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-white/65 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-white/20 bg-white/5 accent-brand-500"
            />
            Remember me
          </label>
          <Link href="/forgot-password" className="text-brand-400 hover:underline">
            Forgot password?
          </Link>
        </div>

        {err && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {err}
          </div>
        )}

        <button disabled={busy} className="btn-gradient w-full text-sm">
          {busy ? "Signing in…" : "Log in"}
        </button>

        <button
          type="button"
          onClick={() =>
            setErr("Google OAuth requires SUPABASE_URL & Google client credentials in .env before activation.")
          }
          className="btn-ghost w-full text-sm py-2.5 flex items-center justify-center gap-2"
        >
          <span className="font-bold text-base leading-none">G</span> Continue with Google
        </button>
      </form>

      <p className="text-center text-xs text-white/55 mt-6">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-brand-400 font-medium hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[700px] rounded-full bg-brand-600/20 blur-[130px]" />
      <Suspense fallback={<div className="text-white/50 text-sm">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
