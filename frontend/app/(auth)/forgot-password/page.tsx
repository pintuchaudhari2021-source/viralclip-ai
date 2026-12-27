"use client";
import { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await api.forgotPassword(email);
      setMsg(res.message);
      if (res.dev_reset_token) setToken(res.dev_reset_token);
      setStep("reset");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await api.resetPassword(token, newPassword);
      setMsg(res.message);
      setStep("done");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="glass p-8 w-full max-w-md shadow-glow">
        <div className="flex items-center gap-2 mb-5">
          <KeyRound className="w-6 h-6 text-brand-400" />
          <h1 className="text-xl font-bold">Reset Password</h1>
        </div>

        {step === "request" && (
          <form onSubmit={requestReset} className="space-y-4">
            <p className="text-xs text-white/60">Enter your account email to generate a reset token.</p>
            <input
              className="input-dark"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {err && <p className="text-xs text-red-400">{err}</p>}
            <button disabled={busy} className="btn-gradient w-full text-sm">
              {busy ? "Sending…" : "Send Reset Token"}
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={submitReset} className="space-y-3.5">
            {msg && <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">{msg}</p>}
            <input
              className="input-dark"
              placeholder="Reset token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <input
              className="input-dark"
              type="password"
              placeholder="New password (min 8 chars)"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            {err && <p className="text-xs text-red-400">{err}</p>}
            <button disabled={busy} className="btn-gradient w-full text-sm">
              {busy ? "Updating…" : "Set New Password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-emerald-300">{msg}</p>
            <Link href="/login" className="btn-gradient inline-block w-full text-sm">
              Back to Login
            </Link>
          </div>
        )}

        <p className="text-center text-xs text-white/50 mt-5">
          <Link href="/login" className="text-brand-400 hover:underline">← Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
