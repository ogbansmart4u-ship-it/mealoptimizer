// Supabase Edge Function: billing-webhook
// Deploy with: supabase functions deploy billing-webhook --no-verify-jwt
//
// Required Supabase Secrets (`supabase secrets set ...`):
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   STRIPE_WEBHOOK_SECRET      (whsec_...)
//   PAYSTACK_SECRET_KEY        (sk_live_... or sk_test_...)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature, x-paystack-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY") || "";

const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacHex(algorithm: "SHA-256" | "SHA-512", secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: algorithm },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyStripeSignature(rawBody: string, sigHeader: string): Promise<boolean> {
  if (!STRIPE_WEBHOOK_SECRET || !sigHeader) return false;
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts["t"];
  const v1 = parts["v1"];
  if (!timestamp || !v1) return false;

  // Reject replay attacks older than 5 minutes
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (Number.isNaN(ageSec) || ageSec > 300) return false;

  const expected = await hmacHex("SHA-256", STRIPE_WEBHOOK_SECRET, `${timestamp}.${rawBody}`);
  return timingSafeEqual(expected, v1);
}

async function verifyPaystackSignature(rawBody: string, sigHeader: string): Promise<boolean> {
  if (!PAYSTACK_SECRET_KEY || !sigHeader) return false;
  const expected = await hmacHex("SHA-512", PAYSTACK_SECRET_KEY, rawBody);
  return timingSafeEqual(expected, sigHeader.toLowerCase());
}

function normalizePlan(raw?: string | null): "pro" | "family" | "enterprise" {
  const val = (raw || "").toLowerCase();
  if (val.includes("enterprise") || val.includes("clinic")) return "enterprise";
  if (val.includes("family") || val.includes("parent")) return "family";
  return "pro";
}

function computeExpiry(cycle?: string | null): string {
  const months = (cycle || "").toLowerCase().includes("annual") || (cycle || "").toLowerCase().includes("year") ? 12 : 1;
  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + months);
  return expiry.toISOString();
}

async function upsertSubscription(params: {
  userId: string;
  plan: "free" | "pro" | "family" | "enterprise";
  status: "active" | "past_due" | "canceled" | "expired";
  provider: "stripe" | "paystack";
  providerCustomerId?: string;
  providerSubscriptionId?: string;
  providerReference?: string;
  currency?: string;
  amountPaid?: number;
  expiresAt?: string | null;
}) {
  const { error } = await adminClient.from("subscriptions").upsert(
    {
      user_id: params.userId,
      plan: params.plan,
      status: params.status,
      provider: params.provider,
      provider_customer_id: params.providerCustomerId || null,
      provider_subscription_id: params.providerSubscriptionId || null,
      provider_reference: params.providerReference || null,
      currency: params.currency || "USD",
      amount_paid: params.amountPaid ?? 0,
      expires_at: params.expiresAt ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,provider" }
  );
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const provider = url.searchParams.get("provider");
  const action = url.searchParams.get("action");

  try {
    // =========================================================================
    // 1. PAYSTACK SERVER-TO-SERVER TRANSACTION VERIFICATION (Called by frontend)
    // =========================================================================
    if (action === "verify-paystack") {
      const authHeader = req.headers.get("Authorization") || "";
      const jwt = authHeader.replace(/^Bearer\s+/i, "");
      if (!jwt) {
        return new Response(JSON.stringify({ error: "Missing authorization token" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: userData, error: authErr } = await adminClient.auth.getUser(jwt);
      if (authErr || !userData?.user) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { reference, plan, cycle } = await req.json();
      if (!reference || !PAYSTACK_SECRET_KEY) {
        return new Response(JSON.stringify({ error: "Missing payment reference or Paystack key" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const psResp = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
      });
      const psJson = await psResp.json();

      if (!psResp.ok || psJson?.data?.status !== "success") {
        return new Response(JSON.stringify({ error: "Paystack transaction not confirmed as paid" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const resolvedPlan = normalizePlan(plan || psJson?.data?.metadata?.plan_id);
      const expiresAt = computeExpiry(cycle || psJson?.data?.metadata?.cycle);
      const amountMajor = Number(psJson?.data?.amount || 0) / 100;

      await upsertSubscription({
        userId: userData.user.id,
        plan: resolvedPlan,
        status: "active",
        provider: "paystack",
        providerCustomerId: psJson?.data?.customer?.customer_code,
        providerReference: reference,
        currency: psJson?.data?.currency || "NGN",
        amountPaid: amountMajor,
        expiresAt,
      });

      return new Response(
        JSON.stringify({
          isPro: true,
          plan: resolvedPlan,
          expiresAt,
          userId: userData.user.id,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // =========================================================================
    // 2. STRIPE WEBHOOK HANDLER (?provider=stripe)
    // =========================================================================
    const rawBody = await req.text();

    if (provider === "stripe" || req.headers.has("stripe-signature")) {
      const sig = req.headers.get("stripe-signature") || "";
      const valid = await verifyStripeSignature(rawBody, sig);
      if (!valid) {
        return new Response("Invalid Stripe signature", { status: 400, headers: corsHeaders });
      }

      const event = JSON.parse(rawBody);
      const obj = event?.data?.object;

      if (event.type === "checkout.session.completed" && obj?.client_reference_id) {
        const amountMajor = Number(obj.amount_total || 0) / 100;
        const plan = normalizePlan(
          obj?.metadata?.plan_id || (amountMajor >= 20 && amountMajor < 90 && obj?.mode === "subscription" ? "family" : "pro")
        );
        const cycle = amountMajor >= 60 ? "annual" : "monthly";

        await upsertSubscription({
          userId: obj.client_reference_id,
          plan,
          status: "active",
          provider: "stripe",
          providerCustomerId: obj.customer,
          providerSubscriptionId: obj.subscription,
          providerReference: obj.id,
          currency: (obj.currency || "usd").toUpperCase(),
          amountPaid: amountMajor,
          expiresAt: computeExpiry(cycle),
        });
      } else if (event.type === "customer.subscription.deleted" && obj?.id) {
        await adminClient
          .from("subscriptions")
          .update({ status: "canceled", plan: "free", updated_at: new Date().toISOString() })
          .eq("provider_subscription_id", obj.id);
      }

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // =========================================================================
    // 3. PAYSTACK WEBHOOK HANDLER (?provider=paystack)
    // =========================================================================
    if (provider === "paystack" || req.headers.has("x-paystack-signature")) {
      const sig = req.headers.get("x-paystack-signature") || "";
      const valid = await verifyPaystackSignature(rawBody, sig);
      if (!valid) {
        return new Response("Invalid Paystack signature", { status: 400, headers: corsHeaders });
      }

      const event = JSON.parse(rawBody);
      const data = event?.data;
      const userId =
        data?.metadata?.user_id ||
        data?.metadata?.custom_fields?.find((f: any) => f.variable_name === "user_id")?.value;

      if (event.event === "charge.success" && userId && userId !== "anonymous") {
        const planRaw =
          data?.metadata?.plan_id ||
          data?.metadata?.custom_fields?.find((f: any) => f.variable_name === "plan_id")?.value;
        const cycleRaw =
          data?.metadata?.cycle ||
          data?.metadata?.custom_fields?.find((f: any) => f.variable_name === "cycle")?.value;

        await upsertSubscription({
          userId,
          plan: normalizePlan(planRaw),
          status: "active",
          provider: "paystack",
          providerCustomerId: data?.customer?.customer_code,
          providerReference: data?.reference,
          currency: data?.currency || "NGN",
          amountPaid: Number(data?.amount || 0) / 100,
          expiresAt: computeExpiry(cycleRaw),
        });
      }

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown billing route" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("[billing-webhook] Error:", err);
    return new Response(JSON.stringify({ error: err?.message || "Internal webhook error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
