# ViralClip AI

Full-stack AI-powered SaaS platform that transforms long videos into short-form clips for YouTube Shorts, Instagram Reels, TikTok, and Facebook Reels.

> **Note:** Existing unrelated root files in this workspace (`assets/`, `src/`, `supabase/`, `App.tsx`, etc.) were left untouched. ViralClip AI lives inside `frontend/`, `backend/`, and `database/`.

## Quick Start (Local Development)

### 1. Start the Backend API (`http://localhost:8000`)
```bash
cd backend
npm start
```

### 2. Start the Frontend (`http://localhost:3000`)
```bash
cd frontend
npm run dev
```

*(On Windows PowerShell with restricted script execution policy, use `npm.cmd start` and `npm.cmd run dev`.)*

## Local Development Accounts

- **Regular Demo User:** `demo@example.com` / `password123` (or register any new account)
- **Super Administrator:** Log in via the same `/login` page using username **`ADMIN`** and password **`9801`**. It authenticates via the backend (`crypto.scryptSync` hashed password in `backend/data/db.json`) and automatically redirects to **`/admin`**.
  - **Security Warning:** Change the admin username/password and enable 2FA before any public deployment.

## Architecture & What Runs Locally vs. External Infrastructure

### Working out of the box locally
- Next.js 14 + React + TypeScript + Tailwind CSS + Framer Motion + Lucide React + Recharts frontend
- Zero-dependency Node.js backend (`backend/server.mjs`) with persistent JSON database (`backend/data/db.json`)
- Secure `scrypt` password hashing, HS256 JWT auth, rate limiting, RBAC, reserved `ADMIN` username protection, admin activity logs, failed login tracking
- Live YouTube oEmbed metadata fetching & embedded player previews
- AI Viral Clip Generator (uses **DeepSeek API** when `DEEPSEEK_API_KEY` is set; clearly labeled local heuristic mode otherwise)
- Real `.SRT` and `.VTT` subtitle downloads (English & Hindi Devanagari)
- Interactive Professional Video Editor + AI Custom Editing Assistant chat
- Canvas-powered AI Thumbnail Generator with real PNG & JPG downloads
- AI Social Media Assistant (titles, SEO descriptions, hashtags, hooks, CTAs, tips)
- Subscription plans, AI credit deduction/ledger, coupon redemption, test-mode checkout
- Complete protected Super Admin Dashboard (`/admin`): real DB analytics, user management, job queue retry, AI/API config (masked secrets), live plans/coupons/offers/website customization, notifications, support tickets, logs, maintenance mode, and credential updates

### Requires External API Keys / Infrastructure for Full Production Media Processing
- **PostgreSQL / Supabase:** Complete schema provided in `database/schema.sql`.
- **DeepSeek API (`DEEPSEEK_API_KEY`):** Enables real LLM transcript analysis & clip selection.
- **OpenAI Whisper (`OPENAI_API_KEY`) or local Whisper + Python:** Enables real speech-to-text transcription.
- **FFmpeg + Redis + Celery / Docker workers:** Required for server-side MP4 video transcoding, silence cutting, face-tracking reframing, and ZIP bundling (not installed on this local machine).
- **Google OAuth (Supabase Auth) & Stripe/Razorpay live keys:** Required for production social login and real payments.

## Environment Configuration
Copy `.env.example` to configure backend environment variables and `frontend/.env.local` for `NEXT_PUBLIC_API_URL`.

## Docker
A starter `docker-compose.yml` and `frontend/Dockerfile` are included at the project root.
