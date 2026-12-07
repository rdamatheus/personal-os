import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Supabase public configuration is missing.');
}

// Capture callback state before the SDK consumes the one-time URL code.
const callbackParams = typeof window !== 'undefined'
  ? new URLSearchParams(window.location.search) : new URLSearchParams();
const callbackHash = typeof window !== 'undefined'
  ? new URLSearchParams(window.location.hash.slice(1)) : new URLSearchParams();
export const callbackHasCode = callbackParams.has('code') || callbackHash.has('access_token');
export const callbackHasError = callbackParams.has('error') || callbackParams.has('error_code')
  || callbackHash.has('error') || callbackHash.has('error_code');

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  db: { schema: 'personal_os' },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export function absoluteAppUrl(path = '/') {
  if (typeof window === 'undefined') return `${basePath}${path}`;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${window.location.origin}${basePath}${normalized}`;
}

/** Capture the recovery event before the callback component mounts. No credentials are stored here. */
let recoveryUserId: string | null = null;
let callbackSignedIn = false;
if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && session) recoveryUserId = session.user.id;
    if (event === 'SIGNED_IN' && session) callbackSignedIn = true;
    if (event === 'SIGNED_OUT' || (recoveryUserId && session && recoveryUserId !== session.user.id)) recoveryUserId = null;
  });
}
export function getRecoveryUserId() { return recoveryUserId; }
export function hasCallbackSignIn() { return callbackSignedIn; }
export function clearRecoveryUserId() { recoveryUserId = null; }
