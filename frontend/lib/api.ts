export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type User = {
  id: string;
  email: string;
  username?: string | null;
  name: string;
  role: "user" | "super_admin";
  plan: string;
  credits: number;
  unlimited_credits?: boolean;
  status: string;
  email_verified?: boolean;
  two_factor_enabled?: boolean;
  createdAt?: string;
  last_login_at?: string | null;
};

export type SubtitleSegment = {
  id: string;
  start: number;
  end: number;
  text: string;
  highlight?: string;
};

export type SocialPack = {
  titles: string[];
  description: string;
  hashtags: string[];
  opening_hook: string;
  thumbnail_suggestion: string;
  cta: string;
  engagement_potential: string;
  improvement_tips: string[];
};

export type Clip = {
  id: string;
  index: number;
  title: string;
  hook: string;
  reason?: string;
  engagement_potential?: string;
  cta?: string;
  start_seconds: number;
  end_seconds: number;
  duration_seconds: number;
  aspect_ratio: string;
  subtitle_style: string;
  editing_style?: string;
  language?: string;
  virality_score: number;
  score_note: string;
  ai_provider?: string;
  thumbnail_url: string | null;
  watch_url: string | null;
  embed_url: string | null;
  subtitles?: SubtitleSegment[];
  social_pack?: SocialPack;
  status: string;
};

export type Job = {
  id: string;
  user_id: string;
  source_type: "youtube" | "upload";
  youtube_url: string | null;
  youtube_id: string | null;
  file_name: string | null;
  title: string;
  author_name: string | null;
  thumbnail_url: string | null;
  clip_count: number;
  duration_seconds: number;
  aspect_ratio: string;
  subtitle_style: string;
  editing_style?: string;
  language?: string;
  platform?: string;
  resolution?: string;
  credits_used: number;
  status: "queued" | "fetching_metadata" | "analyzing" | "generating_clips" | "completed" | "failed";
  progress: number;
  stage_message: string;
  error?: string;
  clips: Clip[];
  created_at: string;
  updated_at: string;
};

export type Plan = {
  id: string;
  name: string;
  price_monthly: number;
  price_yearly: number;
  credits: number;
  max_clips_per_job: number;
  max_resolution: string;
  watermark: boolean;
  priority_processing: boolean;
  active: boolean;
  popular?: boolean;
  description?: string;
  features: string[];
};

export type Offer = {
  id: string;
  title: string;
  description: string;
  badge: string;
  code: string;
  type: string;
  value: number;
  target: string;
  active: boolean;
  banner: boolean;
  expires_at?: string;
};

export type SiteSettings = {
  site_name: string;
  logo_text: string;
  logo_accent: string;
  headline: string;
  subheading: string;
  primary_color: string;
  accent_color: string;
  announcement_banner: {
    enabled: boolean;
    text: string;
    cta_label: string;
    cta_href: string;
  };
  maintenance_mode: boolean;
  maintenance_message: string;
  registration_enabled: boolean;
  max_upload_mb: number;
  footer_text: string;
  contact_email: string;
  features_enabled: Record<string, boolean>;
  advertisements?: { enabled: boolean; banner_text: string; banner_link: string };
  faqs: { q: string; a: string }[];
};

export type CreateJobInput = {
  youtube_url?: string;
  file_name?: string;
  file_size_mb?: number;
  mime_type?: string;
  clip_count: number;
  duration_seconds: number;
  aspect_ratio: string;
  subtitle_style: string;
  editing_style?: string;
  language?: string;
  platform?: string;
  resolution?: string;
  music?: string;
  custom_instructions?: string;
  editing_intensity?: string;
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("vc_access_token");
}
export function getCachedUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("vc_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function setTokens(access: string, refresh: string, user?: User) {
  localStorage.setItem("vc_access_token", access);
  localStorage.setItem("vc_refresh_token", refresh);
  if (user) localStorage.setItem("vc_user", JSON.stringify(user));
}
export function clearTokens() {
  localStorage.removeItem("vc_access_token");
  localStorage.removeItem("vc_refresh_token");
  localStorage.removeItem("vc_user");
}

async function request(path: string, init: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Public
  publicConfig: (): Promise<{ settings: SiteSettings; plans: Plan[]; offers: Offer[] }> =>
    request("/api/v1/public/config"),
  youtubeMetadata: (url: string) =>
    request("/api/v1/youtube/metadata", { method: "POST", body: JSON.stringify({ url }) }),

  // Auth
  register: (email: string, password: string, username?: string, name?: string) =>
    request("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, username, name }),
    }),
  login: (identifier: string, password: string, remember = false) =>
    request("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, email: identifier, password, remember }),
    }),
  forgotPassword: (email: string) =>
    request("/api/v1/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (token: string, new_password: string) =>
    request("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password }),
    }),
  me: (): Promise<User> => request("/api/v1/auth/me"),
  updateProfile: (data: { name?: string; current_password?: string; new_password?: string; two_factor_enabled?: boolean }) =>
    request("/api/v1/auth/profile", { method: "PATCH", body: JSON.stringify(data) }),
  logout: () => clearTokens(),

  // Dashboard & Jobs
  dashboardSummary: () => request("/api/v1/dashboard/summary"),
  listJobs: (): Promise<{ jobs: Job[] }> => request("/api/v1/jobs"),
  createJob: (input: CreateJobInput): Promise<{ job: Job }> =>
    request("/api/v1/jobs", { method: "POST", body: JSON.stringify(input) }),
  getJob: (id: string): Promise<{ job: Job }> => request(`/api/v1/jobs/${encodeURIComponent(id)}`),
  deleteJob: (id: string) => request(`/api/v1/jobs/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Subtitles & Exports
  downloadSubtitles: async (jobId: string, clipId: string, format: "srt" | "vtt") => {
    const token = getToken();
    const res = await fetch(
      `${API_BASE}/api/v1/jobs/${encodeURIComponent(jobId)}/clips/${encodeURIComponent(clipId)}/subtitles?format=${format}`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} }
    );
    if (!res.ok) throw new Error("Failed to export subtitles");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clipId}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },
  listExports: () => request("/api/v1/exports"),
  recordExport: (data: { job_id?: string; clip_id?: string; clip_title: string; format: string; resolution?: string }) =>
    request("/api/v1/exports", { method: "POST", body: JSON.stringify(data) }),
  listMedia: () => request("/api/v1/media"),

  // Editor & AI Assistant
  aiEditCommand: (instruction: string, state: Record<string, unknown>) =>
    request("/api/v1/editor/assistant", { method: "POST", body: JSON.stringify({ instruction, state }) }),
  saveEditorProject: (data: { id?: string; clip_id?: string; title: string; state: Record<string, unknown> }) =>
    request("/api/v1/editor/save", { method: "POST", body: JSON.stringify(data) }),

  // Billing, Coupons, Tickets
  redeemCoupon: (code: string) =>
    request("/api/v1/coupons/redeem", { method: "POST", body: JSON.stringify({ code }) }),
  checkout: (plan_id: string, coupon_code?: string) =>
    request("/api/v1/billing/checkout", { method: "POST", body: JSON.stringify({ plan_id, coupon_code }) }),
  listTickets: () => request("/api/v1/tickets"),
  createTicket: (subject: string, message: string, priority = "normal") =>
    request("/api/v1/tickets", { method: "POST", body: JSON.stringify({ subject, message, priority }) }),

  // Admin API
  admin: {
    overview: () => request("/api/v1/admin/overview"),
    users: () => request("/api/v1/admin/users"),
    updateUser: (id: string, body: Record<string, unknown>) =>
      request(`/api/v1/admin/users/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
    deleteUser: (id: string) =>
      request(`/api/v1/admin/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
    jobs: () => request("/api/v1/admin/jobs"),
    retryJob: (id: string) => request(`/api/v1/admin/jobs/${encodeURIComponent(id)}/retry`, { method: "POST" }),
    plans: () => request("/api/v1/admin/plans"),
    updatePlan: (id: string, body: Record<string, unknown>) =>
      request(`/api/v1/admin/plans/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
    coupons: () => request("/api/v1/admin/coupons"),
    createCoupon: (body: Record<string, unknown>) =>
      request("/api/v1/admin/coupons", { method: "POST", body: JSON.stringify(body) }),
    toggleCoupon: (id: string, active: boolean) =>
      request(`/api/v1/admin/coupons/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ active }) }),
    deleteCoupon: (id: string) =>
      request(`/api/v1/admin/coupons/${encodeURIComponent(id)}`, { method: "DELETE" }),
    offers: () => request("/api/v1/admin/offers"),
    createOffer: (body: Record<string, unknown>) =>
      request("/api/v1/admin/offers", { method: "POST", body: JSON.stringify(body) }),
    toggleOffer: (id: string, active: boolean) =>
      request(`/api/v1/admin/offers/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ active }) }),
    deleteOffer: (id: string) =>
      request(`/api/v1/admin/offers/${encodeURIComponent(id)}`, { method: "DELETE" }),
    settings: () => request("/api/v1/admin/settings"),
    updateSettings: (body: Record<string, unknown>) =>
      request("/api/v1/admin/settings", { method: "PATCH", body: JSON.stringify(body) }),
    apis: () => request("/api/v1/admin/apis"),
    updateApi: (id: string, body: Record<string, unknown>) =>
      request(`/api/v1/admin/apis/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
    sendNotification: (title: string, message: string, user_id = "all") =>
      request("/api/v1/admin/notifications", { method: "POST", body: JSON.stringify({ title, message, user_id }) }),
    tickets: () => request("/api/v1/admin/tickets"),
    updateTicket: (id: string, body: { status?: string; reply?: string }) =>
      request(`/api/v1/admin/tickets/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
    payments: () => request("/api/v1/admin/payments"),
    logs: () => request("/api/v1/admin/logs"),
    credits: () => request("/api/v1/admin/credits"),
    updateCredentials: (new_username?: string, new_password?: string) =>
      request("/api/v1/admin/credentials", { method: "PATCH", body: JSON.stringify({ new_username, new_password }) }),
  },
};
