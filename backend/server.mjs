import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8000);
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "db.json");
const SECRET = process.env.JWT_SECRET ?? "viralclip-local-dev-secret-change-in-prod-2026";

const INITIAL_ADMIN_USERNAME = process.env.DEV_ADMIN_USERNAME ?? "ADMIN";
const INITIAL_ADMIN_PASSWORD = process.env.DEV_ADMIN_PASSWORD ?? "9801";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
]);

const RESERVED_USERNAMES = new Set(["admin", "administrator", "superadmin", "root", "system"]);

// In-memory login rate limiter (per IP)
const loginAttempts = new Map();
function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxAttempts = 25;
  const entry = loginAttempts.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  loginAttempts.set(ip, entry);
  return entry.count <= maxAttempts;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== "string") return false;
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64").toString("utf8");
}

function signToken(payload, expiresInSec) {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp = Math.floor(Date.now() / 1000) + expiresInSec;
  const body = base64UrlEncode(JSON.stringify({ ...payload, exp }));
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function makeTokens(user, remember = false) {
  const accessTtl = remember ? 60 * 60 * 24 * 3 : 60 * 60 * 24;
  const refreshTtl = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
  return {
    access_token: signToken({ sub: user.id, role: user.role, type: "access" }, accessTtl),
    refresh_token: signToken({ sub: user.id, role: user.role, type: "refresh" }, refreshTtl),
    token_type: "bearer",
  };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username || null,
    name: user.name || user.username || user.email.split("@")[0],
    role: user.role || "user",
    plan: user.plan || "Free",
    credits: user.role === "super_admin" ? 999999 : Number(user.credits ?? 0),
    unlimited_credits: user.role === "super_admin" || user.plan === "Unlimited",
    status: user.status || "active",
    email_verified: Boolean(user.email_verified),
    two_factor_enabled: Boolean(user.two_factor_enabled),
    avatar_url: user.avatar_url || null,
    createdAt: user.createdAt,
    last_login_at: user.last_login_at || null,
  };
}

function defaultPlans() {
  return [
    {
      id: "plan_free",
      name: "Free",
      price_monthly: 0,
      price_yearly: 0,
      credits: 60,
      max_clips_per_job: 5,
      max_resolution: "720p",
      watermark: true,
      priority_processing: false,
      active: true,
      popular: false,
      description: "Try AI clipping with essential captions and previews.",
      features: [
        "60 AI credits / month",
        "Up to 5 clips per video",
        "Basic subtitle styles",
        "720p watermarked exports",
        "YouTube URL preview",
      ],
    },
    {
      id: "plan_starter",
      name: "Starter",
      price_monthly: 19,
      price_yearly: 190,
      credits: 300,
      max_clips_per_job: 10,
      max_resolution: "1080p",
      watermark: false,
      priority_processing: false,
      active: true,
      popular: false,
      description: "For growing creators publishing weekly Shorts & Reels.",
      features: [
        "300 AI credits / month",
        "Up to 10 clips per video",
        "Karaoke & animated captions",
        "1080p HD watermark-free exports",
        "AI Social Media Assistant",
      ],
    },
    {
      id: "plan_pro",
      name: "Pro",
      price_monthly: 39,
      price_yearly: 390,
      credits: 1000,
      max_clips_per_job: 20,
      max_resolution: "4K",
      watermark: false,
      priority_processing: true,
      active: true,
      popular: true,
      description: "Full AI editing suite for serious creators and agencies.",
      features: [
        "1,000 AI credits / month",
        "Up to 20 clips per video",
        "All premium caption templates",
        "4K watermark-free exports",
        "Priority AI processing",
        "AI Editing Assistant & Thumbnails",
      ],
    },
    {
      id: "plan_unlimited",
      name: "Unlimited",
      price_monthly: 79,
      price_yearly: 790,
      credits: 9999,
      max_clips_per_job: 30,
      max_resolution: "4K",
      watermark: false,
      priority_processing: true,
      active: true,
      popular: false,
      description: "High-volume studios and teams with priority queues.",
      features: [
        "Generous fair-use AI credits",
        "Unlimited projects & exports",
        "Custom AI style instructions",
        "4K highest-quality exports",
        "Priority worker queue",
        "Dedicated support",
      ],
    },
  ];
}

function defaultSettings() {
  return {
    site_name: "ViralClip AI",
    logo_text: "ViralClip",
    logo_accent: "AI",
    headline: "Turn Long Videos Into Viral Shorts With AI",
    subheading:
      "Transform your videos into engaging, professionally edited short clips with the power of artificial intelligence.",
    primary_color: "#8b5cf6",
    accent_color: "#3b82f6",
    announcement_banner: {
      enabled: true,
      text: "Launch Offer: Use code VIRAL25 for 25% off Pro or bonus AI credits!",
      cta_label: "Claim Offer",
      cta_href: "/dashboard/offers",
    },
    maintenance_mode: false,
    maintenance_message: "ViralClip AI is undergoing scheduled maintenance. Please check back shortly.",
    registration_enabled: true,
    max_upload_mb: 500,
    footer_text: "AI-powered short-form video clipping for YouTube Shorts, Instagram Reels, TikTok & Facebook Reels.",
    contact_email: "support@viralclip.ai",
    seo_title: "ViralClip AI — Turn Long Videos Into Viral Shorts With AI",
    seo_description:
      "Automatically transform long videos into viral short-form clips with AI subtitles, reframing, thumbnails, and social captions.",
    social_links: {
      youtube: "https://youtube.com",
      instagram: "https://instagram.com",
      tiktok: "https://tiktok.com",
      twitter: "https://x.com",
    },
    features_enabled: {
      youtube_import: true,
      video_upload: true,
      ai_clip_generator: true,
      ai_subtitles: true,
      ai_editor_assistant: true,
      thumbnail_generator: true,
      social_assistant: true,
      hindi_captions: true,
    },
    advertisements: {
      enabled: false,
      banner_text: "",
      banner_link: "",
    },
    faqs: [
      {
        q: "How does ViralClip AI find the best moments?",
        a: "When DeepSeek API + Whisper are configured, ViralClip AI analyzes the full transcript for strong hooks, storytelling arcs, emotional peaks, and quotable takeaways. In local mode without API keys, it generates structured clip plans using video metadata so you can test the entire workflow.",
      },
      {
        q: "Can I edit YouTube videos directly?",
        a: "You can paste any public YouTube URL to preview it and fetch official metadata via YouTube oEmbed. To render and export actual video files legally, upload a video file you own or have permission to edit.",
      },
      {
        q: "Are virality scores guaranteed?",
        a: "No. Virality scores (0–100) are AI-assisted estimates based on hook strength, pacing, and engagement signals — never guaranteed performance predictions.",
      },
      {
        q: "Does it support Hindi and multilingual captions?",
        a: "Yes. Choose English, Hindi (Devanagari), or multilingual presets in both the Clip Generator and the Video Editor, and export subtitles as .SRT or .VTT.",
      },
      {
        q: "How do AI credits work?",
        a: "Credits are deducted based on the number of clips generated per job. Super Admin Unlimited receives unlimited internal credits.",
      },
    ],
  };
}

function defaultApiConfigs() {
  return [
    {
      id: "cfg_deepseek",
      provider: "DeepSeek",
      model: "deepseek-chat",
      enabled: Boolean(process.env.DEEPSEEK_API_KEY),
      api_key_masked: process.env.DEEPSEEK_API_KEY ? maskSecret(process.env.DEEPSEEK_API_KEY) : "",
      has_key: Boolean(process.env.DEEPSEEK_API_KEY),
      monthly_budget_usd: 100,
      usage_tokens: 0,
      estimated_cost_usd: 0,
      purpose: "Transcript analysis, viral moment selection & AI editing instructions",
    },
    {
      id: "cfg_whisper",
      provider: "OpenAI Whisper",
      model: "whisper-1",
      enabled: Boolean(process.env.OPENAI_API_KEY),
      api_key_masked: process.env.OPENAI_API_KEY ? maskSecret(process.env.OPENAI_API_KEY) : "",
      has_key: Boolean(process.env.OPENAI_API_KEY),
      monthly_budget_usd: 80,
      usage_tokens: 0,
      estimated_cost_usd: 0,
      purpose: "Speech-to-text transcription & word-level subtitle timestamps",
    },
    {
      id: "cfg_youtube",
      provider: "YouTube Data API v3",
      model: "oembed+data-v3",
      enabled: true,
      api_key_masked: process.env.YOUTUBE_API_KEY ? maskSecret(process.env.YOUTUBE_API_KEY) : "",
      has_key: Boolean(process.env.YOUTUBE_API_KEY),
      monthly_budget_usd: 0,
      usage_tokens: 0,
      estimated_cost_usd: 0,
      purpose: "Official video metadata retrieval (oEmbed active without key)",
    },
    {
      id: "cfg_stripe",
      provider: "Stripe (Test Mode)",
      model: "payments-v1",
      enabled: Boolean(process.env.STRIPE_SECRET_KEY),
      api_key_masked: process.env.STRIPE_SECRET_KEY ? maskSecret(process.env.STRIPE_SECRET_KEY) : "",
      has_key: Boolean(process.env.STRIPE_SECRET_KEY),
      monthly_budget_usd: 0,
      usage_tokens: 0,
      estimated_cost_usd: 0,
      purpose: "Subscription checkout & invoice webhooks",
    },
  ];
}

function maskSecret(secret) {
  if (!secret || secret.length < 8) return "••••••••";
  return `${secret.slice(0, 4)}••••••${secret.slice(-4)}`;
}

// Keep runtime API secrets only in server memory (never return raw secrets via API)
const runtimeSecrets = new Map();
if (process.env.DEEPSEEK_API_KEY) runtimeSecrets.set("cfg_deepseek", process.env.DEEPSEEK_API_KEY);
if (process.env.OPENAI_API_KEY) runtimeSecrets.set("cfg_whisper", process.env.OPENAI_API_KEY);
if (process.env.YOUTUBE_API_KEY) runtimeSecrets.set("cfg_youtube", process.env.YOUTUBE_API_KEY);
if (process.env.STRIPE_SECRET_KEY) runtimeSecrets.set("cfg_stripe", process.env.STRIPE_SECRET_KEY);

function defaultOffers() {
  const now = Date.now();
  const plus30Days = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
  return [
    {
      id: "off_launch",
      title: "Creator Launch Special",
      description: "Get 25% off your first month on Starter or Pro with code VIRAL25.",
      badge: "25% OFF",
      code: "VIRAL25",
      type: "percentage",
      value: 25,
      target: "all",
      active: true,
      banner: true,
      starts_at: new Date(now).toISOString(),
      expires_at: plus30Days,
    },
    {
      id: "off_welcome_credits",
      title: "Bonus 50 AI Credits",
      description: "Redeem WELCOME50 to add 50 free AI credits to your account.",
      badge: "+50 CREDITS",
      code: "WELCOME50",
      type: "credits",
      value: 50,
      target: "new_users",
      active: true,
      banner: false,
      starts_at: new Date(now).toISOString(),
      expires_at: plus30Days,
    },
  ];
}

function defaultCoupons() {
  const plus60Days = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();
  return [
    {
      id: "cpn_viral25",
      code: "VIRAL25",
      description: "25% discount on subscription checkout",
      type: "percentage",
      value: 25,
      max_uses: 500,
      uses: 0,
      active: true,
      expires_at: plus60Days,
      created_at: new Date().toISOString(),
    },
    {
      id: "cpn_welcome50",
      code: "WELCOME50",
      description: "Add 50 free AI credits",
      type: "credits",
      value: 50,
      max_uses: 1000,
      uses: 0,
      active: true,
      expires_at: plus60Days,
      created_at: new Date().toISOString(),
    },
  ];
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  let db;
  if (!fs.existsSync(DB_PATH)) {
    db = {
      users: [],
      jobs: [],
      exports: [],
      plans: defaultPlans(),
      coupons: defaultCoupons(),
      offers: defaultOffers(),
      notifications: [],
      settings: defaultSettings(),
      apiConfigs: defaultApiConfigs(),
      tickets: [],
      activityLogs: [],
      failedLogins: [],
      payments: [],
      creditTransactions: [],
      mediaLibrary: [],
      thumbnails: [],
      editorProjects: [],
      passwordResets: [],
    };
  } else {
    db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  }

  // Ensure all required collections exist (migration-safe for existing db.json)
  if (!Array.isArray(db.users)) db.users = [];
  if (!Array.isArray(db.jobs)) db.jobs = [];
  if (!Array.isArray(db.exports)) db.exports = [];
  if (!Array.isArray(db.plans) || db.plans.length === 0) db.plans = defaultPlans();
  if (!Array.isArray(db.coupons)) db.coupons = defaultCoupons();
  if (!Array.isArray(db.offers)) db.offers = defaultOffers();
  if (!Array.isArray(db.notifications)) db.notifications = [];
  if (!db.settings) db.settings = defaultSettings();
  if (!Array.isArray(db.apiConfigs) || db.apiConfigs.length === 0) db.apiConfigs = defaultApiConfigs();
  if (!Array.isArray(db.tickets)) db.tickets = [];
  if (!Array.isArray(db.activityLogs)) db.activityLogs = [];
  if (!Array.isArray(db.failedLogins)) db.failedLogins = [];
  if (!Array.isArray(db.payments)) db.payments = [];
  if (!Array.isArray(db.creditTransactions)) db.creditTransactions = [];
  if (!Array.isArray(db.mediaLibrary)) db.mediaLibrary = [];
  if (!Array.isArray(db.thumbnails)) db.thumbnails = [];
  if (!Array.isArray(db.editorProjects)) db.editorProjects = [];
  if (!Array.isArray(db.passwordResets)) db.passwordResets = [];

  // Normalize existing users with role/status/username fields
  for (const u of db.users) {
    if (!u.role) u.role = "user";
    if (!u.status) u.status = "active";
    if (!u.name) u.name = u.username || (u.email ? u.email.split("@")[0] : "Creator");
  }

  // Ensure initial demo user exists if empty
  if (!db.users.some((u) => u.email === "demo@example.com")) {
    db.users.push({
      id: "usr_demo",
      email: "demo@example.com",
      username: "demo",
      name: "Demo Creator",
      passwordHash: hashPassword("password123"),
      role: "user",
      plan: "Free",
      credits: 60,
      status: "active",
      email_verified: true,
      createdAt: new Date().toISOString(),
    });
  }

  // Ensure local dev super administrator account exists (hashed password only!)
  const hasAdmin = db.users.some((u) => u.role === "super_admin");
  if (!hasAdmin) {
    db.users.push({
      id: "usr_super_admin",
      email: "admin@viralclip.local",
      username: INITIAL_ADMIN_USERNAME,
      name: "Super Administrator",
      passwordHash: hashPassword(INITIAL_ADMIN_PASSWORD),
      role: "super_admin",
      plan: "Super Admin Unlimited",
      credits: 999999,
      status: "active",
      email_verified: true,
      two_factor_enabled: false,
      createdAt: new Date().toISOString(),
    });
  }

  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2));
  fs.renameSync(tmpPath, DB_PATH);
}

function logActivity(db, actor, action, target, details = "") {
  db.activityLogs.unshift({
    id: `log_${crypto.randomBytes(5).toString("hex")}`,
    actor_id: actor?.id || "system",
    actor_name: actor?.username || actor?.email || "system",
    action,
    target,
    details,
    created_at: new Date().toISOString(),
  });
  if (db.activityLogs.length > 500) db.activityLogs.length = 500;
}

function addNotification(db, userId, title, message, type = "info") {
  db.notifications.unshift({
    id: `ntf_${crypto.randomBytes(5).toString("hex")}`,
    user_id: userId, // "all" or specific user id
    title,
    message,
    type,
    read: false,
    created_at: new Date().toISOString(),
  });
  if (db.notifications.length > 500) db.notifications.length = 500;
}

function extractYouTubeId(rawUrl) {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.hostname === "youtu.be") {
      return u.pathname.replace(/^\//, "").split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "shorts" || p === "embed" || p === "live");
      if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchYouTubeMetadata(youtubeUrl, videoId) {
  const fallback = {
    title: `YouTube Video (${videoId})`,
    author_name: "YouTube Creator",
    thumbnail_url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(oembedUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const data = await res.json();
    return {
      title: data.title || fallback.title,
      author_name: data.author_name || fallback.author_name,
      thumbnail_url: data.thumbnail_url || fallback.thumbnail_url,
    };
  } catch {
    return fallback;
  }
}

const HOOK_TEMPLATES = [
  {
    hook: "Opening hook — grabs attention in the first 3 seconds",
    reason: "High curiosity gap and rapid pacing ideal for Shorts retention.",
    engagement: "Very High",
    cta: "Follow for part 2 and drop your thoughts below!",
  },
  {
    hook: "Key insight worth rewatching and saving",
    reason: "Compact educational value density drives saves and shares.",
    engagement: "High",
    cta: "Save this so you never forget it.",
  },
  {
    hook: "High-energy turning point in the story",
    reason: "Emotional shift keeps viewers watching past the 50% mark.",
    engagement: "Very High",
    cta: "Would you have done the same? Comment below!",
  },
  {
    hook: "Quotable takeaway built for social captions",
    reason: "Strong standalone statement resonates across Reels & TikTok.",
    engagement: "High",
    cta: "Send this to someone who needs to hear it.",
  },
  {
    hook: "Surprising moment with strong retention signal",
    reason: "Pattern interrupt early in the clip stops the scroll.",
    engagement: "Very High",
    cta: "Double tap if this surprised you!",
  },
  {
    hook: "Practical step-by-step tip for vertical viewing",
    reason: "Actionable frameworks perform strongly on YouTube Shorts.",
    engagement: "Medium-High",
    cta: "Try this today and tell us how it went!",
  },
  {
    hook: "Debate-starting clip built for comments",
    reason: "Clear viewpoint invites replies and boosts algorithmic reach.",
    engagement: "High",
    cta: "Agree or disagree? Let’s debate in the comments.",
  },
  {
    hook: "Fast-paced highlight recap",
    reason: "Tight jump-cut rhythm maximizes completion rate.",
    engagement: "High",
    cta: "Subscribe for daily high-impact clips!",
  },
];

function buildSubtitlesForClip(clipTitle, duration, language = "English") {
  const isHindi = language.toLowerCase().includes("hindi");
  const lines = isHindi
    ? [
        `आज हम बात कर रहे हैं: ${clipTitle.slice(0, 32)}`,
        "यह सबसे महत्वपूर्ण मोड़ है जो सब कुछ बदल देता है 🔥",
        "ज़्यादातर लोग यहीं सबसे बड़ी गलती करते हैं।",
        "इस क्लिप को सेव करें और अपने दोस्तों के साथ शेयर करें!",
        "ऐसे और वायरल शॉर्ट्स के लिए अभी फ़ॉलो करें ✨",
      ]
    : [
        `Wait — here is the moment everyone missed in ${clipTitle.slice(0, 28)}`,
        "This single insight changes how you look at the whole story 🔥",
        "Most creators skip this step, which kills retention fast.",
        "Keep watching until the end for the biggest takeaway.",
        "Save this clip and follow for more highlights ✨",
      ];

  const step = Math.max(2.5, Number((duration / lines.length).toFixed(2)));
  return lines.map((text, idx) => ({
    id: `sub_${idx + 1}`,
    start: Number((idx * step).toFixed(2)),
    end: Number(Math.min(duration, (idx + 1) * step).toFixed(2)),
    text,
    highlight: idx === 1 ? (isHindi ? "महत्वपूर्ण" : "insight") : idx === 3 ? (isHindi ? "अंत" : "takeaway") : "",
  }));
}

function formatSrtTime(sec) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function formatVttTime(sec) {
  return formatSrtTime(sec).replace(",", ".");
}

function buildSocialPack(clip, job) {
  const topic = clip.title.split("—")[0].trim();
  const hashtags = [
    "#Shorts",
    "#Reels",
    "#ViralClips",
    `#${(job.editing_style || "Creator").replace(/\s+/g, "")}`,
    "#YouTubeShorts",
    "#TikTok",
    "#ContentCreator",
    "#AIEditor",
  ];
  return {
    titles: [
      `${topic} — Nobody Expected This!`,
      `The 1 Moment From "${topic.slice(0, 32)}" You Must See`,
      `Watch This Before You Scroll (${clip.virality_score}/100 Hook)`,
    ],
    description: `${clip.hook}. Selected by ViralClip AI (${job.editing_style || "Cinematic"} style, ${clip.duration_seconds}s ${clip.aspect_ratio}).\n\nOriginal: ${job.title}\n${hashtags.join(" ")}`,
    hashtags,
    opening_hook: clip.hook,
    thumbnail_suggestion: `Bold yellow/white 3-word text: "WAIT FOR IT" over high-contrast frame at ${Math.floor(clip.start_seconds + 3)}s.`,
    cta: clip.cta || "Follow for more viral clips & drop your opinion below!",
    engagement_potential: clip.engagement_potential || "High",
    improvement_tips: [
      "Add a subtle zoom-in at 0:03 to strengthen visual retention.",
      "Keep captions in the center safe zone above platform UI buttons.",
      "Test posting within 1 hour of your audience’s peak activity window.",
    ],
  };
}

async function maybeAnalyzeWithDeepSeek(job, metadata) {
  const apiKey = runtimeSecrets.get("cfg_deepseek") || process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;
  try {
    const prompt = `You are ViralClip AI. Generate exactly ${job.clip_count} short-form viral clip plans as strict JSON array for a video titled "${metadata.title}" by "${metadata.author_name}". Style: ${job.editing_style || "Cinematic"}. Target duration: ${job.duration_seconds}s each. Language: ${job.language || "English"}. Each item must have: title (string), hook (string), reason (string), virality_score (integer 70-96), engagement_potential (string), cta (string). Return ONLY JSON array.`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || "";
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildClips(job, metadata, aiIdeas = null) {
  const count = Math.max(1, Math.min(30, Number(job.clip_count) || 5));
  const dur = Math.max(15, Math.min(180, Number(job.duration_seconds) || 60));
  const stride = Math.max(dur, 75);
  const videoId = job.youtube_id;
  const usingRealAi = Boolean(aiIdeas && aiIdeas.length > 0);

  return Array.from({ length: count }, (_, i) => {
    const start = i * stride;
    const end = start + dur;
    const idea = aiIdeas?.[i];
    const tpl = HOOK_TEMPLATES[i % HOOK_TEMPLATES.length];
    const baseScore = 76 + ((i * 7 + (videoId ? videoId.charCodeAt(0) : 5)) % 20);
    const clipTitle = idea?.title || `${metadata.title} — Clip #${i + 1}`;
    const score = idea?.virality_score
      ? Math.max(50, Math.min(98, Number(idea.virality_score)))
      : Math.min(96, baseScore);

    const clip = {
      id: `${job.id}_clip_${i + 1}`,
      index: i + 1,
      title: clipTitle,
      hook: idea?.hook || tpl.hook,
      reason: idea?.reason || tpl.reason,
      engagement_potential: idea?.engagement_potential || tpl.engagement,
      cta: idea?.cta || tpl.cta,
      start_seconds: start,
      end_seconds: end,
      duration_seconds: dur,
      aspect_ratio: job.aspect_ratio || "9:16",
      subtitle_style: job.subtitle_style || "Karaoke Yellow",
      editing_style: job.editing_style || "Cinematic",
      language: job.language || "English",
      virality_score: score,
      score_note: usingRealAi
        ? "AI-estimated score via DeepSeek (not a guaranteed performance prediction)"
        : "Estimated heuristic score (configure DeepSeek & Whisper API keys in Admin for transcript-based AI scoring)",
      ai_provider: usingRealAi ? "deepseek-chat" : "local-heuristic",
      thumbnail_url: metadata.thumbnail_url || null,
      watch_url: videoId ? `https://www.youtube.com/watch?v=${videoId}&t=${start}s` : null,
      embed_url: videoId ? `https://www.youtube.com/embed/${videoId}?start=${start}&end=${end}&rel=0` : null,
      subtitles: buildSubtitlesForClip(clipTitle, dur, job.language || "English"),
      status: "ready",
    };
    clip.social_pack = buildSocialPack(clip, job);
    return clip;
  });
}

function updateJob(jobId, patch) {
  const db = readDb();
  const job = db.jobs.find((j) => j.id === jobId);
  if (!job) return null;
  Object.assign(job, patch, { updated_at: new Date().toISOString() });
  writeDb(db);
  return job;
}

async function processJobAsync(jobId) {
  try {
    const db = readDb();
    const initial = db.jobs.find((j) => j.id === jobId);
    if (!initial) return;

    updateJob(jobId, {
      status: "fetching_metadata",
      progress: 20,
      stage_message: initial.youtube_id
        ? "Fetching official YouTube metadata via oEmbed…"
        : "Inspecting uploaded video file metadata…",
    });

    let metadata = {
      title: initial.file_name || "Uploaded Video",
      author_name: "Local Upload",
      thumbnail_url: null,
    };

    if (initial.youtube_id) {
      metadata = await fetchYouTubeMetadata(
        `https://www.youtube.com/watch?v=${initial.youtube_id}`,
        initial.youtube_id
      );
    }

    await new Promise((r) => setTimeout(r, 650));
    updateJob(jobId, {
      status: "analyzing",
      progress: 55,
      title: metadata.title,
      author_name: metadata.author_name,
      thumbnail_url: metadata.thumbnail_url,
      stage_message: "Analyzing hooks, pacing, emotional peaks, and scene changes…",
    });

    const aiIdeas = await maybeAnalyzeWithDeepSeek(initial, metadata);

    await new Promise((r) => setTimeout(r, 650));
    updateJob(jobId, {
      status: "generating_clips",
      progress: 85,
      stage_message: `Generating ${initial.clip_count} ${initial.aspect_ratio} clip plans with ${initial.subtitle_style} captions…`,
    });

    await new Promise((r) => setTimeout(r, 500));
    const current = readDb().jobs.find((j) => j.id === jobId);
    if (!current) return;
    const clips = buildClips(current, metadata, aiIdeas);

    const dbAfter = readDb();
    const jobAfter = dbAfter.jobs.find((j) => j.id === jobId);
    if (jobAfter) {
      Object.assign(jobAfter, {
        status: "completed",
        progress: 100,
        ai_provider: aiIdeas ? "deepseek-chat" : "local-heuristic",
        stage_message: `Generated ${clips.length} clip plans successfully.`,
        clips,
        updated_at: new Date().toISOString(),
      });
      if (aiIdeas) {
        const cfg = dbAfter.apiConfigs.find((c) => c.id === "cfg_deepseek");
        if (cfg) {
          cfg.usage_tokens = (cfg.usage_tokens || 0) + clips.length * 450;
          cfg.estimated_cost_usd = Number(((cfg.usage_tokens / 1_000_000) * 0.27).toFixed(4));
        }
      }
      addNotification(
        dbAfter,
        jobAfter.user_id,
        "Clips ready!",
        `${clips.length} viral clip plans are ready for "${metadata.title}".`,
        "success"
      );
      writeDb(dbAfter);
    }
  } catch (err) {
    updateJob(jobId, {
      status: "failed",
      progress: 100,
      error: err instanceof Error ? err.message : "Processing failed",
      stage_message: "Processing failed. Retry from dashboard or admin queue.",
    });
  }
}

function parseAiEditingCommand(instruction, currentState = {}) {
  const text = instruction.toLowerCase();
  const updates = { ...currentState };
  const actions = [];

  if (text.includes("yellow")) {
    updates.subtitle_style = "Karaoke Yellow";
    updates.caption_color = "#FACC15";
    actions.push("Applied animated Karaoke Yellow subtitles");
  } else if (text.includes("purple") || text.includes("neon")) {
    updates.subtitle_style = "Neon Purple";
    updates.caption_color = "#A78BFA";
    actions.push("Applied Neon Purple glowing subtitles");
  } else if (text.includes("white") || text.includes("bold")) {
    updates.subtitle_style = "Bold White";
    updates.caption_color = "#FFFFFF";
    actions.push("Applied Bold White pop-in subtitles");
  }

  if (text.includes("hindi")) {
    updates.language = "Hindi";
    actions.push("Switched captions to Hindi (Devanagari)");
  } else if (text.includes("english")) {
    updates.language = "English";
    actions.push("Switched captions to English");
  }

  if (text.includes("cinematic")) {
    updates.filter = "cinematic";
    updates.music = "Cinematic Rise";
    actions.push("Enabled cinematic color grade & atmospheric music");
  }
  if (text.includes("zoom")) {
    updates.zoom_effect = true;
    actions.push("Enabled dynamic smart zoom-in on key phrases");
  }
  if (text.includes("pause") || text.includes("silence") || text.includes("tight") || text.includes("engaging")) {
    updates.silence_removal = true;
    updates.speed = Math.min(1.5, Math.max(1.05, Number(updates.speed || 1) + 0.05));
    actions.push("Enabled silence/pause removal & tightened jump cuts");
  }
  if (text.includes("funny") || text.includes("sound effect") || text.includes("sfx")) {
    updates.sfx = "Pop + Whoosh + Laugh Stinger";
    updates.emojis = true;
    actions.push("Added funny sound effects & automatic emoji placement");
  }
  if (text.includes("music") || text.includes("background")) {
    updates.music = text.includes("motivat") ? "Epic Motivational Beat" : "Lo-Fi Upbeat Pulse";
    updates.music_volume = 25;
    actions.push(`Added background track: ${updates.music}`);
  }
  if (text.includes("hook")) {
    updates.hook_banner = "WAIT FOR THE ENDING 🔥";
    actions.push("Added bold 3-second opening hook banner");
  }
  if (text.includes("short") || text.includes("reel") || text.includes("tiktok") || text.includes("9:16")) {
    updates.aspect_ratio = "9:16";
    actions.push("Reframed aspect ratio to 9:16 vertical");
  } else if (text.includes("1:1") || text.includes("square")) {
    updates.aspect_ratio = "1:1";
    actions.push("Reframed aspect ratio to 1:1 square");
  } else if (text.includes("16:9") || text.includes("youtube")) {
    updates.aspect_ratio = "16:9";
    actions.push("Reframed aspect ratio to 16:9 landscape");
  }

  const secMatch = text.match(/(\d{2,3})\s*(?:s|sec|second)/);
  if (secMatch) {
    updates.duration_seconds = Math.max(15, Math.min(180, Number(secMatch[1])));
    actions.push(`Trimmed clip target duration to ${updates.duration_seconds}s`);
  }

  if (text.includes("motivat")) {
    updates.editing_style = "Motivational";
    updates.filter = "high-contrast";
    actions.push("Applied Motivational high-contrast editing preset");
  }

  if (actions.length === 0) {
    updates.zoom_effect = true;
    updates.silence_removal = true;
    actions.push("Applied smart pacing polish (dynamic zoom + tight cuts)");
  }

  return {
    reply: `Done! I applied ${actions.length} edit${actions.length > 1 ? "s" : ""} to your preview:\n• ${actions.join("\n• ")}`,
    actions,
    updates,
  };
}

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "http://localhost:3000");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  // Security headers
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function getAuthUser(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) return null;
  const payload = verifyToken(auth.slice(7));
  if (!payload || payload.type !== "access") return null;
  const db = readDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user || user.status === "banned") return null;
  return user;
}

function requireUser(req, res) {
  const user = getAuthUser(req);
  if (!user) {
    sendJson(res, 401, { detail: "Not authenticated." });
    return null;
  }
  if (user.status === "suspended") {
    sendJson(res, 403, { detail: "Your account is currently suspended. Contact support." });
    return null;
  }
  return user;
}

function requireAdmin(req, res) {
  const user = requireUser(req, res);
  if (!user) return null;
  if (user.role !== "super_admin") {
    sendJson(res, 403, { detail: "Forbidden. Administrator privileges required." });
    return null;
  }
  return user;
}

const server = http.createServer(async (req, res) => {
  setCors(req, res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  const reqUrl = new URL(req.url || "/", `http://localhost:${PORT}`);
  const pathname = reqUrl.pathname;
  const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "local";

  try {
    // ── Health ──
    if (req.method === "GET" && pathname === "/health") {
      return sendJson(res, 200, {
        status: "ok",
        service: "viralclip-backend",
        version: "2.0.0",
        mode: "local-node-api",
        deepseek_configured: Boolean(runtimeSecrets.get("cfg_deepseek")),
        whisper_configured: Boolean(runtimeSecrets.get("cfg_whisper")),
      });
    }

    // ── Public Site Config (powers live homepage, pricing, offers, FAQs, maintenance) ──
    if (req.method === "GET" && pathname === "/api/v1/public/config") {
      const db = readDb();
      const now = Date.now();
      const activeOffers = db.offers.filter(
        (o) => o.active && (!o.expires_at || new Date(o.expires_at).getTime() > now)
      );
      return sendJson(res, 200, {
        settings: db.settings,
        plans: db.plans.filter((p) => p.active),
        offers: activeOffers,
      });
    }

    // ── YouTube oEmbed preview endpoint (public, safe URL validation) ──
    if (req.method === "POST" && pathname === "/api/v1/youtube/metadata") {
      const body = await readJsonBody(req);
      const videoId = extractYouTubeId(String(body.url || ""));
      if (!videoId) {
        return sendJson(res, 400, { detail: "Invalid YouTube URL." });
      }
      const meta = await fetchYouTubeMetadata(`https://www.youtube.com/watch?v=${videoId}`, videoId);
      return sendJson(res, 200, {
        video_id: videoId,
        embed_url: `https://www.youtube.com/embed/${videoId}?rel=0`,
        watch_url: `https://www.youtube.com/watch?v=${videoId}`,
        ...meta,
      });
    }

    // ── Auth: Register ──
    if (req.method === "POST" && pathname === "/api/v1/auth/register") {
      const db = readDb();
      if (!db.settings.registration_enabled) {
        return sendJson(res, 403, { detail: "New registrations are currently disabled by the administrator." });
      }
      const body = await readJsonBody(req);
      const email = String(body.email ?? "").trim().toLowerCase();
      const username = body.username ? String(body.username).trim() : "";
      const name = body.name ? String(body.name).trim() : "";
      const password = String(body.password ?? "");

      if (!email || !email.includes("@")) {
        return sendJson(res, 400, { detail: "Please provide a valid email address." });
      }
      if (password.length < 8) {
        return sendJson(res, 400, { detail: "Password must be at least 8 characters." });
      }
      const localPart = email.split("@")[0].toLowerCase();
      if (
        (username && RESERVED_USERNAMES.has(username.toLowerCase())) ||
        RESERVED_USERNAMES.has(localPart) ||
        email === "admin"
      ) {
        return sendJson(res, 400, { detail: "That username is reserved and cannot be registered." });
      }
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return sendJson(res, 409, { detail: "Account already exists. Please log in." });
      }
      if (username && db.users.some((u) => u.username && u.username.toLowerCase() === username.toLowerCase())) {
        return sendJson(res, 409, { detail: "Username is already taken." });
      }

      const freePlan = db.plans.find((p) => p.id === "plan_free") || { name: "Free", credits: 60 };
      const user = {
        id: `usr_${crypto.randomBytes(6).toString("hex")}`,
        email,
        username: username || localPart,
        name: name || username || localPart,
        passwordHash: hashPassword(password),
        role: "user",
        plan: freePlan.name,
        credits: freePlan.credits,
        status: "active",
        email_verified: false,
        two_factor_enabled: false,
        createdAt: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
      };
      db.users.push(user);
      db.creditTransactions.unshift({
        id: `ctx_${crypto.randomBytes(5).toString("hex")}`,
        user_id: user.id,
        amount: freePlan.credits,
        reason: "Welcome plan credits",
        created_at: new Date().toISOString(),
      });
      addNotification(
        db,
        user.id,
        "Welcome to ViralClip AI!",
        `You received ${freePlan.credits} starter AI credits. Check Exclusive Offers for bonus codes.`,
        "success"
      );
      logActivity(db, user, "user.register", user.email, "New account registered");
      writeDb(db);

      return sendJson(res, 201, {
        ...makeTokens(user),
        user: sanitizeUser(user),
      });
    }

    // ── Auth: Login (supports Email OR Username, including special ADMIN account) ──
    if (req.method === "POST" && pathname === "/api/v1/auth/login") {
      if (!checkRateLimit(String(clientIp))) {
        return sendJson(res, 429, { detail: "Too many login attempts. Please wait a minute and try again." });
      }
      const body = await readJsonBody(req);
      const identifier = String(body.identifier ?? body.email ?? body.username ?? "").trim();
      const password = String(body.password ?? "");
      const remember = Boolean(body.remember);

      if (!identifier || !password) {
        return sendJson(res, 400, { detail: "Please enter your email/username and password." });
      }

      const db = readDb();
      const lower = identifier.toLowerCase();
      const user = db.users.find(
        (u) =>
          u.email.toLowerCase() === lower ||
          (u.username && u.username.toLowerCase() === lower)
      );

      if (!user || !verifyPassword(password, user.passwordHash)) {
        db.failedLogins.unshift({
          id: `fl_${crypto.randomBytes(5).toString("hex")}`,
          identifier,
          ip: String(clientIp),
          created_at: new Date().toISOString(),
        });
        if (db.failedLogins.length > 200) db.failedLogins.length = 200;
        writeDb(db);
        return sendJson(res, 401, { detail: "Invalid email/username or password." });
      }

      if (user.status === "banned") {
        return sendJson(res, 403, { detail: "This account has been banned." });
      }
      if (user.status === "suspended") {
        return sendJson(res, 403, { detail: "This account is temporarily suspended." });
      }

      user.last_login_at = new Date().toISOString();
      if (user.role === "super_admin") {
        logActivity(db, user, "admin.login", user.username || user.email, `Logged in from ${clientIp}`);
      }
      writeDb(db);

      return sendJson(res, 200, {
        ...makeTokens(user, remember),
        user: sanitizeUser(user),
        redirect_to: user.role === "super_admin" ? "/admin" : "/dashboard",
      });
    }

    // ── Auth: Forgot / Reset password ──
    if (req.method === "POST" && pathname === "/api/v1/auth/forgot-password") {
      const body = await readJsonBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      const db = readDb();
      const user = db.users.find((u) => u.email.toLowerCase() === email && u.role !== "super_admin");
      let devToken = null;
      if (user) {
        devToken = crypto.randomBytes(16).toString("hex");
        db.passwordResets.push({
          token: devToken,
          user_id: user.id,
          expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
        });
        writeDb(db);
      }
      return sendJson(res, 200, {
        message: "If an account exists for that email, a password reset link has been generated.",
        dev_reset_token: process.env.NODE_ENV === "production" ? undefined : devToken,
      });
    }

    if (req.method === "POST" && pathname === "/api/v1/auth/reset-password") {
      const body = await readJsonBody(req);
      const token = String(body.token || "");
      const newPassword = String(body.new_password || "");
      if (newPassword.length < 8) {
        return sendJson(res, 400, { detail: "New password must be at least 8 characters." });
      }
      const db = readDb();
      const idx = db.passwordResets.findIndex((r) => r.token === token);
      if (idx === -1) return sendJson(res, 400, { detail: "Invalid or expired reset token." });
      const rec = db.passwordResets[idx];
      if (new Date(rec.expires_at).getTime() < Date.now()) {
        db.passwordResets.splice(idx, 1);
        writeDb(db);
        return sendJson(res, 400, { detail: "Reset token expired." });
      }
      const user = db.users.find((u) => u.id === rec.user_id);
      if (!user) return sendJson(res, 404, { detail: "User not found." });
      user.passwordHash = hashPassword(newPassword);
      db.passwordResets.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { message: "Password updated successfully. Please log in." });
    }

    // ── Auth: Refresh & Me & Profile ──
    if (req.method === "POST" && pathname === "/api/v1/auth/refresh") {
      const body = await readJsonBody(req);
      const payload = verifyToken(String(body.refresh_token ?? ""));
      if (!payload || payload.type !== "refresh") {
        return sendJson(res, 401, { detail: "Invalid or expired refresh token." });
      }
      const db = readDb();
      const user = db.users.find((u) => u.id === payload.sub);
      if (!user) return sendJson(res, 401, { detail: "User not found." });
      return sendJson(res, 200, makeTokens(user));
    }

    if (req.method === "GET" && pathname === "/api/v1/auth/me") {
      const user = requireUser(req, res);
      if (!user) return;
      return sendJson(res, 200, sanitizeUser(user));
    }

    if (req.method === "PATCH" && pathname === "/api/v1/auth/profile") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const db = readDb();
      const dbUser = db.users.find((u) => u.id === user.id);
      if (!dbUser) return sendJson(res, 404, { detail: "User not found." });
      if (body.name) dbUser.name = String(body.name).trim().slice(0, 80);
      if (body.new_password) {
        if (String(body.new_password).length < 8 && dbUser.role !== "super_admin") {
          return sendJson(res, 400, { detail: "Password must be at least 8 characters." });
        }
        if (body.current_password && !verifyPassword(String(body.current_password), dbUser.passwordHash)) {
          return sendJson(res, 400, { detail: "Current password is incorrect." });
        }
        dbUser.passwordHash = hashPassword(String(body.new_password));
      }
      if (typeof body.two_factor_enabled === "boolean") {
        dbUser.two_factor_enabled = body.two_factor_enabled;
      }
      writeDb(db);
      return sendJson(res, 200, { user: sanitizeUser(dbUser) });
    }

    // ── Dashboard Overview Summary ──
    if (req.method === "GET" && pathname === "/api/v1/dashboard/summary") {
      const user = requireUser(req, res);
      if (!user) return;
      const db = readDb();
      const myJobs = db.jobs.filter((j) => j.user_id === user.id);
      const myExports = db.exports.filter((e) => e.user_id === user.id);
      const myNotifs = db.notifications.filter((n) => n.user_id === user.id || n.user_id === "all").slice(0, 20);
      const myTx = db.creditTransactions.filter((t) => t.user_id === user.id).slice(0, 20);
      const activeOffers = db.offers.filter((o) => o.active);
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        stats: {
          total_projects: myJobs.length,
          total_clips: myJobs.reduce((acc, j) => acc + (j.clips?.length || 0), 0),
          processing_jobs: myJobs.filter((j) => !["completed", "failed"].includes(j.status)).length,
          completed_exports: myExports.length,
        },
        recent_jobs: myJobs.slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 5),
        offers: activeOffers,
        notifications: myNotifs,
        credit_transactions: myTx,
      });
    }

    // ── Jobs (AI Clip Generator & Projects) ──
    if (req.method === "GET" && pathname === "/api/v1/jobs") {
      const user = requireUser(req, res);
      if (!user) return;
      const db = readDb();
      const jobs = db.jobs
        .filter((j) => j.user_id === user.id || user.role === "super_admin" && reqUrl.searchParams.get("all") === "1")
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      return sendJson(res, 200, { jobs });
    }

    if (req.method === "POST" && pathname === "/api/v1/jobs") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const youtubeUrl = body.youtube_url ? String(body.youtube_url).trim() : "";
      const fileName = body.file_name ? String(body.file_name).trim() : "";

      if (!youtubeUrl && !fileName) {
        return sendJson(res, 400, { detail: "Please provide a YouTube URL or upload a video file." });
      }
      const youtubeId = youtubeUrl ? extractYouTubeId(youtubeUrl) : null;
      if (youtubeUrl && !youtubeId) {
        return sendJson(res, 400, {
          detail: "Invalid YouTube URL. Paste a youtube.com/watch?v=... or youtu.be/... link.",
        });
      }

      const clipCount = Math.max(1, Math.min(30, Number(body.clip_count) || 5));
      const durationSeconds = Math.max(15, Math.min(180, Number(body.duration_seconds) || 60));
      const aspectRatio = String(body.aspect_ratio || "9:16");
      const subtitleStyle = String(body.subtitle_style || "Karaoke Yellow");
      const editingStyle = String(body.editing_style || "Cinematic");
      const language = String(body.language || "English");
      const platform = String(body.platform || "YouTube Shorts");
      const resolution = String(body.resolution || "1080p");
      const creditCost = user.role === "super_admin" ? 0 : Math.min(clipCount, 15);

      const db = readDb();
      const dbUser = db.users.find((u) => u.id === user.id);
      if (user.role !== "super_admin" && dbUser && dbUser.credits < creditCost) {
        return sendJson(res, 402, {
          detail: `Insufficient AI credits (${dbUser.credits} left, ${creditCost} required). Redeem a coupon or upgrade your plan.`,
        });
      }

      if (dbUser && creditCost > 0) {
        dbUser.credits = Math.max(0, dbUser.credits - creditCost);
        db.creditTransactions.unshift({
          id: `ctx_${crypto.randomBytes(5).toString("hex")}`,
          user_id: dbUser.id,
          amount: -creditCost,
          reason: `Generated ${clipCount} clips (${editingStyle})`,
          created_at: new Date().toISOString(),
        });
      }

      const now = new Date().toISOString();
      const job = {
        id: `job_${crypto.randomBytes(6).toString("hex")}`,
        user_id: user.id,
        source_type: youtubeId ? "youtube" : "upload",
        youtube_url: youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : null,
        youtube_id: youtubeId,
        file_name: fileName || null,
        file_size_mb: body.file_size_mb ? Number(body.file_size_mb) : null,
        title: youtubeId ? `YouTube Video (${youtubeId})` : fileName,
        author_name: null,
        thumbnail_url: youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : null,
        clip_count: clipCount,
        duration_seconds: durationSeconds,
        aspect_ratio: aspectRatio,
        subtitle_style: subtitleStyle,
        editing_style: editingStyle,
        language,
        platform,
        resolution,
        music: String(body.music || "Auto Match"),
        custom_instructions: String(body.custom_instructions || ""),
        editing_intensity: String(body.editing_intensity || "Balanced"),
        credits_used: creditCost,
        status: "queued",
        progress: 8,
        stage_message: "Job queued in processing pipeline…",
        clips: [],
        created_at: now,
        updated_at: now,
      };

      db.jobs.push(job);
      if (!youtubeId && fileName) {
        db.mediaLibrary.unshift({
          id: `med_${crypto.randomBytes(5).toString("hex")}`,
          user_id: user.id,
          file_name: fileName,
          file_size_mb: job.file_size_mb || 0,
          mime_type: String(body.mime_type || "video/mp4"),
          job_id: job.id,
          created_at: now,
        });
      }
      writeDb(db);

      setTimeout(() => {
        processJobAsync(job.id);
      }, 150);

      return sendJson(res, 201, { job });
    }

    const jobMatch = pathname.match(/^\/api\/v1\/jobs\/([^/]+)$/);
    if (jobMatch) {
      const user = requireUser(req, res);
      if (!user) return;
      const jobId = jobMatch[1];
      const db = readDb();
      const idx = db.jobs.findIndex(
        (j) => j.id === jobId && (j.user_id === user.id || user.role === "super_admin")
      );
      if (idx === -1) return sendJson(res, 404, { detail: "Job not found." });

      if (req.method === "GET") return sendJson(res, 200, { job: db.jobs[idx] });
      if (req.method === "DELETE") {
        db.jobs.splice(idx, 1);
        writeDb(db);
        res.statusCode = 204;
        return res.end();
      }
    }

    // ── Subtitle Export (.SRT / .VTT) ──
    const subMatch = pathname.match(/^\/api\/v1\/jobs\/([^/]+)\/clips\/([^/]+)\/subtitles$/);
    if (req.method === "GET" && subMatch) {
      const user = requireUser(req, res);
      if (!user) return;
      const [, jobId, clipId] = subMatch;
      const format = (reqUrl.searchParams.get("format") || "srt").toLowerCase();
      const db = readDb();
      const job = db.jobs.find(
        (j) => j.id === jobId && (j.user_id === user.id || user.role === "super_admin")
      );
      if (!job) return sendJson(res, 404, { detail: "Job not found." });
      const clip = job.clips.find((c) => c.id === clipId);
      if (!clip) return sendJson(res, 404, { detail: "Clip not found." });
      const subs = clip.subtitles || buildSubtitlesForClip(clip.title, clip.duration_seconds, clip.language);

      let output = "";
      if (format === "vtt") {
        output = "WEBVTT\n\n" + subs.map((s) => `${formatVttTime(s.start)} --> ${formatVttTime(s.end)}\n${s.text}\n`).join("\n");
        res.setHeader("Content-Type", "text/vtt; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${clip.id}.vtt"`);
      } else {
        output = subs.map((s, i) => `${i + 1}\n${formatSrtTime(s.start)} --> ${formatSrtTime(s.end)}\n${s.text}\n`).join("\n");
        res.setHeader("Content-Type", "application/x-subrip; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${clip.id}.srt"`);
      }
      db.exports.unshift({
        id: `exp_${crypto.randomBytes(5).toString("hex")}`,
        user_id: user.id,
        job_id: job.id,
        clip_id: clip.id,
        clip_title: clip.title,
        format: format.toUpperCase(),
        resolution: job.resolution || "1080p",
        watermarked: user.role !== "super_admin" && user.plan === "Free",
        created_at: new Date().toISOString(),
      });
      writeDb(db);
      res.statusCode = 200;
      return res.end(output);
    }

    // ── Record Export (Clip JSON / Package / Thumbnail) ──
    if (req.method === "POST" && pathname === "/api/v1/exports") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const db = readDb();
      const exp = {
        id: `exp_${crypto.randomBytes(5).toString("hex")}`,
        user_id: user.id,
        job_id: body.job_id || null,
        clip_id: body.clip_id || null,
        clip_title: String(body.clip_title || "Untitled Export"),
        format: String(body.format || "MP4-PLAN").toUpperCase(),
        resolution: String(body.resolution || "1080p"),
        watermarked: user.role !== "super_admin" && user.plan === "Free",
        created_at: new Date().toISOString(),
      };
      db.exports.unshift(exp);
      writeDb(db);
      return sendJson(res, 201, { export: exp });
    }

    if (req.method === "GET" && pathname === "/api/v1/exports") {
      const user = requireUser(req, res);
      if (!user) return;
      const db = readDb();
      return sendJson(res, 200, {
        exports: db.exports.filter((e) => e.user_id === user.id),
      });
    }

    // ── Media Library ──
    if (req.method === "GET" && pathname === "/api/v1/media") {
      const user = requireUser(req, res);
      if (!user) return;
      const db = readDb();
      return sendJson(res, 200, {
        media: db.mediaLibrary.filter((m) => m.user_id === user.id),
      });
    }

    // ── AI Custom Editing Assistant ──
    if (req.method === "POST" && pathname === "/api/v1/editor/assistant") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const instruction = String(body.instruction || "").trim();
      if (!instruction) return sendJson(res, 400, { detail: "Please enter an editing instruction." });
      const result = parseAiEditingCommand(instruction, body.state || {});
      return sendJson(res, 200, result);
    }

    // ── Save / Load Editor Project ──
    if (req.method === "POST" && pathname === "/api/v1/editor/save") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const db = readDb();
      const id = body.id || `ed_${crypto.randomBytes(5).toString("hex")}`;
      const existing = db.editorProjects.find((p) => p.id === id && p.user_id === user.id);
      const record = {
        id,
        user_id: user.id,
        clip_id: body.clip_id || null,
        title: String(body.title || "Untitled Edit"),
        state: body.state || {},
        updated_at: new Date().toISOString(),
      };
      if (existing) Object.assign(existing, record);
      else db.editorProjects.unshift(record);
      writeDb(db);
      return sendJson(res, 200, { project: record });
    }

    // ── Redeem Coupon ──
    if (req.method === "POST" && pathname === "/api/v1/coupons/redeem") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const code = String(body.code || "").trim().toUpperCase();
      if (!code) return sendJson(res, 400, { detail: "Enter a coupon code." });
      const db = readDb();
      const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
      if (!coupon) return sendJson(res, 404, { detail: "Coupon code is invalid or inactive." });
      if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
        return sendJson(res, 400, { detail: "This coupon has expired." });
      }
      if (coupon.max_uses && coupon.uses >= coupon.max_uses) {
        return sendJson(res, 400, { detail: "This coupon has reached its usage limit." });
      }
      const dbUser = db.users.find((u) => u.id === user.id);
      if (!dbUser) return sendJson(res, 404, { detail: "User not found." });

      let message = "";
      if (coupon.type === "credits") {
        dbUser.credits = Number(dbUser.credits || 0) + Number(coupon.value);
        db.creditTransactions.unshift({
          id: `ctx_${crypto.randomBytes(5).toString("hex")}`,
          user_id: dbUser.id,
          amount: Number(coupon.value),
          reason: `Redeemed coupon ${coupon.code}`,
          created_at: new Date().toISOString(),
        });
        message = `Added ${coupon.value} bonus AI credits to your account!`;
      } else if (coupon.type === "premium") {
        dbUser.plan = "Pro";
        dbUser.credits = Math.max(dbUser.credits, 1000);
        message = `Upgraded to Pro plan via coupon ${coupon.code}!`;
      } else {
        message = `Coupon ${coupon.code} (${coupon.type === "percentage" ? `${coupon.value}%` : `$${coupon.value}`} off) is valid! Apply it at checkout.`;
      }
      coupon.uses = (coupon.uses || 0) + 1;
      addNotification(db, dbUser.id, "Coupon applied", message, "success");
      writeDb(db);
      return sendJson(res, 200, {
        message,
        coupon,
        user: sanitizeUser(dbUser),
      });
    }

    // ── Billing Checkout (Test Mode) ──
    if (req.method === "POST" && pathname === "/api/v1/billing/checkout") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const planId = String(body.plan_id || "");
      const couponCode = String(body.coupon_code || "").trim().toUpperCase();
      const db = readDb();
      const plan = db.plans.find((p) => p.id === planId && p.active);
      if (!plan) return sendJson(res, 404, { detail: "Plan not found." });
      const dbUser = db.users.find((u) => u.id === user.id);
      if (!dbUser) return sendJson(res, 404, { detail: "User not found." });

      let price = Number(plan.price_monthly || 0);
      let discount = 0;
      if (couponCode) {
        const cpn = db.coupons.find((c) => c.code.toUpperCase() === couponCode && c.active);
        if (cpn) {
          if (cpn.type === "percentage") discount = (price * Number(cpn.value)) / 100;
          if (cpn.type === "fixed") discount = Number(cpn.value);
          cpn.uses = (cpn.uses || 0) + 1;
        }
      }
      const finalAmount = Math.max(0, Number((price - discount).toFixed(2)));

      if (dbUser.role !== "super_admin") {
        dbUser.plan = plan.name;
        dbUser.credits = Math.max(Number(dbUser.credits || 0), Number(plan.credits));
      }

      const payment = {
        id: `pay_${crypto.randomBytes(5).toString("hex")}`,
        user_id: dbUser.id,
        user_email: dbUser.email,
        plan_id: plan.id,
        plan_name: plan.name,
        amount_usd: dbUser.role === "super_admin" ? 0 : finalAmount,
        coupon_code: couponCode || null,
        mode: "test",
        status: "succeeded",
        created_at: new Date().toISOString(),
      };
      db.payments.unshift(payment);
      db.creditTransactions.unshift({
        id: `ctx_${crypto.randomBytes(5).toString("hex")}`,
        user_id: dbUser.id,
        amount: plan.credits,
        reason: `Plan switched to ${plan.name} (test mode)`,
        created_at: new Date().toISOString(),
      });
      addNotification(db, dbUser.id, "Subscription updated", `You are now on the ${plan.name} plan (test mode).`, "success");
      writeDb(db);
      return sendJson(res, 200, {
        message: `Switched to ${plan.name} plan (development test mode).`,
        payment,
        user: sanitizeUser(dbUser),
      });
    }

    // ── Support Tickets (User) ──
    if (req.method === "GET" && pathname === "/api/v1/tickets") {
      const user = requireUser(req, res);
      if (!user) return;
      const db = readDb();
      return sendJson(res, 200, {
        tickets: db.tickets.filter((t) => t.user_id === user.id || user.role === "super_admin"),
      });
    }

    if (req.method === "POST" && pathname === "/api/v1/tickets") {
      const user = requireUser(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const subject = String(body.subject || "").trim();
      const message = String(body.message || "").trim();
      if (!subject || !message) return sendJson(res, 400, { detail: "Subject and message are required." });
      const db = readDb();
      const ticket = {
        id: `tkt_${crypto.randomBytes(5).toString("hex")}`,
        user_id: user.id,
        user_email: user.email,
        subject,
        message,
        priority: String(body.priority || "normal"),
        status: "open",
        reply: "",
        created_at: new Date().toISOString(),
      };
      db.tickets.unshift(ticket);
      writeDb(db);
      return sendJson(res, 201, { ticket });
    }

    // ════════════════════════════════════════════════════════════════════════
    // PROTECTED ADMIN API (/api/v1/admin/*) — SUPER ADMINISTRATOR ONLY
    // ════════════════════════════════════════════════════════════════════════
    if (pathname.startsWith("/api/v1/admin/")) {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      // Overview Analytics (100% real database stats)
      if (req.method === "GET" && pathname === "/api/v1/admin/overview") {
        const db = readDb();
        const totalUsers = db.users.length;
        const activeUsers = db.users.filter((u) => u.status === "active").length;
        const freeUsers = db.users.filter((u) => u.plan === "Free" && u.role !== "super_admin").length;
        const premiumUsers = db.users.filter((u) => u.plan !== "Free").length;
        const totalClips = db.jobs.reduce((sum, j) => sum + (j.clips?.length || 0), 0);
        const processedVideos = db.jobs.filter((j) => j.status === "completed").length;
        const failedJobs = db.jobs.filter((j) => j.status === "failed").length;
        const queuedJobs = db.jobs.filter((j) => !["completed", "failed"].includes(j.status)).length;
        const totalRevenue = db.payments.reduce((sum, p) => sum + Number(p.amount_usd || 0), 0);
        const todayStr = new Date().toISOString().slice(0, 10);
        const dailyRevenue = db.payments
          .filter((p) => (p.created_at || "").startsWith(todayStr))
          .reduce((sum, p) => sum + Number(p.amount_usd || 0), 0);
        const totalApiCost = db.apiConfigs.reduce((sum, c) => sum + Number(c.estimated_cost_usd || 0), 0);
        const totalCreditsConsumed = db.jobs.reduce((sum, j) => sum + Number(j.credits_used || 0), 0);
        const storageMb = db.mediaLibrary.reduce((sum, m) => sum + Number(m.file_size_mb || 0), 0);

        // Plan distribution for charts
        const planCounts = {};
        for (const u of db.users) {
          planCounts[u.plan] = (planCounts[u.plan] || 0) + 1;
        }
        const planChart = Object.entries(planCounts).map(([name, count]) => ({ name, count }));

        // Jobs by status chart
        const statusCounts = {};
        for (const j of db.jobs) {
          statusCounts[j.status] = (statusCounts[j.status] || 0) + 1;
        }
        const jobStatusChart = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));

        return sendJson(res, 200, {
          stats: {
            total_users: totalUsers,
            active_users: activeUsers,
            free_users: freeUsers,
            premium_users: premiumUsers,
            total_generated_clips: totalClips,
            total_processed_videos: processedVideos,
            total_downloads: db.exports.length,
            total_revenue_usd: Number(totalRevenue.toFixed(2)),
            daily_revenue_usd: Number(dailyRevenue.toFixed(2)),
            monthly_revenue_usd: Number(totalRevenue.toFixed(2)),
            credit_consumption: totalCreditsConsumed,
            api_cost_usd: Number(totalApiCost.toFixed(4)),
            storage_used_mb: Number(storageMb.toFixed(2)),
            queued_jobs: queuedJobs,
            failed_jobs: failedJobs,
            open_tickets: db.tickets.filter((t) => t.status === "open").length,
            failed_logins: db.failedLogins.length,
            uptime_seconds: Math.floor(process.uptime()),
          },
          charts: {
            plans: planChart,
            job_statuses: jobStatusChart,
          },
          recent_logs: db.activityLogs.slice(0, 15),
          recent_failed_logins: db.failedLogins.slice(0, 10),
        });
      }

      // Users list
      if (req.method === "GET" && pathname === "/api/v1/admin/users") {
        const db = readDb();
        return sendJson(res, 200, { users: db.users.map(sanitizeUser) });
      }

      // User actions (suspend/restore/ban/credits/plan/role/delete)
      const adminUserMatch = pathname.match(/^\/api\/v1\/admin\/users\/([^/]+)$/);
      if (adminUserMatch) {
        const targetId = adminUserMatch[1];
        const db = readDb();
        const idx = db.users.findIndex((u) => u.id === targetId);
        if (idx === -1) return sendJson(res, 404, { detail: "User not found." });
        const target = db.users[idx];

        if (req.method === "PATCH") {
          const body = await readJsonBody(req);
          if (body.status && ["active", "suspended", "banned"].includes(body.status)) {
            if (target.role === "super_admin" && body.status !== "active") {
              return sendJson(res, 400, { detail: "Cannot suspend or ban the super administrator." });
            }
            target.status = body.status;
          }
          if (body.plan) target.plan = String(body.plan);
          if (typeof body.credits === "number") target.credits = Math.max(0, Math.floor(body.credits));
          if (typeof body.add_credits === "number") {
            target.credits = Math.max(0, Number(target.credits || 0) + Math.floor(body.add_credits));
            db.creditTransactions.unshift({
              id: `ctx_${crypto.randomBytes(5).toString("hex")}`,
              user_id: target.id,
              amount: Math.floor(body.add_credits),
              reason: `Admin adjustment by ${admin.username || admin.email}`,
              created_at: new Date().toISOString(),
            });
          }
          logActivity(db, admin, "admin.user.update", target.email, JSON.stringify(body));
          writeDb(db);
          return sendJson(res, 200, { user: sanitizeUser(target) });
        }

        if (req.method === "DELETE") {
          if (target.role === "super_admin") {
            return sendJson(res, 400, { detail: "Cannot delete the super administrator account." });
          }
          const email = target.email;
          db.users.splice(idx, 1);
          logActivity(db, admin, "admin.user.delete", email, "Deleted user account");
          writeDb(db);
          return sendJson(res, 200, { message: "User deleted." });
        }
      }

      // All Jobs & Retry Failed
      if (req.method === "GET" && pathname === "/api/v1/admin/jobs") {
        const db = readDb();
        return sendJson(res, 200, { jobs: db.jobs.slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1)) });
      }
      const retryMatch = pathname.match(/^\/api\/v1\/admin\/jobs\/([^/]+)\/retry$/);
      if (req.method === "POST" && retryMatch) {
        const jobId = retryMatch[1];
        const db = readDb();
        const job = db.jobs.find((j) => j.id === jobId);
        if (!job) return sendJson(res, 404, { detail: "Job not found." });
        job.status = "queued";
        job.progress = 10;
        job.error = undefined;
        job.stage_message = "Retrying job from admin queue…";
        logActivity(db, admin, "admin.job.retry", job.id, job.title);
        writeDb(db);
        setTimeout(() => processJobAsync(job.id), 150);
        return sendJson(res, 200, { job });
      }

      // Plans CRUD
      if (req.method === "GET" && pathname === "/api/v1/admin/plans") {
        const db = readDb();
        return sendJson(res, 200, { plans: db.plans });
      }
      const planMatch = pathname.match(/^\/api\/v1\/admin\/plans\/([^/]+)$/);
      if (req.method === "PATCH" && planMatch) {
        const db = readDb();
        const plan = db.plans.find((p) => p.id === planMatch[1]);
        if (!plan) return sendJson(res, 404, { detail: "Plan not found." });
        const body = await readJsonBody(req);
        Object.assign(plan, {
          name: body.name ?? plan.name,
          price_monthly: body.price_monthly !== undefined ? Number(body.price_monthly) : plan.price_monthly,
          credits: body.credits !== undefined ? Number(body.credits) : plan.credits,
          max_resolution: body.max_resolution ?? plan.max_resolution,
          watermark: typeof body.watermark === "boolean" ? body.watermark : plan.watermark,
          active: typeof body.active === "boolean" ? body.active : plan.active,
        });
        logActivity(db, admin, "admin.plan.update", plan.name, `Price $${plan.price_monthly}, credits ${plan.credits}`);
        writeDb(db);
        return sendJson(res, 200, { plan });
      }

      // Coupons CRUD
      if (req.method === "GET" && pathname === "/api/v1/admin/coupons") {
        const db = readDb();
        return sendJson(res, 200, { coupons: db.coupons });
      }
      if (req.method === "POST" && pathname === "/api/v1/admin/coupons") {
        const body = await readJsonBody(req);
        const code = String(body.code || "").trim().toUpperCase();
        if (!code) return sendJson(res, 400, { detail: "Coupon code is required." });
        const db = readDb();
        if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
          return sendJson(res, 409, { detail: "Coupon code already exists." });
        }
        const coupon = {
          id: `cpn_${crypto.randomBytes(5).toString("hex")}`,
          code,
          description: String(body.description || ""),
          type: String(body.type || "percentage"),
          value: Number(body.value || 10),
          max_uses: Number(body.max_uses || 100),
          uses: 0,
          active: true,
          expires_at: body.expires_at || new Date(Date.now() + 30 * 86400_000).toISOString(),
          created_at: new Date().toISOString(),
        };
        db.coupons.unshift(coupon);
        logActivity(db, admin, "admin.coupon.create", code, `${coupon.type}: ${coupon.value}`);
        writeDb(db);
        return sendJson(res, 201, { coupon });
      }
      const couponMatch = pathname.match(/^\/api\/v1\/admin\/coupons\/([^/]+)$/);
      if (couponMatch) {
        const db = readDb();
        const idx = db.coupons.findIndex((c) => c.id === couponMatch[1]);
        if (idx === -1) return sendJson(res, 404, { detail: "Coupon not found." });
        if (req.method === "PATCH") {
          const body = await readJsonBody(req);
          if (typeof body.active === "boolean") db.coupons[idx].active = body.active;
          logActivity(db, admin, "admin.coupon.toggle", db.coupons[idx].code, `active=${db.coupons[idx].active}`);
          writeDb(db);
          return sendJson(res, 200, { coupon: db.coupons[idx] });
        }
        if (req.method === "DELETE") {
          const code = db.coupons[idx].code;
          db.coupons.splice(idx, 1);
          logActivity(db, admin, "admin.coupon.delete", code, "Deleted coupon");
          writeDb(db);
          return sendJson(res, 200, { message: "Coupon deleted." });
        }
      }

      // Exclusive Offers CRUD
      if (req.method === "GET" && pathname === "/api/v1/admin/offers") {
        const db = readDb();
        return sendJson(res, 200, { offers: db.offers });
      }
      if (req.method === "POST" && pathname === "/api/v1/admin/offers") {
        const body = await readJsonBody(req);
        if (!body.title) return sendJson(res, 400, { detail: "Offer title is required." });
        const db = readDb();
        const offer = {
          id: `off_${crypto.randomBytes(5).toString("hex")}`,
          title: String(body.title),
          description: String(body.description || ""),
          badge: String(body.badge || "SPECIAL OFFER"),
          code: String(body.code || "").toUpperCase(),
          type: String(body.type || "percentage"),
          value: Number(body.value || 10),
          target: String(body.target || "all"),
          active: true,
          banner: Boolean(body.banner),
          starts_at: new Date().toISOString(),
          expires_at: body.expires_at || new Date(Date.now() + 14 * 86400_000).toISOString(),
        };
        db.offers.unshift(offer);
        addNotification(db, "all", `New Offer: ${offer.title}`, offer.description, "info");
        logActivity(db, admin, "admin.offer.create", offer.title, offer.code);
        writeDb(db);
        return sendJson(res, 201, { offer });
      }
      const offerMatch = pathname.match(/^\/api\/v1\/admin\/offers\/([^/]+)$/);
      if (offerMatch) {
        const db = readDb();
        const idx = db.offers.findIndex((o) => o.id === offerMatch[1]);
        if (idx === -1) return sendJson(res, 404, { detail: "Offer not found." });
        if (req.method === "PATCH") {
          const body = await readJsonBody(req);
          if (typeof body.active === "boolean") db.offers[idx].active = body.active;
          logActivity(db, admin, "admin.offer.toggle", db.offers[idx].title, `active=${db.offers[idx].active}`);
          writeDb(db);
          return sendJson(res, 200, { offer: db.offers[idx] });
        }
        if (req.method === "DELETE") {
          db.offers.splice(idx, 1);
          writeDb(db);
          return sendJson(res, 200, { message: "Offer deleted." });
        }
      }

      // Website Settings & Customization
      if (req.method === "GET" && pathname === "/api/v1/admin/settings") {
        const db = readDb();
        return sendJson(res, 200, { settings: db.settings });
      }
      if (req.method === "PATCH" && pathname === "/api/v1/admin/settings") {
        const body = await readJsonBody(req);
        const db = readDb();
        db.settings = {
          ...db.settings,
          ...body,
          announcement_banner: {
            ...db.settings.announcement_banner,
            ...(body.announcement_banner || {}),
          },
          features_enabled: {
            ...db.settings.features_enabled,
            ...(body.features_enabled || {}),
          },
          advertisements: {
            ...db.settings.advertisements,
            ...(body.advertisements || {}),
          },
        };
        logActivity(db, admin, "admin.settings.update", "website", `maintenance=${db.settings.maintenance_mode}`);
        writeDb(db);
        return sendJson(res, 200, { settings: db.settings });
      }

      // AI & API Management (never exposes full secrets!)
      if (req.method === "GET" && pathname === "/api/v1/admin/apis") {
        const db = readDb();
        return sendJson(res, 200, { apis: db.apiConfigs });
      }
      const apiMatch = pathname.match(/^\/api\/v1\/admin\/apis\/([^/]+)$/);
      if (req.method === "PATCH" && apiMatch) {
        const db = readDb();
        const cfg = db.apiConfigs.find((c) => c.id === apiMatch[1]);
        if (!cfg) return sendJson(res, 404, { detail: "API configuration not found." });
        const body = await readJsonBody(req);
        if (typeof body.enabled === "boolean") cfg.enabled = body.enabled;
        if (body.model) cfg.model = String(body.model);
        if (body.monthly_budget_usd !== undefined) cfg.monthly_budget_usd = Number(body.monthly_budget_usd);
        if (body.api_key && String(body.api_key).trim()) {
          const rawKey = String(body.api_key).trim();
          runtimeSecrets.set(cfg.id, rawKey);
          cfg.api_key_masked = maskSecret(rawKey);
          cfg.has_key = true;
          cfg.enabled = true;
        }
        logActivity(db, admin, "admin.api.update", cfg.provider, `enabled=${cfg.enabled}, model=${cfg.model}`);
        writeDb(db);
        return sendJson(res, 200, { api: cfg });
      }

      // Broadcast Notification
      if (req.method === "POST" && pathname === "/api/v1/admin/notifications") {
        const body = await readJsonBody(req);
        const db = readDb();
        addNotification(db, body.user_id || "all", String(body.title || "Announcement"), String(body.message || ""), "info");
        logActivity(db, admin, "admin.notification.send", body.user_id || "all", String(body.title || ""));
        writeDb(db);
        return sendJson(res, 201, { message: "Notification sent." });
      }

      // Tickets Management
      if (req.method === "GET" && pathname === "/api/v1/admin/tickets") {
        const db = readDb();
        return sendJson(res, 200, { tickets: db.tickets });
      }
      const ticketMatch = pathname.match(/^\/api\/v1\/admin\/tickets\/([^/]+)$/);
      if (req.method === "PATCH" && ticketMatch) {
        const body = await readJsonBody(req);
        const db = readDb();
        const t = db.tickets.find((x) => x.id === ticketMatch[1]);
        if (!t) return sendJson(res, 404, { detail: "Ticket not found." });
        if (body.status) t.status = String(body.status);
        if (body.reply !== undefined) t.reply = String(body.reply);
        writeDb(db);
        return sendJson(res, 200, { ticket: t });
      }

      // Payments, Activity Logs, Security, Credits
      if (req.method === "GET" && pathname === "/api/v1/admin/payments") {
        const db = readDb();
        return sendJson(res, 200, { payments: db.payments });
      }
      if (req.method === "GET" && pathname === "/api/v1/admin/logs") {
        const db = readDb();
        return sendJson(res, 200, { logs: db.activityLogs, failed_logins: db.failedLogins });
      }
      if (req.method === "GET" && pathname === "/api/v1/admin/credits") {
        const db = readDb();
        return sendJson(res, 200, { transactions: db.creditTransactions });
      }

      // Change Admin Credentials
      if (req.method === "PATCH" && pathname === "/api/v1/admin/credentials") {
        const body = await readJsonBody(req);
        const db = readDb();
        const dbAdmin = db.users.find((u) => u.id === admin.id);
        if (!dbAdmin) return sendJson(res, 404, { detail: "Admin account not found." });
        if (body.new_username && String(body.new_username).trim()) {
          dbAdmin.username = String(body.new_username).trim();
        }
        if (body.new_password && String(body.new_password).length >= 6) {
          dbAdmin.passwordHash = hashPassword(String(body.new_password));
        }
        logActivity(db, admin, "admin.credentials.update", dbAdmin.username, "Updated administrator credentials");
        writeDb(db);
        return sendJson(res, 200, { user: sanitizeUser(dbAdmin), message: "Admin credentials updated." });
      }

      return sendJson(res, 404, { detail: "Admin endpoint not found." });
    }

    return sendJson(res, 404, { detail: "Not found" });
  } catch (err) {
    return sendJson(res, 500, {
      detail: err instanceof Error ? err.message : "Internal server error",
    });
  }
});

ensureDb();
server.listen(PORT, () => {
  console.log(`ViralClip AI backend listening on http://localhost:${PORT}`);
});
