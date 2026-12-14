import crypto from 'crypto';
import type { Request } from 'express';

function trimEnv(name: string): string {
  return (process.env[name] || '').trim();
}

export function getAppName(): string {
  return (
    trimEnv('APP_NAME') ||
    trimEnv('VITE_APP_NAME') ||
    trimEnv('NEXT_PUBLIC_APP_NAME') ||
    'Arci Dormitelle'
  );
}

export function getConfiguredSiteUrl(): string {
  const raw =
    trimEnv('SITE_URL') ||
    trimEnv('VITE_SITE_URL') ||
    trimEnv('NEXT_PUBLIC_SITE_URL') ||
    trimEnv('APP_URL');
  return raw ? raw.replace(/\/+$/, '') : '';
}

export function getSiteUrl(req?: Request): string {
  const configured = getConfiguredSiteUrl();
  if (configured) return configured;

  if (req) {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const proto =
      typeof forwardedProto === 'string' && forwardedProto.trim()
        ? forwardedProto.split(',')[0].trim()
        : req.protocol || 'http';
    const host = (req.get('x-forwarded-host') || req.get('host') || '').trim();
    if (host) {
      return `${proto}://${host}`.replace(/\/+$/, '');
    }
  }

  const port = Number(process.env.PORT || 3000);
  return `http://localhost:${port}`;
}

export function getAdminEmail(): string {
  return trimEnv('ADMIN_EMAIL').toLowerCase();
}

export function getAdminNotifyEmail(): string {
  return (trimEnv('ADMIN_NOTIFY_EMAIL') || trimEnv('ADMIN_EMAIL')).toLowerCase();
}

export function getSupportEmail(): string {
  return (trimEnv('SUPPORT_EMAIL') || trimEnv('ADMIN_NOTIFY_EMAIL') || '').toLowerCase();
}

export function getAdminPasscode(): string {
  return trimEnv('ADMIN_PASSCODE');
}

export function getDefaultAddress(): string {
  return trimEnv('APP_ADDRESS') || '';
}

export function getDefaultContactPhone(): string {
  return trimEnv('APP_CONTACT_PHONE') || '';
}

export function getDefaultMapCoordinates(): { latitude: number; longitude: number } {
  const lat = Number(trimEnv('APP_DEFAULT_LAT') || trimEnv('VITE_DEFAULT_LAT'));
  const lng = Number(trimEnv('APP_DEFAULT_LNG') || trimEnv('VITE_DEFAULT_LNG'));
  return {
    latitude: Number.isFinite(lat) && lat !== 0 ? lat : 14.5995,
    longitude: Number.isFinite(lng) && lng !== 0 ? lng : 120.9842,
  };
}

export function getPreRegCodePrefix(): string {
  const raw = trimEnv('PRE_REG_PREFIX').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return raw || 'RES';
}

export function isAuthorizedAdminEmail(email: string | null | undefined): boolean {
  const candidate = (email || '').trim().toLowerCase();
  const configured = getAdminEmail();
  if (!candidate || !configured) return false;
  const hashA = crypto.createHash('sha256').update(candidate).digest();
  const hashB = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getPublicSupabaseConfig(): { url: string; anonKey: string } {
  const url =
    trimEnv('VITE_SUPABASE_URL') ||
    trimEnv('NEXT_PUBLIC_SUPABASE_URL') ||
    trimEnv('SUPABASE_URL');
  const anonKey =
    trimEnv('VITE_SUPABASE_ANON_KEY') ||
    trimEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY') ||
    trimEnv('SUPABASE_ANON_KEY');
  return { url, anonKey };
}

export function getSupabaseServerConfig(): {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
} {
  const url =
    trimEnv('SUPABASE_URL') ||
    trimEnv('VITE_SUPABASE_URL') ||
    trimEnv('NEXT_PUBLIC_SUPABASE_URL');
  const anonKey =
    trimEnv('SUPABASE_ANON_KEY') ||
    trimEnv('VITE_SUPABASE_ANON_KEY') ||
    trimEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  return {
    url,
    anonKey,
    serviceRoleKey: trimEnv('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

export function getSupabaseServiceRoleKey(): string {
  return trimEnv('SUPABASE_SERVICE_ROLE_KEY');
}

export const AUTH_ENV_VAR_NAMES = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'ADMIN_EMAIL',
  'ADMIN_PASSCODE',
] as const;

export interface AuthEnvDiagnostics {
  missing: string[];
  missingClientSupabase: string[];
  missingServerSupabase: string[];
  missingGoogleOAuth: string[];
  missingAdminConfig: string[];
}

export function getAuthEnvDiagnostics(): AuthEnvDiagnostics {
  const missing: string[] = [];
  const missingClientSupabase: string[] = [];
  const missingServerSupabase: string[] = [];
  const missingGoogleOAuth: string[] = [];
  const missingAdminConfig: string[] = [];

  if (!trimEnv('VITE_SUPABASE_URL') && !trimEnv('NEXT_PUBLIC_SUPABASE_URL')) {
    missing.push('VITE_SUPABASE_URL');
    missingClientSupabase.push('VITE_SUPABASE_URL');
  }
  if (!trimEnv('VITE_SUPABASE_ANON_KEY') && !trimEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')) {
    missing.push('VITE_SUPABASE_ANON_KEY');
    missingClientSupabase.push('VITE_SUPABASE_ANON_KEY');
  }
  if (!trimEnv('SUPABASE_URL')) {
    missing.push('SUPABASE_URL');
    missingServerSupabase.push('SUPABASE_URL');
  }
  if (!trimEnv('SUPABASE_ANON_KEY')) {
    missing.push('SUPABASE_ANON_KEY');
    missingServerSupabase.push('SUPABASE_ANON_KEY');
  }
  if (!trimEnv('SUPABASE_SERVICE_ROLE_KEY')) {
    missing.push('SUPABASE_SERVICE_ROLE_KEY');
    missingServerSupabase.push('SUPABASE_SERVICE_ROLE_KEY');
  }
  if (!trimEnv('GOOGLE_CLIENT_ID')) {
    missing.push('GOOGLE_CLIENT_ID');
    missingGoogleOAuth.push('GOOGLE_CLIENT_ID');
  }
  if (!trimEnv('GOOGLE_CLIENT_SECRET')) {
    missing.push('GOOGLE_CLIENT_SECRET');
    missingGoogleOAuth.push('GOOGLE_CLIENT_SECRET');
  }
  if (!trimEnv('ADMIN_EMAIL')) {
    missing.push('ADMIN_EMAIL');
    missingAdminConfig.push('ADMIN_EMAIL');
  }
  if (!trimEnv('ADMIN_PASSCODE')) {
    missing.push('ADMIN_PASSCODE');
    missingAdminConfig.push('ADMIN_PASSCODE');
  }

  return {
    missing,
    missingClientSupabase,
    missingServerSupabase,
    missingGoogleOAuth,
    missingAdminConfig,
  };
}

export function getDataSlug(): string {
  return 'residence-data';
}
