import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '/utils/supabase/info';

const supabaseUrl = `https://${projectId}.supabase.co`;

// Sentinel thrown by signUp when Supabase requires email confirmation before login
export const EMAIL_CONFIRMATION_REQUIRED = 'EMAIL_CONFIRMATION_REQUIRED';

// Custom resilient fetch with 12s timeout so slow mobile/cold Supabase auth exchanges never abort early
const resilientFetch: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
  try {
    return await fetch(input, {
      ...init,
      signal: init?.signal || controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};

// Create a singleton Supabase client for the frontend
export const supabase = createClient(supabaseUrl, publicAnonKey, {
  auth: {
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