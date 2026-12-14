import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getAuthRedirectUrl, loadPublicAppConfig } from './config';

const env = ((import.meta as { env?: Record<string, string | undefined> }).env ?? {});

const buildTimeSupabaseUrl = (
  env.VITE_SUPABASE_URL ||
  env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const buildTimeSupabaseAnonKey = (
  env.VITE_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();

let runtimeSupabaseUrl = buildTimeSupabaseUrl;
let runtimeSupabaseAnonKey = buildTimeSupabaseAnonKey;
let runtimeMissingEnvVars: string[] = [];
let cachedClient: SupabaseClient | null = null;
let runtimeInitPromise: Promise<SupabaseClient | null> | null = null;

export interface PendingGoogleOAuthContext {
  mode: 'login' | 'register';
  intent?: 'admin' | 'tenant';
  acceptedAgreement?: boolean;
  registrationType?: 'new' | 'pre_registered';
  preRegCode?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  returnTo: string;
  createdAt: number;
}

const PENDING_OAUTH_STORAGE_KEY = 'res_supabase_oauth_pending';
const PENDING_SIGNUP_STORAGE_KEY = 'res_supabase_signup_pending';
const PENDING_OAUTH_TTL_MS = 15 * 60 * 1000;

function createSingletonClient(url: string, anonKey: string): SupabaseClient {
  if (!cachedClient) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: false,
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}

export function isSupabaseOAuthConfigured(): boolean {
  return Boolean(runtimeSupabaseUrl && runtimeSupabaseAnonKey);
}

export function getRuntimeSupabaseMissingVars(): string[] {
  const missing: string[] = [];
  if (!runtimeSupabaseUrl) missing.push('VITE_SUPABASE_URL');
  if (!runtimeSupabaseAnonKey) missing.push('VITE_SUPABASE_ANON_KEY');
  for (const name of runtimeMissingEnvVars) {
    if (!missing.includes(name)) missing.push(name);
  }
  return missing;
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!runtimeSupabaseUrl || !runtimeSupabaseAnonKey) return null;
  return createSingletonClient(runtimeSupabaseUrl, runtimeSupabaseAnonKey);
}

export async function ensureSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  void loadPublicAppConfig();
  const existing = getSupabaseBrowserClient();
  if (existing) return existing;
  if (typeof window === 'undefined') return null;

  if (!runtimeInitPromise) {
    runtimeInitPromise = (async () => {
      try {
        const res = await fetch('/api/auth/providers', { credentials: 'include' });
        if (!res.ok) return null;
        const data = (await res.json().catch(() => ({}))) as {
          supabaseUrl?: string | null;
          supabaseAnonKey?: string | null;
          missingEnvVars?: string[];
        };
        if (Array.isArray(data.missingEnvVars)) {
          runtimeMissingEnvVars = data.missingEnvVars;
        }
        const url = typeof data.supabaseUrl === 'string' ? data.supabaseUrl.trim() : '';
        const anonKey =
          typeof data.supabaseAnonKey === 'string' ? data.supabaseAnonKey.trim() : '';
        if (url && anonKey) {
          runtimeSupabaseUrl = url;
          runtimeSupabaseAnonKey = anonKey;
          return createSingletonClient(url, anonKey);
        }
      } catch {
        // Ignore network errors here; caller handles null client cleanly
      }
      return null;
    })();
  }

  return runtimeInitPromise;
}

export function savePendingGoogleOAuthContext(
  context: Omit<PendingGoogleOAuthContext, 'createdAt'>
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PendingGoogleOAuthContext = {
      ...context,
      createdAt: Date.now(),
    };
    window.localStorage.setItem(PENDING_OAUTH_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function readPendingGoogleOAuthContext(): PendingGoogleOAuthContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_OAUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingGoogleOAuthContext>;
    if (
      typeof parsed.createdAt !== 'number' ||
      Date.now() - parsed.createdAt > PENDING_OAUTH_TTL_MS
    ) {
      window.localStorage.removeItem(PENDING_OAUTH_STORAGE_KEY);
      return null;
    }
    return {
      mode: parsed.mode === 'register' ? 'register' : 'login',
      intent: parsed.intent === 'admin' ? 'admin' : parsed.intent === 'tenant' ? 'tenant' : undefined,
      acceptedAgreement: parsed.acceptedAgreement === true,
      registrationType:
        parsed.registrationType === 'pre_registered' ? 'pre_registered' : 'new',
      preRegCode: typeof parsed.preRegCode === 'string' ? parsed.preRegCode : undefined,
      firstName: typeof parsed.firstName === 'string' ? parsed.firstName : undefined,
      lastName: typeof parsed.lastName === 'string' ? parsed.lastName : undefined,
      phone: typeof parsed.phone === 'string' ? parsed.phone : undefined,
      returnTo:
        typeof parsed.returnTo === 'string' && parsed.returnTo.startsWith('/')
          ? parsed.returnTo
          : '/portal',
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingGoogleOAuthContext(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_OAUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function savePendingEmailSignupContext(context: {
  acceptedAgreement: boolean;
  registrationType: 'new' | 'pre_registered';
  preRegCode?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  returnTo?: string;
}): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PENDING_SIGNUP_STORAGE_KEY,
      JSON.stringify({
        ...context,
        mode: 'register',
        createdAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function readPendingEmailSignupContext(): PendingGoogleOAuthContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_SIGNUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingGoogleOAuthContext>;
    if (
      typeof parsed.createdAt !== 'number' ||
      Date.now() - parsed.createdAt > 24 * 60 * 60 * 1000
    ) {
      window.localStorage.removeItem(PENDING_SIGNUP_STORAGE_KEY);
      return null;
    }
    return {
      mode: 'register',
      acceptedAgreement: parsed.acceptedAgreement === true,
      registrationType:
        parsed.registrationType === 'pre_registered' ? 'pre_registered' : 'new',
      preRegCode: typeof parsed.preRegCode === 'string' ? parsed.preRegCode : undefined,
      firstName: typeof parsed.firstName === 'string' ? parsed.firstName : undefined,
      lastName: typeof parsed.lastName === 'string' ? parsed.lastName : undefined,
      phone: typeof parsed.phone === 'string' ? parsed.phone : undefined,
      returnTo:
        typeof parsed.returnTo === 'string' && parsed.returnTo.startsWith('/')
          ? parsed.returnTo
          : '/portal',
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingEmailSignupContext(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_SIGNUP_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatSupabaseAuthError(
  rawError: unknown,
  fallback = 'Could not complete authentication. Please try again.'
): string {
  const rawMessage =
    typeof rawError === 'string'
      ? rawError
      : rawError instanceof Error
      ? rawError.message
      : '';
  const msg = rawMessage.trim();
  const lower = msg.toLowerCase();

  if (!msg) return fallback;

  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid email or password') ||
    lower.includes('invalid_credentials') ||
    lower.includes('wrong password')
  ) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (
    lower.includes('email not confirmed') ||
    lower.includes('unverified email') ||
    lower.includes('confirm your email')
  ) {
    return 'Your email address is not verified yet. Please check your inbox and click the confirmation link before logging in.';
  }
  if (
    lower.includes('pending approval') ||
    lower.includes('not approved') ||
    lower.includes('awaiting approval') ||
    lower.includes('has been deactivated')
  ) {
    return 'Your account is pending approval or has been deactivated. You cannot enter the portal until approved by an administrator.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Please log in instead.';
  }
  if (
    lower.includes('access_denied') ||
    lower.includes('user denied') ||
    lower.includes('cancelled') ||
    lower.includes('canceled')
  ) {
    return 'Google sign-in was cancelled. You can try again or log in with email.';
  }
  if (
    lower.includes('redirect_uri_mismatch') ||
    lower.includes('redirect uri mismatch') ||
    lower.includes('redirect url') ||
    lower.includes('not allowed by redirect')
  ) {
    const callbackHint = runtimeSupabaseUrl
      ? `${runtimeSupabaseUrl.replace(/\/$/, '')}/auth/v1/callback`
      : 'your Supabase Auth callback URL (/auth/v1/callback)';
    return `Google OAuth redirect_uri_mismatch: Ensure Google Cloud Console Authorized Redirect URIs includes ${callbackHint} and Supabase Redirect URLs includes this site's URL.`;
  }
  if (
    lower.includes('provider is not enabled') ||
    lower.includes('provider_not_enabled') ||
    lower.includes('unsupported provider')
  ) {
    return 'Google sign-in is not enabled in Supabase Authentication yet. Enable Google under Authentication -> Providers in Supabase, or log in with email.';
  }
  if (
    lower.includes('invalid_client') ||
    (lower.includes('oauth') && lower.includes('credentials'))
  ) {
    return 'Google OAuth credentials in Supabase appear invalid. Check the Client ID and Client Secret in your Supabase Google provider settings.';
  }
  if (
    lower.includes('code verifier') ||
    lower.includes('both auth code and code verifier') ||
    lower.includes('invalid grant') ||
    lower.includes('flow state')
  ) {
    return 'This verification or sign-in link was opened in a different window or has expired. If you just confirmed your email, you can now log in with your email and password.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('timed out')
  ) {
    return 'Could not connect to the authentication server. Check your internet connection and try again.';
  }
  if (lower.includes('popup')) {
    return 'Browser blocked opening Google sign-in. Please allow redirects/popups and try again.';
  }
  return msg;
}

export async function checkSupabaseGoogleProviderEnabled(): Promise<{
  reachable: boolean;
  googleEnabled: boolean;
}> {
  const client = await ensureSupabaseBrowserClient();
  if (!client || !runtimeSupabaseUrl || !runtimeSupabaseAnonKey) {
    return { reachable: false, googleEnabled: false };
  }
  const baseUrl = runtimeSupabaseUrl.replace(/\/$/, '');
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId =
      controller && typeof window !== 'undefined'
        ? window.setTimeout(() => controller.abort(), 4500)
        : null;
    try {
      const resp = await fetch(`${baseUrl}/auth/v1/settings`, {
        headers: { apikey: runtimeSupabaseAnonKey },
        signal: controller?.signal,
      });
      if (!resp.ok) {
        return { reachable: false, googleEnabled: false };
      }
      const settings = (await resp.json().catch(() => ({}))) as {
        external?: { google?: boolean };
      };
      return {
        reachable: true,
        googleEnabled: Boolean(settings?.external?.google),
      };
    } finally {
      if (timeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(timeoutId);
      }
    }
  } catch {
    return { reachable: false, googleEnabled: false };
  }
}

export function buildEmbeddedGoogleOAuthUrl(
  context: Omit<PendingGoogleOAuthContext, 'createdAt'>,
  useDirectGoogle = false
): string {
  const qs = new URLSearchParams({
    intent: context.intent === 'admin' ? 'admin' : 'tenant',
    mode: context.mode,
    returnTo: context.returnTo,
  });
  if (context.acceptedAgreement) qs.set('acceptedAgreement', 'true');
  if (context.registrationType) qs.set('registrationType', context.registrationType);
  if (context.preRegCode) qs.set('preRegCode', context.preRegCode);

  if (useDirectGoogle) {
    return `/api/auth/google?${qs.toString()}`;
  }
  qs.set('startGoogle', '1');
  return `/auth/callback?${qs.toString()}`;
}

export function openGoogleOAuthPopup(url: string): Window | null {
  if (typeof window === 'undefined') return null;
  const width = 520;
  const height = 660;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
  const popup = window.open(
    url,
    'arci_google_oauth',
    `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );
  if (!popup || popup.closed || typeof popup.closed === 'undefined') {
    return null;
  }
  return popup;
}

export async function startSupabaseGoogleOAuth(
  context: Omit<PendingGoogleOAuthContext, 'createdAt'>
): Promise<{ redirected: boolean; externalUrl?: string }> {
  const appConfig = await loadPublicAppConfig();
  const supabase = await ensureSupabaseBrowserClient();
  const embedded = isEmbeddedIframe();

  if (!supabase) {
    if (appConfig.directGoogleEnabled) {
      const url = buildEmbeddedGoogleOAuthUrl(context, true);
      if (embedded) {
        return { redirected: false, externalUrl: url };
      }

      window.location.assign(url);
      return { redirected: true };
    }

    const missing = getRuntimeSupabaseMissingVars();
    const missingGoogle = appConfig.missingEnvByCategory?.google || ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'];
    const needed = missing.length > 0 ? missing : ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'];
    throw new Error(
      `Google sign-in is not configured yet. Missing environment variable(s): ${needed.join(', ')} (or ${missingGoogle.join(', ')}).`
    );
  }

  const providerCheck = await checkSupabaseGoogleProviderEnabled();
  if (!providerCheck.reachable) {
    throw new Error(
      'Could not reach Supabase Authentication settings. Check your internet connection and Supabase configuration (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY), or log in with email.'
    );
  }
  if (!providerCheck.googleEnabled) {
    throw new Error(
      'Google sign-in is not enabled in Supabase Authentication yet. In Supabase Dashboard, go to Authentication -> Providers -> Google, turn it ON, and save your Google Client ID & Client Secret.'
    );
  }

  if (embedded) {
    return { redirected: false, externalUrl: buildEmbeddedGoogleOAuthUrl(context, false) };
  }

  savePendingGoogleOAuthContext(context);

  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : getAuthRedirectUrl('/');

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    clearPendingGoogleOAuthContext();
    throw new Error(formatSupabaseAuthError(error));
  }

  if (!data?.url) {
    clearPendingGoogleOAuthContext();
    throw new Error('Could not start Google sign-in redirect. Please try again.');
  }

  return { redirected: true };
}

export async function signUpWithSupabaseEmail(input: {
  email: string;
  password: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}): Promise<{ needsEmailConfirmation: boolean; accessToken: string | null }> {
  await loadPublicAppConfig();
  const supabase = await ensureSupabaseBrowserClient();
  if (!supabase) {
    const missing = getRuntimeSupabaseMissingVars();
    throw new Error(
      `Supabase authentication is not configured. Missing environment variable(s): ${missing.join(', ')}.`
    );
  }
  const emailRedirectTo =
    typeof window !== 'undefined' ? window.location.origin : getAuthRedirectUrl('/');
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: input.fullName.trim(),
        ...(input.firstName?.trim() ? { first_name: input.firstName.trim() } : {}),
        ...(input.lastName?.trim() ? { last_name: input.lastName.trim() } : {}),
        ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
      },
    },
  });
  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email already exists. Please log in instead.');
  }
  return {
    needsEmailConfirmation: !data.session?.access_token,
    accessToken: data.session?.access_token || null,
  };
}

export async function signInWithSupabaseEmail(
  email: string,
  password: string
): Promise<{ accessToken: string }> {
  const supabase = await ensureSupabaseBrowserClient();
  if (!supabase) {
    const missing = getRuntimeSupabaseMissingVars();
    throw new Error(
      `Supabase authentication is not configured. Missing environment variable(s): ${missing.join(', ')}.`
    );
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
  if (!data.session?.access_token) {
    throw new Error(
      'Your email address is not verified yet. Please check your email and confirm your account before logging in.'
    );
  }
  return { accessToken: data.session.access_token };
}

export async function resendSupabaseConfirmationEmail(email: string): Promise<void> {
  await loadPublicAppConfig();
  const supabase = await ensureSupabaseBrowserClient();
  if (!supabase) {
    const missing = getRuntimeSupabaseMissingVars();
    throw new Error(
      `Supabase authentication is not configured. Missing environment variable(s): ${missing.join(', ')}.`
    );
  }
  const emailRedirectTo =
    typeof window !== 'undefined' ? window.location.origin : getAuthRedirectUrl('/');
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo,
    },
  });
  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
}

export async function sendSupabasePasswordReset(email: string): Promise<void> {
  await loadPublicAppConfig();
  const supabase = await ensureSupabaseBrowserClient();
  if (!supabase) {
    const missing = getRuntimeSupabaseMissingVars();
    throw new Error(
      `Supabase authentication is not configured. Missing environment variable(s): ${missing.join(', ')}.`
    );
  }
  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : getAuthRedirectUrl('/');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });
  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
}

export async function signOutSupabase(): Promise<void> {
  clearPendingGoogleOAuthContext();
  clearPendingEmailSignupContext();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore client-side Supabase sign-out errors
  }
}
