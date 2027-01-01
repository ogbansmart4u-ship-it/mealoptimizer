import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '/utils/supabase/info';

const supabaseUrl = `https://${projectId}.supabase.co`;

// Sentinel thrown by signUp when Supabase requires email confirmation before login
export const EMAIL_CONFIRMATION_REQUIRED = 'EMAIL_CONFIRMATION_REQUIRED';

// Capture OAuth / magic-link callback params BEFORE createClient() runs and strips window.location.hash/search
const _initialSearch = typeof window !== 'undefined' ? window.location.search || '' : '';
const _initialHash = typeof window !== 'undefined' ? window.location.hash || '' : '';
const _initialSearchParams = new URLSearchParams(_initialSearch);
const _initialHashParams = new URLSearchParams(_initialHash.startsWith('#') ? _initialHash.slice(1) : _initialHash);
const _initialError =
  _initialSearchParams.get('error_description') ||
  _initialHashParams.get('error_description') ||
  _initialSearchParams.get('error') ||
  _initialHashParams.get('error');

export const INITIAL_AUTH_CALLBACK = {
  code: _initialSearchParams.get('code'),
  accessToken: _initialHashParams.get('access_token'),
  refreshToken: _initialHashParams.get('refresh_token'),
  error: _initialError,
  type: _initialSearchParams.get('type') || _initialHashParams.get('type'),
  hasTokens: Boolean(
    !_initialError &&
      (_initialSearchParams.get('code') ||
        (_initialHashParams.get('access_token') && _initialHashParams.get('refresh_token')))
  ),
};

// Custom resilient fetch with 15s timeout + automatic retry on transient mobile network / Cloudflare "Failed to fetch" drops
const resilientFetch: typeof fetch = async (input, init) => {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(input, {
        ...init,
        signal: init?.signal || controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (err: any) {
      clearTimeout(timeoutId);
      lastError = err;
      const msg = String(err?.message || err || '').toLowerCase();
      const isRetryable =
        msg.includes('failed to fetch') ||
        msg.includes('network') ||
        msg.includes('load failed') ||
        msg.includes('abort');
      if (!isRetryable || attempt === maxAttempts || init?.signal?.aborted) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, attempt * 450));
    }
  }

  throw lastError;
};

// Create a singleton Supabase client for the frontend
// Use implicit flow so mobile Chrome/Safari & Android TWA tab switches never lose a PKCE code_verifier
export const supabase = createClient(supabaseUrl, publicAnonKey, {
  auth: {
    flowType: 'implicit',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'mealoptimiza-auth',
  },
  global: {
    fetch: resilientFetch,
  },
});

// Helper function to get the current user's access token (zero sensitive token logging)
export async function getAccessToken() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error || !session) {
      return null;
    }

    const expiresAt = session.expires_at || 0;
    const now = Math.floor(Date.now() / 1000);
    const isExpired = expiresAt < (now + 60);

    if (isExpired) {
      const { data: { session: refreshedSession }, error: refreshError } = await supabase.auth.refreshSession();

      if (refreshError) {
        return session.access_token || null;
      }

      return refreshedSession?.access_token || null;
    }

    return session.access_token;
  } catch {
    return null;
  }
}

// Helper function to get the current user
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}