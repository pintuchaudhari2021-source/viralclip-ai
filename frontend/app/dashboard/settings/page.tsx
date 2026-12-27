"use client";
import { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { api, User } from "@/lib/api";

export default function SettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.me().then((u) => {
      setUser(u);
      setName(u.name);
    });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await api.updateProfile({
        name,
        ...(newPassword ? { current_password: currentPassword, new_password: newPassword } : {}),
      });
      setUser(res.user);
      localStorage.setItem("vc_user", JSON.stringify(res.user));
      setCurrentPassword("");
      setNewPassword("");
      setMsg("Profile updated successfully.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed");
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-400" /> Account Settings
        </h1>
        <p className="text-xs text-white/60 mt-1">Manage your profile details and account password.</p>
      </div>
      <form onSubmit={save} className="glass p-6 space-y-4">
        <div>
          <label className="text-xs text-white/60">Email</label>
          <input className="input-dark mt-1 opacity-60" value={user?.email || ""} disabled />
        </div>
        <div>
          <label className="text-xs text-white/60">Display Name</label>
          <input className="input-dark mt-1" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <hr className="border-white/10" />
        <p className="text-xs font-semibold text-white/80">Change Password (Optional)</p>
        <input
          type="password"
          className="input-dark"
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <input
          type="password"
          className="input-dark"
          placeholder="New password (min 8 chars)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        {msg && <p className="text-xs text-emerald-300">{msg}</p>}
        {err && <p className="text-xs text-red-300">{err}</p>}
        <button className="btn-gradient text-xs py-2.5 px-6">Save Changes</button>
      </form>
    </div>
  );
}
