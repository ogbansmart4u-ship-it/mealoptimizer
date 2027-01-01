import { supabase, getAccessToken } from "./supabase";
import { projectId } from "/utils/supabase/info";

/**
 * STRIPE SUBSCRIPTION PAYMENT LINKS CONFIGURATION
 * Only active when LIVE Stripe Payment Links (non-test) are configured via Vercel env vars.
 * When unset, all currencies (NGN, USD, GBP) route seamlessly to Paystack Live (accepting international Visa, Mastercard & Apple Pay).
 */
export const STRIPE_PAYMENT_LINKS = {
  pro: {
    monthly: (import.meta as any).env?.VITE_STRIPE_PRO_MONTHLY_URL || "",
    annual: (import.meta as any).env?.VITE_STRIPE_PRO_ANNUAL_URL || "",
  },
  family: {
    monthly: (import.meta as any).env?.VITE_STRIPE_FAMILY_MONTHLY_URL || "",
    annual: (import.meta as any).env?.VITE_STRIPE_FAMILY_ANNUAL_URL || "",
  },
  enterprise: {
    monthly: (import.meta as any).env?.VITE_STRIPE_ENTERPRISE_MONTHLY_URL || "",
    annual: (import.meta as any).env?.VITE_STRIPE_ENTERPRISE_ANNUAL_URL || "",
  },
};

export function isPaymentSandboxMode(): boolean {
  const paystackKey = (import.meta as any).env?.VITE_PAYSTACK_PUBLIC_KEY || "";
  return !paystackKey.startsWith("pk_live_");
}

function isPaidTier(plan?: string | null): plan is Exclude<PlanTier, "free"> {
  return plan === "pro" || plan === "family" || plan === "enterprise";
}

function isNotExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return true;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return false;
  return parsed > Date.now();
}

/**
 * payment.ts - Multi-Currency Payment Architecture & Server-Verified Entitlements
 * Supports Paystack (NGN / GHS) and Stripe (USD / GBP) with Supabase server verification.
 */

export type CurrencyCode = "USD" | "GBP" | "NGN";
export type BillingCycle = "monthly" | "annual";
export type PlanTier = "free" | "pro" | "family" | "enterprise";

export interface PlanPricing {
  id: PlanTier;
  name: string;
  badge?: string;
  description: string;
  prices: {
    USD: { monthly: number; annual: number; symbol: string };
    GBP: { monthly: number; annual: number; symbol: string };
    NGN: { monthly: number; annual: number; symbol: string };
  };
  features: string[];
  cta: string;
  popular?: boolean;
}

export const SUBSCRIPTION_PLANS: PlanPricing[] = [
  {
    id: "free",
    name: "Starter",
    description: "Essential daily food & hydration tracking",
    prices: {
      USD: { monthly: 0, annual: 0, symbol: "$" },
      GBP: { monthly: 0, annual: 0, symbol: "£" },
      NGN: { monthly: 0, annual: 0, symbol: "₦" },
    },
    features: [
      "3 meal logs per day",
      "Standard African food & soup database",
      "Daily hydration & water tracker",
      "Basic weight & blood pressure logs",
    ],
    cta: "Continue Free",
  },
  {
    id: "pro",
    name: "MealOptimiza PRO",
    badge: "Personal Health Shield",
    popular: true,
    description: "Eat your favorite cultural foods while keeping blood sugar, BP, and weight under complete control.",
    prices: {
      USD: { monthly: 9.99, annual: 79, symbol: "$" },
      GBP: { monthly: 7.99, annual: 65, symbol: "£" },
      NGN: { monthly: 4500, annual: 39000, symbol: "₦" },
    },
    features: [
      "Unlimited AI Camera Food Scans (Instant carbs, calories & glycemic impact)",
      "WhatsApp Food Logger (Snap photos or voice in English & Pidgin)",
      "'Fix My Plate' Cultural Swaps (Keep swallows & stews without spikes)",
      "1-Tap Doctor Visit PDF Dossiers (14-day A1c & glucose trends)",
      "Smartwatch & Sensor Live Sync (Dexcom, Libre & Apple Health)",
      "Diaspora vs. Local Ingredient Swaps (UK/US vs. West Africa markets)",
    ],
    cta: "Start My Metabolic Care",
  },
  {
    id: "family",
    name: "Diaspora Parent Care",
    badge: "Peace of Mind for Parents",
    description: "Look after your parents back home. They log meals on WhatsApp; you receive instant spike alerts abroad.",
    prices: {
      USD: { monthly: 29, annual: 249, symbol: "$" },
      GBP: { monthly: 22, annual: 199, symbol: "£" },
      NGN: { monthly: 14000, annual: 120000, symbol: "₦" },
    },
    features: [
      "Full PRO access for up to 3 family members",
      "Elderly parents log meals via WhatsApp (Zero tech learning required)",
      "Instant alerts sent to children abroad when blood sugar spikes",
      "Weekly Clinical Doctor PDF summaries emailed directly to you",
      "Priority Clinical Dietitian consultation for your parents",
    ],
    cta: "Protect My Parents",
  },
  {
    id: "enterprise",
    name: "Clinic & Provider Hub 🏥",
    badge: "B2B Enterprise",
    description: "For Endocrinologists, Dietitians, Clinics & HMO Networks",
    prices: {
      USD: { monthly: 99, annual: 890, symbol: "$" },
      GBP: { monthly: 79, annual: 699, symbol: "£" },
      NGN: { monthly: 65000, annual: 590000, symbol: "₦" },
    },
    features: [
      "Full Access to B2B Clinician & Multi-Patient Dashboard",
      "Unlimited Patient Glycemic & Potassium/Sodium Risk Roster",
      "HMO Provider Integrations (AXA, Hygeia, Reliance, Bupa)",
      "Automated 14-Day & 30-Day Certified Doctor PDF Dossiers",
      "WhatsApp Physician Patient Feedback Dispatcher",
      "Custom Clinic Branding & Dedicated Account Dietitian",
    ],
    cta: "Unlock Enterprise Clinic Hub",
  },
];

export interface VerifiedSubscription {
  isPro: boolean;
  plan: PlanTier;
  expiresAt?: string;
  verifiedByServer?: boolean;
}

/**
 * Synchronous read-through cache for immediate UI render.
 * Enforces expiry checks and purges legacy insecure `mealoptimizer_pro_unlocked` keys.
 * Authoritative entitlement MUST come from `fetchVerifiedSubscription(userId)`.
 */
export function getSubscriptionStatus(userId?: string): VerifiedSubscription {
  try {
    // Purge legacy insecure client-side unlock bypass flag if present
    localStorage.removeItem("mealoptimizer_pro_unlocked");

    const readCached = (raw: string | null): VerifiedSubscription | null => {
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const plan: PlanTier = isPaidTier(parsed?.plan) ? parsed.plan : "free";
      const expiresAt: string | undefined = parsed?.expiresAt || parsed?.subscriptionExpiresAt;
      const active = isPaidTier(plan) && isNotExpired(expiresAt) && parsed?.verifiedByServer === true;
      return {
        isPro: active,
        plan: active ? plan : "free",
        expiresAt: active ? expiresAt : undefined,
        verifiedByServer: Boolean(parsed?.verifiedByServer),
      };
    };

    if (userId && userId !== "guest-user") {
      const userHit = readCached(localStorage.getItem(`user_subscription_status_${userId}`));
      if (userHit) return userHit;
    }

    const globalHit = readCached(localStorage.getItem("user_subscription_status"));
    if (globalHit) return globalHit;
  } catch {
    /* fallback to free */
  }
  return { isPro: false, plan: "free", verifiedByServer: false };
}

/**
 * Authoritative server-side entitlement check against Supabase `public.subscriptions`.
 * Client-side localStorage can NEVER elevate a free or expired account to PRO.
 */
export async function fetchVerifiedSubscription(userId?: string): Promise<VerifiedSubscription> {
  if (!userId || userId === "guest-user") {
    return { isPro: false, plan: "free", verifiedByServer: true };
  }

  try {
    const { data, error } = await supabase
      .from("subscriptions")
      .select("plan, status, expires_at")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      // Table may not be migrated yet — fall back gracefully without granting unverified PRO
      return getSubscriptionStatus(userId);
    }

    if (data && isPaidTier(data.plan) && isNotExpired(data.expires_at)) {
      const verified: VerifiedSubscription = {
        isPro: true,
        plan: data.plan,
        expiresAt: data.expires_at || undefined,
        verifiedByServer: true,
      };
      cacheVerifiedSubscription(verified, userId);
      return verified;
    }

    // Server confirmed no active subscription -> lock local cache to free
    const freeState: VerifiedSubscription = { isPro: false, plan: "free", verifiedByServer: true };
    cacheVerifiedSubscription(freeState, userId);
    return freeState;
  } catch {
    return getSubscriptionStatus(userId);
  }
}

/**
 * Stores a server-verified subscription snapshot in read-through cache.
 */
function cacheVerifiedSubscription(sub: VerifiedSubscription, userId?: string): void {
  const data = {
    plan: sub.plan,
    isPro: sub.isPro,
    expiresAt: sub.expiresAt,
    verifiedByServer: Boolean(sub.verifiedByServer),
    syncedAt: new Date().toISOString(),
  };
  try {
    localStorage.removeItem("mealoptimizer_pro_unlocked");
    localStorage.setItem("user_subscription_status", JSON.stringify(data));
    if (userId && userId !== "guest-user") {
      localStorage.setItem(`user_subscription_status_${userId}`, JSON.stringify(data));
    }
  } catch {
    /* ignore */
  }
}

/**
 * Updates cached subscription state (used after server verification or native IAP receipt check).
 */
export function setSubscriptionStatus(
  plan: PlanTier,
  durationMonths = 1,
  userId?: string,
  verifiedByServer = false
): void {
  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + durationMonths);
  const sub: VerifiedSubscription = {
    plan: verifiedByServer && isPaidTier(plan) ? plan : "free",
    isPro: verifiedByServer && isPaidTier(plan),
    expiresAt: verifiedByServer && isPaidTier(plan) ? expiry.toISOString() : undefined,
    verifiedByServer,
  };
  cacheVerifiedSubscription(sub, userId);
}

/**
 * Syncs subscription from the user's backend profile into local read-through cache.
 */
export function syncSubscriptionFromProfile(profile: any, userId?: string): boolean {
  if (!profile) return false;
  const plan: PlanTier = isPaidTier(profile.plan) ? profile.plan : "free";
  const expiresAt = profile.subscriptionExpiresAt || profile.subscription_expires_at;
  const isPro = isPaidTier(plan) && isNotExpired(expiresAt) && Boolean(profile.isPro || isPaidTier(profile.plan));
  cacheVerifiedSubscription(
    {
      isPro,
      plan: isPro ? plan : "free",
      expiresAt: isPro ? expiresAt : undefined,
      verifiedByServer: true,
    },
    userId || profile.id
  );
  return isPro;
}

/**
 * Server-to-server Paystack reference verification via Supabase Edge Function.
 */
export async function verifyPaystackTransaction(
  reference: string,
  plan: PlanTier,
  cycle: BillingCycle
): Promise<VerifiedSubscription> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Please sign in to verify your payment.");
  }

  const verifyUrl = `https://${projectId}.supabase.co/functions/v1/billing-webhook?action=verify-paystack`;
  const resp = await fetch(verifyUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ reference, plan, cycle }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(errText || "Server payment verification failed. Please contact support with your receipt.");
  }

  const result = await resp.json();
  const verified: VerifiedSubscription = {
    isPro: Boolean(result?.isPro && isPaidTier(result?.plan)),
    plan: isPaidTier(result?.plan) ? result.plan : "free",
    expiresAt: result?.expiresAt,
    verifiedByServer: true,
  };
  cacheVerifiedSubscription(verified, result?.userId);
  return verified;
}

/**
 * Helper to dynamically load Paystack Inline JS
 */
function loadPaystackScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).PaystackPop) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Initiates payment via Paystack Pop (NGN/GHS) or Stripe Session (USD/GBP).
 * Enforces authenticated user identity and server-side receipt verification.
 */
export async function processPayment({
  plan,
  currency,
  cycle,
  userEmail = "",
  userId,
  onSuccess,
  onCancel,
  onError,
}: {
  plan: PlanTier;
  currency: CurrencyCode;
  cycle: BillingCycle;
  userEmail?: string;
  userId?: string;
  onSuccess: () => void;
  onCancel?: () => void;
  onError?: (err: Error) => void;
}): Promise<void> {
  const targetPlan = SUBSCRIPTION_PLANS.find((p) => p.id === plan);
  if (!targetPlan || plan === "free") return;

  // Prevent orphaned payments on guest/anonymous sessions
  if (!userId || userId === "guest-user" || userId === "anonymous") {
    const authErr = new Error("AUTH_REQUIRED: Please sign in or create a free account before upgrading so your plan stays synced.");
    onError?.(authErr);
    throw authErr;
  }

  const price = targetPlan.prices[currency][cycle];
  const paystackKey =
    (import.meta as any).env?.VITE_PAYSTACK_PUBLIC_KEY ||
    "pk_test_ee87c46323a030f22ed20933cb3de9a077978f64";
  const paystackUsdEnabled =
    String((import.meta as any).env?.VITE_PAYSTACK_USD_ENABLED || "").toLowerCase() === "true";

  // =========================================================================
  // 1. LIVE STRIPE SUBSCRIPTION CHECKOUT (Optional — only when LIVE Stripe URLs are configured)
  // =========================================================================
  if (currency === "USD" || currency === "GBP") {
    const planLinks = STRIPE_PAYMENT_LINKS[plan as "pro" | "family" | "enterprise"];
    const targetStripeUrl = planLinks ? planLinks[cycle] : null;

    if (
      targetStripeUrl &&
      !targetStripeUrl.includes("placeholder") &&
      !targetStripeUrl.includes("/test_")
    ) {
      const checkoutUrl = new URL(targetStripeUrl);
      if (userEmail && !userEmail.endsWith("@mealoptimizer.app")) {
        checkoutUrl.searchParams.set("prefilled_email", userEmail);
      }
      checkoutUrl.searchParams.set("client_reference_id", userId);
      window.location.href = checkoutUrl.toString();
      return;
    }
  }

  // =========================================================================
  // 2. PAYSTACK LIVE GLOBAL CHECKOUT (NGN Local + International Visa/Mastercard/Apple Pay)
  // =========================================================================
  const isScriptLoaded = await loadPaystackScript();

  if (isScriptLoaded && (window as any).PaystackPop && paystackKey && !paystackKey.includes("placeholder")) {
    // Determine Paystack settlement currency & minor-unit amount:
    // - Local NGN users pay exact NGN tier price.
    // - USD/GBP diaspora users pay in USD directly if enabled on Paystack, otherwise settled in NGN
    //   equivalent so international Visa/Mastercard/Apple Pay works globally out-of-the-box.
    let paystackCurrency: "NGN" | "USD" = "NGN";
    let settlementAmountMajor = price;

    if (currency === "USD" && paystackUsdEnabled) {
      paystackCurrency = "USD";
      settlementAmountMajor = price;
    } else if (currency === "USD") {
      paystackCurrency = "NGN";
      settlementAmountMajor = Math.round((price * 1550) / 100) * 100;
    } else if (currency === "GBP") {
      paystackCurrency = "NGN";
      settlementAmountMajor = Math.round((price * 1980) / 100) * 100;
    }

    const handler = (window as any).PaystackPop.setup({
      key: paystackKey,
      email: userEmail || "member@mealoptimiza.com",
      amount: Math.round(settlementAmountMajor * 100), // kobo or cents
      currency: paystackCurrency,
      channels:
        currency === "NGN"
          ? ["card", "bank", "ussd", "bank_transfer", "apple_pay"]
          : ["card", "apple_pay", "bank_transfer"],
      metadata: {
        user_id: userId,
        plan_id: plan,
        cycle,
        display_currency: currency,
        display_amount: price,
        custom_fields: [
          { display_name: "User ID", variable_name: "user_id", value: userId },
          { display_name: "Plan Tier", variable_name: "plan_id", value: plan },
          { display_name: "Billing Cycle", variable_name: "cycle", value: cycle },
          { display_name: "Displayed Price", variable_name: "display_price", value: `${currency} ${price}` },
        ],
      },
      callback: (response: { reference: string }) => {
        // Verify transaction server-to-server before granting PRO entitlement
        verifyPaystackTransaction(response.reference, plan, cycle)
          .then((verified) => {
            if (verified.isPro) {
              onSuccess();
            } else {
              onError?.(new Error("Payment received — activating your subscription shortly."));
            }
          })
          .catch((err) => {
            onError?.(
              err instanceof Error
                ? err
                : new Error("Payment captured; awaiting server verification. Tap Restore in a moment.")
            );
          });
      },
      onClose: () => {
        onCancel?.();
      },
    });

    handler.openIframe();
    return;
  }

  const gatewayErrMsg = "Payment gateway is currently awaiting live provider activation. Please try again shortly.";
  onError?.(new Error(gatewayErrMsg));
  throw new Error(gatewayErrMsg);
}
