-- ViralClip AI — Complete PostgreSQL / Supabase Production Schema
-- Run this in Supabase SQL Editor or PostgreSQL 15+ when deploying to production.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  username text unique,
  name text,
  password_hash text not null,
  role text not null default 'user' check (role in ('user', 'super_admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'banned')),
  email_verified boolean not null default false,
  two_factor_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists public.user_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  avatar_url text,
  preferred_language text default 'English',
  preferred_platform text default 'YouTube Shorts',
  bio text,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  role_name text not null default 'super_admin',
  permissions jsonb not null default '["*"]'::jsonb,
  granted_at timestamptz not null default now()
);

create table if not exists public.subscription_plans (
  id text primary key,
  name text not null,
  price_monthly numeric(10,2) not null default 0,
  price_yearly numeric(10,2) not null default 0,
  credits integer not null default 60,
  max_clips_per_job integer not null default 5,
  max_resolution text not null default '720p',
  watermark boolean not null default true,
  priority_processing boolean not null default false,
  features jsonb not null default '[]'::jsonb,
  active boolean not null default true
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  status text not null default 'active',
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_start timestamptz default now(),
  current_period_end timestamptz
);

create table if not exists public.ai_credits (
  user_id uuid primary key references public.users(id) on delete cascade,
  balance integer not null default 60,
  unlimited boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  source_type text not null check (source_type in ('youtube', 'upload')),
  youtube_url text,
  youtube_id text,
  thumbnail_url text,
  status text not null default 'queued',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.uploaded_videos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  user_id uuid not null references public.users(id) on delete cascade,
  file_name text not null,
  mime_type text,
  file_size_bytes bigint,
  storage_path text not null,
  duration_seconds integer,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  status text not null default 'queued',
  progress integer not null default 0,
  stage_message text,
  clip_count integer not null default 5,
  duration_seconds integer not null default 60,
  aspect_ratio text not null default '9:16',
  subtitle_style text not null default 'Karaoke Yellow',
  editing_style text not null default 'Cinematic',
  language text not null default 'English',
  credits_used integer not null default 0,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.generated_clips (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.ai_processing_jobs(id) on delete cascade,
  title text not null,
  hook text,
  reason text,
  start_seconds integer not null,
  end_seconds integer not null,
  duration_seconds integer not null,
  virality_score integer check (virality_score between 0 and 100),
  engagement_potential text,
  social_pack jsonb default '{}'::jsonb,
  storage_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.subtitles (
  id uuid primary key default gen_random_uuid(),
  clip_id uuid not null references public.generated_clips(id) on delete cascade,
  language text not null default 'English',
  segments jsonb not null default '[]'::jsonb,
  style_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.video_editing_instructions (
  id uuid primary key default gen_random_uuid(),
  clip_id uuid references public.generated_clips(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  instruction text not null,
  applied_actions jsonb not null default '[]'::jsonb,
  state_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.export_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  clip_id uuid references public.generated_clips(id) on delete set null,
  format text not null,
  resolution text not null default '1080p',
  watermarked boolean not null default false,
  download_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_id text references public.subscription_plans(id),
  amount_usd numeric(10,2) not null,
  coupon_code text,
  provider text not null default 'stripe',
  status text not null default 'succeeded',
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text,
  type text not null check (type in ('percentage', 'fixed', 'credits', 'premium')),
  value numeric(10,2) not null,
  max_uses integer not null default 100,
  uses integer not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.exclusive_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  badge text,
  coupon_code text,
  target text not null default 'all',
  banner boolean not null default false,
  active boolean not null default true,
  starts_at timestamptz default now(),
  expires_at timestamptz
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.website_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.api_configurations (
  id text primary key,
  provider text not null,
  model text not null,
  enabled boolean not null default false,
  monthly_budget_usd numeric(10,2) not null default 0,
  usage_tokens bigint not null default 0,
  estimated_cost_usd numeric(10,4) not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  subject text not null,
  message text not null,
  priority text not null default 'normal',
  status text not null default 'open',
  admin_reply text,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users(id) on delete set null,
  actor_name text not null,
  action text not null,
  target text,
  details text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_projects_user on public.projects(user_id);
create index if not exists idx_jobs_user on public.ai_processing_jobs(user_id);
create index if not exists idx_jobs_status on public.ai_processing_jobs(status);
create index if not exists idx_clips_job on public.generated_clips(job_id);
create index if not exists idx_exports_user on public.export_history(user_id);
create index if not exists idx_credit_tx_user on public.credit_transactions(user_id);
create index if not exists idx_tickets_user on public.support_tickets(user_id);
create index if not exists idx_logs_created on public.admin_activity_logs(created_at desc);

-- Enable Row Level Security (configure policies for Supabase Auth in production)
alter table public.projects enable row level security;
alter table public.uploaded_videos enable row level security;
alter table public.ai_processing_jobs enable row level security;
alter table public.export_history enable row level security;
alter table public.support_tickets enable row level security;
