import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface PublicConfig {
  membershipFeeKobo: number;
  referralRatePercent: number;
  referralLevels: number;
  activationDay: number;
  amazonPageUrl: string;
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  facebookUrl: string | null;
  xUrl: string | null;
  linkedinUrl: string | null;
  ebookTitle: string;
  paystackConfigured: boolean;
}

export interface AdminInfo {
  id: number;
  email: string;
  fullName: string;
  role: 'super_admin' | 'editor';
}

interface AuthContextValue {
  publicConfig: PublicConfig;
  memberToken: string | null;
  setMemberToken: (token: string | null) => void;
  adminToken: string | null;
  adminInfo: AdminInfo | null;
  setAdminSession: (token: string | null, info: AdminInfo | null) => void;
  memberFetch: (url: string, init?: RequestInit) => Promise<Response>;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  refreshConfig: () => Promise<void>;
}

const DEFAULT_CONFIG: PublicConfig = {
  membershipFeeKobo: 100000,
  referralRatePercent: 20,
  referralLevels: 1,
  activationDay: 1,
  amazonPageUrl: 'https://www.amazon.com/s?k=CADEFO+Challenge+College',
  whatsappNumber: '2348030002233',
  contactEmail: 'secretariat@cadefo.org',
  contactPhone: '+234 803 000 2233',
  contactAddress: 'CADEFO House, Plot 14 Covenant Avenue, Ikeja, Lagos, Nigeria',
  facebookUrl: 'https://facebook.com/cadefoafrica',
  xUrl: 'https://x.com/cadefoafrica',
  linkedinUrl: 'https://linkedin.com/company/cadefoafrica',
  ebookTitle: 'Stewardship, Integrity & Enterprise: World Christian Business Club Handbook',
  paystackConfigured: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Auth tokens stay strictly in React memory (never persisted to localStorage/sessionStorage)
  const [memberToken, setMemberToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminInfo, setAdminInfo] = useState<AdminInfo | null>(null);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>(DEFAULT_CONFIG);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/config');
      if (res.ok) {
        const data = (await res.json()) as PublicConfig;
        setPublicConfig(data);
      }
    } catch {
      // Retain default config silently
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  const setAdminSession = useCallback((token: string | null, info: AdminInfo | null) => {
    setAdminToken(token);
    setAdminInfo(info);
  }, []);

  const memberFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (memberToken) headers.set('Authorization', `Bearer ${memberToken}`);
      if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [memberToken],
  );

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (adminToken) headers.set('Authorization', `Bearer ${adminToken}`);
      if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [adminToken],
  );

  return (
    <AuthContext.Provider
      value={{
        publicConfig,
        memberToken,
        setMemberToken,
        adminToken,
        adminInfo,
        setAdminSession,
        memberFetch,
        adminFetch,
        refreshConfig,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
