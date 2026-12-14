/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminConsole } from './components/AdminConsole';
import { AuthCallbackView } from './components/AuthCallbackView';
import { BrandMark } from './components/BrandMark';
import { LiveViewingSite } from './components/LiveViewingSite';
import { RenterPortal } from './components/RenterPortal';
import { apiRequest } from './lib/api';
import { loadPublicAppConfig } from './lib/config';
import type { AuthSession } from './types';
import { ensureSupabaseBrowserClient, signOutSupabase } from './lib/supabase';

type AppSite = 'live' | 'renter' | 'admin' | 'auth-callback';

function resolveSiteFromLocation(): AppSite {
  if (typeof window === 'undefined') return 'live';
  const path = window.location.pathname.toLowerCase();
  if (path === '/auth/callback' || path.startsWith('/auth/callback/')) {
    return 'auth-callback';
  }
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();
  if (
    (path === '/' || path === '') &&
    !params.has('resetToken') &&
    (params.has('code') ||
      params.has('error') ||
      params.has('error_code') ||
      hash.includes('access_token=') ||
      hash.includes('error=') ||
      hash.includes('error_description='))
  ) {
    return 'auth-callback';
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    return 'admin';
  }
  if (
    path.startsWith('/portal') ||
    path.startsWith('/renter') ||
    path.startsWith('/login') ||
    path.startsWith('/register') ||
    path.startsWith('/forgot-password') ||
    path.startsWith('/reset-password')
  ) {
    return 'renter';
  }
  return 'live';
}

function readResetTokenFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const token = params.get('resetToken')?.trim();
  return token || null;
}

export default function App() {
  const [site, setSite] = useState<AppSite>(resolveSiteFromLocation);
  const [renterSession, setRenterSession] = useState<AuthSession | null>(null);
  const [adminSession, setAdminSession] = useState<AuthSession | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(
    () => resolveSiteFromLocation() !== 'auth-callback'
  );
  const [resetToken, setResetToken] = useState<string | null>(readResetTokenFromLocation);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    void loadPublicAppConfig().then((cfg) => {
      if (!cancelled && cfg.appName) {
        document.title = `${cfg.appName} — Residence & Management Portal`;
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSite = resolveSiteFromLocation();
    if (initialSite === 'auth-callback') {
      setAuthChecking(false);
      return;
    }

    let cancelled = false;
    let unsubscribeAuthListener: (() => void) | null = null;
    let removeStorageListener: (() => void) | null = null;

    async function syncFromSupabaseToken(accessToken: string, siteHint: AppSite) {
      let exchanged: AuthSession & { requiresAdminPasscode?: boolean; requires2FA?: boolean };
      try {
        exchanged = await apiRequest<
          AuthSession & { requiresAdminPasscode?: boolean; requires2FA?: boolean }
        >('/api/auth/supabase-exchange', {
          method: 'POST',
          body: {
            accessToken,
            intent: siteHint === 'admin' ? 'admin' : undefined,
          },
        });
      } catch (err) {
        const msg = ((err as Error)?.message || '').toLowerCase();
        if (
          siteHint === 'admin' &&
          (msg.includes('not authorized') || msg.includes('administrator privileges'))
        ) {
          exchanged = await apiRequest<
            AuthSession & { requiresAdminPasscode?: boolean; requires2FA?: boolean }
          >('/api/auth/supabase-exchange', {
            method: 'POST',
            body: { accessToken },
          });
        } else {
          throw err;
        }
      }
      if (cancelled) return;
      if (exchanged.user?.role === 'admin') {
        if (!exchanged.requiresAdminPasscode && !exchanged.requires2FA) {
          setRenterSession(null);
          setAdminSession(exchanged);
          if (siteHint === 'renter') {
            window.history.replaceState({}, '', '/admin');
            setSite('admin');
          }
        }
      } else if (exchanged.user?.role === 'user') {
        setAdminSession(null);
        setRenterSession(exchanged);
        if (siteHint === 'admin') {
          window.history.replaceState({}, '', '/portal');
          setSite('renter');
        }
      }
    }

    async function restoreSession() {
      let restored = false;

      // 1. Check server-side admin cookie session first
      try {
        const adminRes = await apiRequest<AuthSession>('/api/auth/me?scope=admin');
        if (!cancelled && adminRes.user?.role === 'admin') {
          setAdminSession(adminRes);
          setRenterSession(null);
          restored = true;
          if (initialSite === 'renter') {
            window.history.replaceState({}, '', '/admin');
            setSite('admin');
          }
        }
      } catch {
        // Not signed in as admin
      }

      // 2. Otherwise check server-side user/renter cookie session
      if (!restored) {
        try {
          const res = await apiRequest<AuthSession>('/api/auth/me?scope=tenant');
          if (!cancelled && res.user?.role === 'user') {
            setRenterSession(res);
            setAdminSession(null);
            restored = true;
            // Block non-admin users trying to open /admin
            if (initialSite === 'admin') {
              window.history.replaceState({}, '', '/portal');
              setSite('renter');
            }
          }
        } catch {
          // No active server cookie session yet
        }
      }

      // 3. Fall back to Supabase persisted browser session & subscribe to auth state changes
      const sb = await ensureSupabaseBrowserClient();
      if (!cancelled && sb) {
        if (!restored) {
          try {
            const { data } = await sb.auth.getSession();
            if (!cancelled && data.session?.access_token) {
              await syncFromSupabaseToken(data.session.access_token, initialSite);
            }
          } catch {
            await sb.auth.signOut().catch(() => {});
          }
        }

        const { data: subData } = sb.auth.onAuthStateChange((event, sess) => {
          if (cancelled) return;
          if (event === 'SIGNED_OUT') {
            setRenterSession(null);
            setAdminSession(null);
            return;
          }
          if (event === 'PASSWORD_RECOVERY') {
            setSite('auth-callback');
            return;
          }
          if (event === 'SIGNED_IN' && sess?.access_token) {
            const currentSite = resolveSiteFromLocation();
            if (currentSite !== 'auth-callback') {
              void syncFromSupabaseToken(sess.access_token, currentSite).catch(() => {});
            }
          }
        });
        unsubscribeAuthListener = () => subData.subscription.unsubscribe();

        const onStorageSync = (e: StorageEvent) => {
          if (cancelled || !e.key || !e.key.includes('auth-token')) return;
          const currentSite = resolveSiteFromLocation();
          if (currentSite === 'auth-callback') return;
          void sb.auth.getSession().then(({ data }) => {
            if (cancelled) return;
            if (data.session?.access_token) {
              void syncFromSupabaseToken(data.session.access_token, currentSite).catch(() => {});
            } else {
              setRenterSession(null);
              setAdminSession(null);
            }
          });
        };
        window.addEventListener('storage', onStorageSync);
        removeStorageListener = () => window.removeEventListener('storage', onStorageSync);
      }

      if (!cancelled) {
        setAuthChecking(false);
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
      unsubscribeAuthListener?.();
      removeStorageListener?.();
    };
  }, []);

  // Route guard enforcing role separation and logged-out/logged-in redirects
  useEffect(() => {
    if (typeof window === 'undefined' || authChecking || site === 'auth-callback') return;
    const path = window.location.pathname.toLowerCase();

    if (site === 'admin' && renterSession && !adminSession) {
      window.history.replaceState({}, '', '/portal');
      setSite('renter');
      return;
    }

    if (site === 'renter') {
      if (adminSession) {
        window.history.replaceState({}, '', '/admin');
        setSite('admin');
        return;
      }
      if (!renterSession && (path.startsWith('/portal') || path.startsWith('/renter'))) {
        window.history.replaceState({}, '', '/login');
        return;
      }
      if (
        renterSession &&
        renterSession.user.isActive !== false &&
        (path.startsWith('/login') || path.startsWith('/register'))
      ) {
        window.history.replaceState({}, '', '/portal');
      }
    }
  }, [authChecking, site, renterSession, adminSession]);

  useEffect(() => {
    const onPopState = () => {
      setSite(resolveSiteFromLocation());
      setResetToken(readResetTokenFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (typeof window === 'undefined') return;
    const [pathWithQuery, hash] = to.split('#');
    window.history.pushState({}, '', to);
    setSite(resolveSiteFromLocation());
    setResetToken(readResetTokenFromLocation());
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else if (pathWithQuery !== undefined) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleCallbackAuthenticated = useCallback((session: AuthSession, redirectTo: string) => {
    const isAdmin = session.user?.role === 'admin';
    if (isAdmin) {
      setRenterSession(null);
      setAdminSession(session);
    } else {
      setAdminSession(null);
      setRenterSession(session);
    }
    setAuthChecking(false);
    if (typeof window !== 'undefined') {
      const target = isAdmin
        ? '/admin'
        : redirectTo.startsWith('/') && !redirectTo.startsWith('/admin')
        ? redirectTo
        : '/portal';
      window.history.replaceState({}, '', target);
      setSite(resolveSiteFromLocation());
      setResetToken(readResetTokenFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const clearResetToken = useCallback(() => {
    setResetToken(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('resetToken');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  const handleSignOutRenter = useCallback(async () => {
    const token = renterSession?.token;
    setRenterSession(null);
    setAdminSession(null);
    await signOutSupabase();
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        token,
        body: { scope: 'tenant' },
      });
    } catch {
      // ignore network errors on logout
    }
  }, [renterSession]);

  const handleRenterSessionChange = useCallback((nextSession: AuthSession | null) => {
    if (nextSession?.user?.role === 'admin') {
      setRenterSession(null);
      setAdminSession(nextSession);
      return;
    }
    setRenterSession(nextSession);
  }, []);

  if (site === 'auth-callback') {
    return (
      <AuthCallbackView
        onAuthenticated={handleCallbackAuthenticated}
        onNavigate={navigate}
      />
    );
  }

  if (site === 'admin') {
    if (authChecking) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FBF8F3] px-4 text-[#3B2A22]">
          <div className="flex flex-col items-center gap-3 rounded-[16px] border border-[#EBE1D4] bg-white px-7 py-5">
            <BrandMark variant="compact" />
            <Loader2 className="h-4 w-4 animate-spin text-[#8A6249]" />
          </div>
        </div>
      );
    }
    return (
      <AdminConsole
        initialSession={adminSession}
        onSessionChange={setAdminSession}
        onNavigate={navigate}
      />
    );
  }

  if (site === 'renter') {
    if (authChecking && !renterSession) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FBF8F3] px-4 text-[#3B2A22]">
          <div className="flex flex-col items-center gap-3 rounded-[16px] border border-[#EBE1D4] bg-white px-7 py-5">
            <BrandMark variant="compact" />
            <Loader2 className="h-4 w-4 animate-spin text-[#8A6249]" />
          </div>
        </div>
      );
    }

    return (
      <RenterPortal
        session={renterSession}
        initialResetToken={resetToken}
        onClearResetToken={clearResetToken}
        onSessionChange={handleRenterSessionChange}
        onNavigate={navigate}
        onSignOut={handleSignOutRenter}
      />
    );
  }

  return (
    <LiveViewingSite
      renterSession={renterSession}
      initialResetToken={resetToken}
      onClearResetToken={clearResetToken}
      onRenterSessionChange={handleRenterSessionChange}
      onNavigate={navigate}
      onSignOutRenter={handleSignOutRenter}
    />
  );
}
