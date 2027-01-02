/**
 * freemiumGates.ts — Unified Server-Verified Freemium Quota & PRO Gate Engine
 *
 * Keeps core daily tracking free forever (meal logs, water, basic macros, 3 recipes,
 * today's meal plan preview, 2 weekly AI plate scans, 2 daily Sarah voice Qs) while
 * creating high-intent, honest PRO upgrade moments for clinical AI superpowers.
 */

import { getSubscriptionStatus } from "./payment";

export const FREE_WEEKLY_AI_SCANS = 2;
export const FREE_UNLOCKED_RECIPES = 3;
export const FREE_WEEKLY_AI_RECIPES = 1;
export const FREE_DAILY_VOICE_QUESTIONS = 2;

const PAID_TIERS = new Set(["pro", "family", "enterprise"]);
export const FOUNDER_EMAILS = new Set(["ogbansmart4u@gmail.com"]);

/**
 * Checks whether the signed-in email belongs to the MealOptimiza founder.
 */
export function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return FOUNDER_EMAILS.has(email.trim().toLowerCase());
}

/**
 * Checks whether the current user has an active, server-verified PRO/Family/Enterprise tier.
 */
export function isVerifiedPro(
  profile?: { isPro?: boolean; plan?: string | null; email?: string | null } | null,
  userId?: string | null
): boolean {
  if (isFounderEmail(profile?.email)) {
    return true;
  }
  if (profile?.isPro && profile?.plan && PAID_TIERS.has(profile.plan)) {
    return true;
  }
  const cached = getSubscriptionStatus(userId || undefined);
  return Boolean(cached.isPro && cached.verifiedByServer);
}

/**
 * Returns an ISO week identifier (e.g. "2027-W01") so weekly free allowances reset every Monday.
 */
export function getIsoWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function readWeeklyCount(storageKey: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (parsed?.week === getIsoWeekKey() && typeof parsed?.count === "number") {
      return Math.max(0, parsed.count);
    }
  } catch {
    /* ignore storage errors */
  }
  return 0;
}

function incrementWeeklyCount(storageKey: string): number {
  if (typeof window === "undefined") return 0;
  const week = getIsoWeekKey();
  const next = readWeeklyCount(storageKey) + 1;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ week, count: next }));
  } catch {
    /* ignore storage errors */
  }
  return next;
}

function scopedKey(prefix: string, userId?: string | null): string {
  return `${prefix}_${userId || "anon"}`;
}

// ============================================================================
// 1. AI AFRICAN PLATE SCANNER QUOTA (2 free scans/week; unlimited on PRO)
// ============================================================================
export function getWeeklyAiScanUsage(userId?: string | null): {
  used: number;
  limit: number;
  remaining: number;
} {
  const used = readWeeklyCount(scopedKey("mo_weekly_ai_scans", userId));
  return {
    used,
    limit: FREE_WEEKLY_AI_SCANS,
    remaining: Math.max(0, FREE_WEEKLY_AI_SCANS - used),
  };
}

export function canUseAiPlateScan(
  isPro: boolean,
  userId?: string | null
): { allowed: boolean; remaining: number; limit: number } {
  if (isPro) {
    return { allowed: true, remaining: 9999, limit: 9999 };
  }
  const usage = getWeeklyAiScanUsage(userId);
  return {
    allowed: usage.used < FREE_WEEKLY_AI_SCANS,
    remaining: usage.remaining,
    limit: FREE_WEEKLY_AI_SCANS,
  };
}

export function recordAiPlateScan(userId?: string | null): {
  used: number;
  remaining: number;
  limit: number;
} {
  const used = incrementWeeklyCount(scopedKey("mo_weekly_ai_scans", userId));
  return {
    used,
    remaining: Math.max(0, FREE_WEEKLY_AI_SCANS - used),
    limit: FREE_WEEKLY_AI_SCANS,
  };
}

// ============================================================================
// 2. AI CULTURAL CHEF RECIPE GENERATOR (1 free / week; unlimited on PRO)
// ============================================================================
export function getWeeklyAiRecipeUsage(userId?: string | null): {
  used: number;
  limit: number;
  remaining: number;
} {
  const used = readWeeklyCount(scopedKey("mo_weekly_ai_recipes", userId));
  return {
    used,
    limit: FREE_WEEKLY_AI_RECIPES,
    remaining: Math.max(0, FREE_WEEKLY_AI_RECIPES - used),
  };
}

export function canGenerateAiRecipe(
  isPro: boolean,
  userId?: string | null
): { allowed: boolean; remaining: number; limit: number } {
  if (isPro) {
    return { allowed: true, remaining: 9999, limit: 9999 };
  }
  const usage = getWeeklyAiRecipeUsage(userId);
  return {
    allowed: usage.used < FREE_WEEKLY_AI_RECIPES,
    remaining: usage.remaining,
    limit: FREE_WEEKLY_AI_RECIPES,
  };
}

export function recordAiRecipeGeneration(userId?: string | null): {
  used: number;
  remaining: number;
  limit: number;
} {
  const used = incrementWeeklyCount(scopedKey("mo_weekly_ai_recipes", userId));
  return {
    used,
    remaining: Math.max(0, FREE_WEEKLY_AI_RECIPES - used),
    limit: FREE_WEEKLY_AI_RECIPES,
  };
}

// ============================================================================
// 3. CULTURAL MASTER RECIPES (First 3 free; remaining 11 PRO-locked)
// ============================================================================
export function isRecipeUnlockedForUser(
  masterIndex: number,
  isCustom: boolean,
  isPro: boolean
): boolean {
  if (isPro || isCustom) return true;
  return masterIndex >= 0 && masterIndex < FREE_UNLOCKED_RECIPES;
}

// ============================================================================
// 4. 7-DAY MEAL PLANNER (Today + Day 1 free preview; full 7 days + export PRO)
// ============================================================================
export function isPlanDayUnlockedForUser(
  dayIndex: number,
  todayDayIndex: number,
  isPro: boolean
): boolean {
  if (isPro) return true;
  return dayIndex === todayDayIndex || dayIndex === 1;
}
