-- ============================================================================
-- MealOptimiza Production Security & Billing Migration
-- 1. Authoritative server-owned `public.subscriptions` table
-- 2. Strict Row-Level Security (RLS) preventing client-side PRO self-escalation
-- 3. Idempotent RLS enforcement across health & biometric tables
-- ============================================================================

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('free', 'pro', 'family', 'enterprise')),
  status text not null check (status in ('active', 'past_due', 'canceled', 'expired')),
  provider text not null check (provider in ('stripe', 'paystack', 'apple_iap', 'google_play', 'manual')),
  provider_customer_id text,
  provider_subscription_id text,
  provider_reference text unique,
  currency text default 'USD',
  amount_paid numeric(12, 2) default 0,
  activated_at timestamptz not null default now(),
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create index if not exists idx_subscriptions_user_status
  on public.subscriptions (user_id, status, expires_at desc);

alter table public.subscriptions enable row level security;

-- Authenticated users may ONLY read their own subscription rows.
-- INSERT / UPDATE / DELETE are intentionally omitted so ONLY verified server
-- webhooks using SUPABASE_SERVICE_ROLE_KEY can grant or modify entitlements.
drop policy if exists "Users can read own subscription" on public.subscriptions;
create policy "Users can read own subscription"
  on public.subscriptions
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Helper RPC / SQL check for Edge Functions & policies
create or replace function public.is_active_pro(target_user_id uuid)
returns boolean
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = target_user_id
      and s.status = 'active'
      and s.plan in ('pro', 'family', 'enterprise')
      and (s.expires_at is null or s.expires_at > now())
  );
$$ language sql stable security definer set search_path = public;

-- ============================================================================
-- Idempotent RLS Hardening for Existing Personal Health Record (PHR) Tables
-- ============================================================================
do language plpgsql $$
declare
  tbl text;
begin
  foreach tbl in array array['profiles', 'meal_logs', 'hydration_logs', 'biomarkers', 'medications']
  loop
    if to_regclass('public.' || tbl) is not null then
      execute format('alter table public.%I enable row level security;', tbl);
    end if;
  end loop;
end $$;
