import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CreditCard,
  Download,
  FileText,
  Gift,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  Shield,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { CadefoCrest } from '../components/Layout.tsx';
import { useAuth, type AdminInfo } from '../lib/authContext.tsx';
import { signInWithGooglePopup } from '../lib/firebase.ts';
import { formatDate, formatNaira, usePageMeta } from '../lib/format.ts';

type AdminTab =
  | 'overview'
  | 'members'
  | 'payments'
  | 'referrals'
  | 'chaplains'
  | 'insurance'
  | 'posts'
  | 'messages'
  | 'settings'
  | 'users';

export function AdminDashboardPage() {
  usePageMeta('Admin Portal — CADEFO', 'Protected CADEFO administration dashboard.');

  const { adminToken, adminInfo, setAdminSession, adminFetch, refreshConfig } = useAuth();
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authErr, setAuthErr] = useState('');

  // Login / First-run setup forms
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [setupForm, setSetupForm] = useState({ fullName: '', email: '', password: '' });

  const [tab, setTab] = useState<AdminTab>('overview');
  const [notice, setNotice] = useState('');

  // Module data states
  const [overview, setOverview] = useState<{
    stats: Record<string, number>;
    recentLogs: Array<{ id: number; actor: string; action: string; details: string; createdAt: string }>;
  } | null>(null);
  const [membersList, setMembersList] = useState<Array<Record<string, unknown>>>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [resolveRefInput, setResolveRefInput] = useState<Record<number, string>>({});

  const [paymentsList, setPaymentsList] = useState<Array<Record<string, unknown>>>([]);
  const [manualPay, setManualPay] = useState({
    membershipNumberOrEmail: '',
    type: 'other' as 'membership' | 'renewal' | 'other',
    description: '',
    amountNaira: '',
    reference: '',
  });

  const [rewardsList, setRewardsList] = useState<Array<Record<string, unknown>>>([]);
  const [payoutRefInput, setPayoutRefInput] = useState<Record<number, string>>({});

  const [chaplainsList, setChaplainsList] = useState<Array<Record<string, unknown>>>([]);
  const [chaplainNotes, setChaplainNotes] = useState<Record<number, string>>({});

  const [insuranceData, setInsuranceData] = useState<{
    enrolments: Array<Record<string, unknown>>;
    claims: Array<Record<string, unknown>>;
  }>({ enrolments: [], claims: [] });
  const [claimNotes, setClaimNotes] = useState<Record<number, string>>({});

  const [postsList, setPostsList] = useState<Array<Record<string, unknown>>>([]);
  const [postEditor, setPostEditor] = useState({
    id: 0 as string | number,
    title: '',
    slug: '',
    category: 'News Bulletin',
    excerpt: '',
    body: '',
    coverUrl: '/src/assets/images/news_business_forum_1797423516524.jpg',
    author: 'CADEFO Secretariat',
    status: 'published',
    seoTitle: '',
    seoDescription: '',
  });

  const [messagesList, setMessagesList] = useState<Array<Record<string, unknown>>>([]);
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({});
  const [adminUsersList, setAdminUsersList] = useState<Array<Record<string, unknown>>>([]);
  const [newAdmin, setNewAdmin] = useState({
    fullName: '',
    email: '',
    role: 'editor' as 'super_admin' | 'editor',
    password: '',
  });
  const [outboxList, setOutboxList] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    fetch('/api/auth/admin/status')
      .then((r) => r.json())
      .then((d: { needsBootstrap?: boolean }) => setNeedsBootstrap(Boolean(d.needsBootstrap)))
      .catch(() => undefined)
      .finally(() => setAuthLoading(false));
  }, []);

  const loadTabData = useCallback(
    async (activeTab: AdminTab) => {
      if (!adminToken) return;
      setNotice('');
      if (activeTab === 'overview') {
        const res = await adminFetch('/api/admin/overview');
        if (res.ok) setOverview(await res.json());
      } else if (activeTab === 'members') {
        const res = await adminFetch(
          `/api/admin/members?search=${encodeURIComponent(memberSearch)}`,
        );
        if (res.ok) setMembersList(((await res.json()) as { members: [] }).members || []);
      } else if (activeTab === 'payments') {
        const res = await adminFetch('/api/admin/payments');
        if (res.ok) setPaymentsList(((await res.json()) as { payments: [] }).payments || []);
      } else if (activeTab === 'referrals') {
        const res = await adminFetch('/api/admin/referrals');
        if (res.ok) setRewardsList(((await res.json()) as { rewards: [] }).rewards || []);
      } else if (activeTab === 'chaplains') {
        const res = await adminFetch('/api/admin/chaplains');
        if (res.ok)
          setChaplainsList(((await res.json()) as { applications: [] }).applications || []);
      } else if (activeTab === 'insurance') {
        const res = await adminFetch('/api/admin/insurance');
        if (res.ok) setInsuranceData(await res.json());
      } else if (activeTab === 'posts') {
        const res = await adminFetch('/api/admin/posts');
        if (res.ok) setPostsList(((await res.json()) as { posts: [] }).posts || []);
      } else if (activeTab === 'messages') {
        const res = await adminFetch('/api/admin/messages');
        if (res.ok) setMessagesList(((await res.json()) as { messages: [] }).messages || []);
      } else if (activeTab === 'settings') {
        const [sRes, oRes] = await Promise.all([
          adminFetch('/api/admin/settings'),
          adminFetch('/api/admin/outbox'),
        ]);
        if (sRes.ok) setSettingsMap(((await sRes.json()) as { settings: Record<string, string> }).settings || {});
        if (oRes.ok) setOutboxList(((await oRes.json()) as { emails: [] }).emails || []);
      } else if (activeTab === 'users') {
        const res = await adminFetch('/api/admin/users');
        if (res.ok) setAdminUsersList(((await res.json()) as { users: [] }).users || []);
      }
    },
    [adminFetch, adminToken, memberSearch],
  );

  useEffect(() => {
    if (adminToken) {
      void loadTabData(tab);
    }
  }, [adminToken, loadTabData, tab]);

  async function handleBootstrap(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr('');
    const res = await fetch('/api/auth/admin/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(setupForm),
    });
    const data = (await res.json()) as { token?: string; admin?: AdminInfo; error?: string };
    if (!res.ok || !data.token || !data.admin) {
      setAuthErr(data.error || 'Could not claim Super Admin account.');
      return;
    }
    setNeedsBootstrap(false);
    setAdminSession(data.token, data.admin);
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr('');
    const res = await fetch('/api/auth/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginForm),
    });
    const data = (await res.json()) as { token?: string; admin?: AdminInfo; error?: string };
    if (!res.ok || !data.token || !data.admin) {
      setAuthErr(data.error || 'Invalid credentials.');
      return;
    }
    setAdminSession(data.token, data.admin);
  }

  async function handleGoogleAdminSignIn() {
    setAuthErr('');
    try {
      const cred = await signInWithGooglePopup();
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/admin/firebase', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = (await res.json()) as { token?: string; admin?: AdminInfo; error?: string };
      if (!res.ok || !data.token || !data.admin) {
        setAuthErr(data.error || 'Google sign-in is not authorised for admin.');
        return;
      }
      setNeedsBootstrap(false);
      setAdminSession(data.token, data.admin);
    } catch (err: unknown) {
      setAuthErr(err instanceof Error ? err.message : 'Google sign-in cancelled.');
    }
  }

  async function downloadProtectedFile(url: string, filename: string) {
    const res = await adminFetch(url);
    if (!res.ok) return;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(objUrl);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F3]">
        <p className="text-sm text-stone-600">Loading Admin Portal...</p>
      </div>
    );
  }

  if (!adminToken || !adminInfo) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E5DFD3] rounded-2xl p-7 sm:p-9 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CadefoCrest className="w-7 h-7" />
              <span className="font-serif text-xl font-bold text-[#144024]">CADEFO Admin</span>
            </div>
            <Link to="/" className="text-xs font-semibold text-stone-500 hover:text-[#144024]">
              Public Site
            </Link>
          </div>

          {authErr && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {authErr}
            </p>
          )}

          {needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                  First-Run Admin Setup
                </p>
                <h1 className="font-serif text-2xl font-semibold text-[#144024] mt-1">
                  Claim Super Admin Account
                </h1>
                <p className="text-xs text-stone-600 mt-1">
                  Create the initial CADEFO Super Admin credentials. This setup locks automatically
                  once claimed.
                </p>
              </div>
              <input
                type="text"
                required
                autoComplete="name"
                placeholder="Full Name"
                value={setupForm.fullName}
                onChange={(e) => setSetupForm({ ...setupForm, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="email"
                required
                autoComplete="username"
                placeholder="Admin Email"
                value={setupForm.email}
                onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Password (min 8 characters)"
                value={setupForm.password}
                onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer"
              >
                Create Super Admin & Enter
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <h1 className="font-serif text-2xl font-semibold text-[#144024]">
                  Staff Sign In
                </h1>
                <p className="text-xs text-stone-600 mt-1">
                  Sign in with your CADEFO Super Admin or Editor credentials.
                </p>
              </div>
              <input
                type="email"
                required
                autoComplete="username"
                placeholder="Admin Email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="Password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer"
              >
                Sign In to Admin
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={handleGoogleAdminSignIn}
              className="w-full py-2.5 rounded-lg border border-stone-300 hover:bg-stone-50 text-stone-800 text-sm font-semibold cursor-pointer"
            >
              Sign in with Google Workspace
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isSuperAdmin = adminInfo.role === 'super_admin';
  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; superOnly?: boolean }> =
    [
      { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'members', label: 'Members', icon: <Users className="w-4 h-4" />, superOnly: true },
      { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" />, superOnly: true },
      { id: 'referrals', label: 'Referrals & Payouts', icon: <Gift className="w-4 h-4" />, superOnly: true },
      { id: 'chaplains', label: 'Chaplains', icon: <HeartHandshake className="w-4 h-4" />, superOnly: true },
      { id: 'insurance', label: 'Insurance', icon: <ShieldCheck className="w-4 h-4" />, superOnly: true },
      { id: 'posts', label: 'Blog & News', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'messages', label: 'Messages', icon: <Mail className="w-4 h-4" />, superOnly: true },
      { id: 'settings', label: 'Settings & Emails', icon: <Settings className="w-4 h-4" />, superOnly: true },
      { id: 'users', label: 'Admin Users', icon: <UserCog className="w-4 h-4" />, superOnly: true },
    ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F3]">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0B180F] text-stone-200 shrink-0 flex flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between lg:justify-start gap-2.5 pb-5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <CadefoCrest className="w-7 h-7" />
              <span className="font-serif text-lg font-bold text-white">CADEFO Admin</span>
            </div>
            <Link to="/" className="lg:hidden text-xs text-[#E5C158]">
              Public Site
            </Link>
          </div>

          <nav className="mt-5 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems
              .filter((item) => !item.superOnly || isSuperAdmin)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    tab === item.id
                      ? 'bg-[#8F650D] text-white'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
          </nav>
        </div>

        <div className="hidden lg:block pt-5 border-t border-white/10 space-y-3 text-xs">
          <div>
            <p className="font-semibold text-white">{adminInfo.fullName}</p>
            <p className="text-stone-400">
              {adminInfo.email} · {adminInfo.role}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <Link to="/" className="text-[#E5C158] hover:underline">
              View Public Site
            </Link>
            <button
              type="button"
              onClick={() => setAdminSession(null, null)}
              className="inline-flex items-center gap-1 text-stone-300 hover:text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">
        {notice && (
          <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-sm font-medium">
            {notice}
          </div>
        )}

        {/* 1. OVERVIEW */}
        {tab === 'overview' && overview && (
          <div className="space-y-8">
            <div>
              <h1 className="font-serif text-3xl font-semibold text-[#144024]">
                Foundation Overview
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                Live operational metrics across the World Christian Business Club, Chaplaincy, and
                Insurance Group.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { label: 'Total Members', val: overview.stats['totalMembers'] },
                { label: 'Active Members', val: overview.stats['activeMembers'] },
                {
                  label: 'Revenue This Month',
                  val: formatNaira(overview.stats['revenueThisMonthKobo'] || 0),
                },
                {
                  label: 'Pending / Activated Rewards',
                  val: formatNaira(overview.stats['pendingRewardsKobo'] || 0),
                },
                { label: 'New Chaplain Applications', val: overview.stats['newChaplainApplications'] },
                { label: 'Open Insurance Claims', val: overview.stats['openInsuranceClaims'] },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-[#E5DFD3] rounded-2xl p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    {stat.label}
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#144024] mt-2 tabular-nums">
                    {stat.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6">
              <h2 className="font-serif text-xl font-semibold text-[#144024] mb-4">
                Recent Audit Log
              </h2>
              <div className="divide-y divide-stone-100 text-sm">
                {overview.recentLogs.length === 0 ? (
                  <p className="text-stone-500 py-4">No audit events recorded yet.</p>
                ) : (
                  overview.recentLogs.map((log) => (
                    <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
                      <div>
                        <span className="font-semibold text-[#144024]">{log.action}</span>
                        <span className="text-stone-500"> — {log.details}</span>
                      </div>
                      <span className="text-xs text-stone-500 font-mono">
                        {log.actor} · {formatDate(log.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. MEMBERS */}
        {tab === 'members' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="font-serif text-3xl font-semibold text-[#144024]">
                Business Club Members
              </h1>
              <div className="flex flex-wrap gap-3">
                <input
                  type="search"
                  placeholder="Search name, ID, email..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                />
                <button
                  type="button"
                  onClick={() => downloadProtectedFile('/api/admin/members/export.csv', 'cadefo-members.csv')}
                  className="px-4 py-2 rounded-lg bg-[#144024] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Membership ID</th>
                    <th className="py-2.5 pr-4">Full Name</th>
                    <th className="py-2.5 pr-4">Contact</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Introducer</th>
                    <th className="py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {membersList.map((m) => {
                    const id = Number(m['id']);
                    const status = String(m['status']);
                    const resolved = Boolean(m['referrerResolved']);
                    return (
                      <tr key={id}>
                        <td className="py-3 pr-4 font-mono font-semibold text-[#144024]">
                          {String(m['membershipNumber'] || 'Pending')}
                        </td>
                        <td className="py-3 pr-4 font-medium">{String(m['fullName'])}</td>
                        <td className="py-3 pr-4 text-xs text-stone-600">
                          {String(m['email'])}
                          <br />
                          {String(m['phone'])}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-xs">{status}</td>
                        <td className="py-3 pr-4 text-xs">
                          {resolved ? (
                            <span className="text-stone-600">
                              {m['referrerMemberId'] ? `Member #${m['referrerMemberId']}` : 'Direct'}
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                placeholder="CADEFO-000001"
                                value={resolveRefInput[id] || ''}
                                onChange={(e) =>
                                  setResolveRefInput({ ...resolveRefInput, [id]: e.target.value })
                                }
                                className="px-2 py-1 border border-amber-300 rounded text-xs w-28 font-mono"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await adminFetch(`/api/admin/members/${id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({
                                      referrerMembershipNumber: resolveRefInput[id],
                                    }),
                                  });
                                  if (res.ok) {
                                    setNotice('Referrer matched.');
                                    void loadTabData('members');
                                  }
                                }}
                                className="px-2 py-1 bg-[#8F650D] text-white rounded text-xs cursor-pointer"
                              >
                                Match “{String(m['referrerNameText'] || '')}”
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextStatus = status === 'suspended' ? 'active' : 'suspended';
                              await adminFetch(`/api/admin/members/${id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: nextStatus }),
                              });
                              void loadTabData('members');
                            }}
                            className="text-xs font-semibold text-[#144024] hover:text-[#8F650D] cursor-pointer"
                          >
                            {status === 'suspended' ? 'Reactivate' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PAYMENTS */}
        {tab === 'payments' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="font-serif text-3xl font-semibold text-[#144024]">
                Payments & Manual Entries
              </h1>
              <button
                type="button"
                onClick={() =>
                  downloadProtectedFile('/api/admin/payments/export.csv', 'cadefo-payments.csv')
                }
                className="px-4 py-2 rounded-lg bg-[#144024] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer w-fit"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await adminFetch('/api/admin/payments/manual', {
                  method: 'POST',
                  body: JSON.stringify(manualPay),
                });
                if (res.ok) {
                  setNotice('Manual payment recorded and confirmed.');
                  setManualPay({
                    membershipNumberOrEmail: '',
                    type: 'other',
                    description: '',
                    amountNaira: '',
                    reference: '',
                  });
                  void loadTabData('payments');
                }
              }}
              className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-serif text-lg font-semibold text-[#144024]">
                Record Manual Bank Transfer / Other Payment (Levies & Donations)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  required
                  placeholder="CADEFO-000001 or Email"
                  value={manualPay.membershipNumberOrEmail}
                  onChange={(e) =>
                    setManualPay({ ...manualPay, membershipNumberOrEmail: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <select
                  value={manualPay.type}
                  onChange={(e) =>
                    setManualPay({
                      ...manualPay,
                      type: e.target.value as 'membership' | 'renewal' | 'other',
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                >
                  <option value="other">Other Payment (Admin)</option>
                  <option value="membership">Membership Fee</option>
                  <option value="renewal">Annual Renewal</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Description"
                  value={manualPay.description}
                  onChange={(e) => setManualPay({ ...manualPay, description: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="number"
                  required
                  min={100}
                  placeholder="Amount (₦)"
                  value={manualPay.amountNaira}
                  onChange={(e) => setManualPay({ ...manualPay, amountNaira: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Bank Ref #"
                  value={manualPay.reference}
                  onChange={(e) => setManualPay({ ...manualPay, reference: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#8F650D] text-white text-sm font-semibold cursor-pointer"
              >
                Record & Confirm Payment
              </button>
            </form>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Member</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Description</th>
                    <th className="py-2.5 pr-4 text-right">Amount</th>
                    <th className="py-2.5 pr-4">Reference</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {paymentsList.map((p) => (
                    <tr key={Number(p['id'])}>
                      <td className="py-3 pr-4 whitespace-nowrap text-stone-600">
                        {formatDate(String(p['paidAt'] || p['createdAt']))}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="font-medium">{String(p['memberName'])}</span>
                        <br />
                        <span className="font-mono text-xs text-stone-500">
                          {String(p['membershipNumber'] || 'Pending')}
                        </span>
                      </td>
                      <td className="py-3 pr-4">{String(p['type'])}</td>
                      <td className="py-3 pr-4">{String(p['description'])}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">
                        {formatNaira(Number(p['amountKobo']))}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{String(p['gatewayReference'])}</td>
                      <td className="py-3 font-semibold text-xs">{String(p['status'])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. REFERRALS & PAYOUTS */}
        {tab === 'referrals' && (
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-[#144024]">
                  Referrals & 20% Reward Ledger
                </h1>
                <p className="text-sm text-stone-600 mt-1">
                  Run the monthly activation batch or mark activated rewards as paid via bank
                  transfer.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await adminFetch('/api/admin/referrals/activate', {
                      method: 'POST',
                      body: JSON.stringify({ includeCurrentMonth: false }),
                    });
                    const d = (await res.json()) as { activatedCount: number };
                    setNotice(`Monthly activation complete: ${d.activatedCount} reward(s) activated.`);
                    void loadTabData('referrals');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
                >
                  Run Monthly Activation
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await adminFetch('/api/admin/referrals/activate', {
                      method: 'POST',
                      body: JSON.stringify({ includeCurrentMonth: true }),
                    });
                    const d = (await res.json()) as { activatedCount: number };
                    setNotice(
                      `Activated ${d.activatedCount} pending reward(s) including current month.`,
                    );
                    void loadTabData('referrals');
                  }}
                  className="px-4 py-2 rounded-lg border border-[#144024] text-[#144024] text-sm font-semibold cursor-pointer"
                >
                  Activate All Pending
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadProtectedFile(
                      '/api/admin/referrals/export.csv',
                      'cadefo-referral-payouts.csv',
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#8F650D] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export Payouts CSV
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Referrer</th>
                    <th className="py-2.5 pr-4">Bank Account</th>
                    <th className="py-2.5 pr-4">Introduced</th>
                    <th className="py-2.5 pr-4 text-right">Reward</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Payout Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rewardsList.map((r) => {
                    const id = Number(r['id']);
                    const st = String(r['status']);
                    return (
                      <tr key={id}>
                        <td className="py-3 pr-4">
                          <span className="font-medium">{String(r['referrerName'])}</span>
                          <br />
                          <span className="font-mono text-xs text-stone-500">
                            {String(r['referrerNumber'])}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-stone-600">
                          {String(r['referrerBank'])}
                        </td>
                        <td className="py-3 pr-4">{String(r['referredName'])}</td>
                        <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums">
                          {formatNaira(Number(r['rewardKobo']))}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-xs">{st}</td>
                        <td className="py-3">
                          {st === 'activated' ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                placeholder="Bank Ref"
                                value={payoutRefInput[id] || ''}
                                onChange={(e) =>
                                  setPayoutRefInput({ ...payoutRefInput, [id]: e.target.value })
                                }
                                className="px-2 py-1 border border-stone-300 rounded text-xs w-24"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await adminFetch(`/api/admin/referrals/${id}/pay`, {
                                    method: 'POST',
                                    body: JSON.stringify({ payoutReference: payoutRefInput[id] }),
                                  });
                                  if (res.ok) {
                                    setNotice('Marked reward as paid.');
                                    void loadTabData('referrals');
                                  }
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Mark Paid
                              </button>
                            </div>
                          ) : st === 'paid' ? (
                            <span className="font-mono text-xs text-emerald-700">
                              Paid ({String(r['payoutReference'] || '')})
                            </span>
                          ) : (
                            <span className="text-xs text-stone-500">
                              Activates {String(r['activateOn'])}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. CHAPLAIN APPLICATIONS */}
        {tab === 'chaplains' && (
          <div className="space-y-6">
            <h1 className="font-serif text-3xl font-semibold text-[#144024]">
              Chaplaincy Applications
            </h1>
            <div className="space-y-4">
              {chaplainsList.length === 0 ? (
                <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-stone-500 text-sm">
                  No chaplaincy applications submitted yet.
                </div>
              ) : (
                chaplainsList.map((c) => {
                  const id = Number(c['id']);
                  return (
                    <div
                      key={id}
                      className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h2 className="font-serif text-xl font-semibold text-[#144024]">
                            {String(c['fullName'])} — {String(c['ministerialPosition'])}
                          </h2>
                          <p className="text-xs text-stone-600">
                            {String(c['church'])} ({String(c['denomination'])}) ·{' '}
                            {String(c['state'])}, {String(c['country'])} · {String(c['email'])} ·{' '}
                            {String(c['phone'])}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {Boolean(c['cvUrl']) && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadProtectedFile(
                                  String(c['cvUrl']),
                                  `chaplain-cv-${id}.pdf`,
                                )
                              }
                              className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              View CV PDF
                            </button>
                          )}
                          <select
                            value={String(c['status'])}
                            onChange={async (e) => {
                              await adminFetch(`/api/admin/chaplains/${id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: e.target.value,
                                  notes: chaplainNotes[id] ?? c['notes'],
                                }),
                              });
                              setNotice('Chaplain application updated.');
                              void loadTabData('chaplains');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold bg-white"
                          >
                            {['New', 'Reviewing', 'Approved', 'Declined'].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <p className="text-sm text-stone-700">{String(c['reason'])}</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Internal board notes..."
                          value={chaplainNotes[id] ?? String(c['notes'] || '')}
                          onChange={(e) =>
                            setChaplainNotes({ ...chaplainNotes, [id]: e.target.value })
                          }
                          className="flex-1 px-3 py-1.5 rounded-lg border border-stone-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await adminFetch(`/api/admin/chaplains/${id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: c['status'],
                                notes: chaplainNotes[id] ?? '',
                              }),
                            });
                            setNotice('Notes saved.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#144024] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 6. INSURANCE */}
        {tab === 'insurance' && (
          <div className="space-y-8">
            <h1 className="font-serif text-3xl font-semibold text-[#144024]">
              Members’ Life Insurance Group
            </h1>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                Group Enrolment Requests
              </h2>
              {insuranceData.enrolments.length === 0 ? (
                <p className="text-sm text-stone-500">No group enrolment requests yet.</p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {insuranceData.enrolments.map((en) => {
                    const id = Number(en['id']);
                    return (
                      <div
                        key={id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[#144024]">
                            {String(en['memberName'])} ({String(en['membershipNumber'])})
                          </p>
                          <p className="text-xs text-stone-600">
                            Next of Kin: {String(en['nextOfKinName'])} (
                            {String(en['nextOfKinRelationship'])}) · {String(en['nextOfKinPhone'])}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#8F650D]">
                            {String(en['status'])}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/admin/insurance/members/${id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'Approved' }),
                              });
                              setNotice('Insurance enrolment approved.');
                              void loadTabData('insurance');
                            }}
                            className="px-3 py-1 rounded bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/admin/insurance/members/${id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'Rejected' }),
                              });
                              void loadTabData('insurance');
                            }}
                            className="px-3 py-1 rounded border border-stone-300 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                Submitted Insurance Claims
              </h2>
              {insuranceData.claims.length === 0 ? (
                <p className="text-sm text-stone-500">No claims submitted yet.</p>
              ) : (
                <div className="space-y-4">
                  {insuranceData.claims.map((cl) => {
                    const id = Number(cl['id']);
                    const docs = (cl['documents'] as Array<{ name: string; url: string }>) || [];
                    return (
                      <div key={id} className="border border-stone-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-bold text-[#144024]">
                              {String(cl['claimReference'])} — {String(cl['claimType'])}
                            </p>
                            <p className="text-xs text-stone-600">
                              Member: {String(cl['affectedMemberName'])} (
                              {String(cl['membershipNumber'])}) · Incident:{' '}
                              {String(cl['incidentDate'])} at {String(cl['incidentPlace'])}
                            </p>
                          </div>
                          <select
                            value={String(cl['status'])}
                            onChange={async (e) => {
                              await adminFetch(`/api/admin/insurance/claims/${id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: e.target.value,
                                  notes: claimNotes[id] ?? cl['notes'],
                                }),
                              });
                              setNotice('Claim status updated and member notified.');
                              void loadTabData('insurance');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold bg-white"
                          >
                            {[
                              'Submitted',
                              'Under Review',
                              'More Information Needed',
                              'Approved',
                              'Rejected',
                              'Paid',
                            ].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <p className="text-sm text-stone-700">{String(cl['description'])}</p>
                        {docs.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {docs.map((doc) => (
                              <button
                                key={doc.url}
                                type="button"
                                onClick={() => downloadProtectedFile(doc.url, doc.name)}
                                className="px-2.5 py-1 rounded border border-stone-300 text-xs font-medium text-[#144024] cursor-pointer"
                              >
                                Document: {doc.name}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Committee note to member..."
                            value={claimNotes[id] ?? String(cl['notes'] || '')}
                            onChange={(e) => setClaimNotes({ ...claimNotes, [id]: e.target.value })}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-stone-300 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/admin/insurance/claims/${id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: cl['status'],
                                  notes: claimNotes[id] ?? '',
                                }),
                              });
                              setNotice('Claim note saved.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#144024] text-white text-xs font-semibold cursor-pointer"
                          >
                            Update Note
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 7. BLOG & NEWS */}
        {tab === 'posts' && (
          <div className="space-y-8">
            <h1 className="font-serif text-3xl font-semibold text-[#144024]">
              News Bulletin & Blog Editor
            </h1>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const isEdit = Boolean(postEditor.id);
                const url = isEdit
                  ? `/api/admin/posts/${encodeURIComponent(String(postEditor.id))}`
                  : '/api/admin/posts';
                const res = await adminFetch(url, {
                  method: isEdit ? 'PATCH' : 'POST',
                  body: JSON.stringify(postEditor),
                });
                if (res.ok) {
                  setNotice(isEdit ? 'Post updated.' : 'Post published.');
                  setPostEditor({
                    id: 0,
                    title: '',
                    slug: '',
                    category: 'News Bulletin',
                    excerpt: '',
                    body: '',
                    coverUrl: '/src/assets/images/news_business_forum_1797423516524.jpg',
                    author: 'CADEFO Secretariat',
                    status: 'published',
                    seoTitle: '',
                    seoDescription: '',
                  });
                  void loadTabData('posts');
                }
              }}
              className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                {postEditor.id ? 'Edit Article' : 'Create New Article'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Article Title *"
                  value={postEditor.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setPostEditor((p) => ({
                      ...p,
                      title,
                      slug: p.id
                        ? p.slug
                        : title
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/^-|-$/g, ''),
                    }));
                  }}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="URL Slug *"
                  value={postEditor.slug}
                  onChange={(e) => setPostEditor({ ...postEditor, slug: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 font-mono text-sm"
                />
                <select
                  value={postEditor.category}
                  onChange={(e) => setPostEditor({ ...postEditor, category: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
                >
                  <option value="News Bulletin">News Bulletin</option>
                  <option value="Blog">Blog</option>
                  <option value="Announcements">Announcements</option>
                  <option value="Insurance">Insurance</option>
                </select>
                <select
                  value={postEditor.status}
                  onChange={(e) => setPostEditor({ ...postEditor, status: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Author"
                  value={postEditor.author}
                  onChange={(e) => setPostEditor({ ...postEditor, author: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="Cover Image URL"
                  value={postEditor.coverUrl}
                  onChange={(e) => setPostEditor({ ...postEditor, coverUrl: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
              </div>
              <textarea
                required
                rows={2}
                placeholder="Short Excerpt *"
                value={postEditor.excerpt}
                onChange={(e) => setPostEditor({ ...postEditor, excerpt: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <textarea
                required
                rows={6}
                placeholder="Article Body (separate paragraphs with blank lines) *"
                value={postEditor.body}
                onChange={(e) => setPostEditor({ ...postEditor, body: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="SEO Title (optional)"
                  value={postEditor.seoTitle}
                  onChange={(e) => setPostEditor({ ...postEditor, seoTitle: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="SEO Meta Description (optional)"
                  value={postEditor.seoDescription}
                  onChange={(e) => setPostEditor({ ...postEditor, seoDescription: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
                >
                  {postEditor.id ? 'Save Article Changes' : 'Publish Article'}
                </button>
                {postEditor.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setPostEditor({
                        id: 0,
                        title: '',
                        slug: '',
                        category: 'News Bulletin',
                        excerpt: '',
                        body: '',
                        coverUrl: '/src/assets/images/news_business_forum_1797423516524.jpg',
                        author: 'CADEFO Secretariat',
                        status: 'published',
                        seoTitle: '',
                        seoDescription: '',
                      })
                    }
                    className="px-4 py-2.5 rounded-lg border border-stone-300 text-sm cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 divide-y divide-stone-100">
              {postsList.map((p) => {
                const id = String(p['id'] ?? '');
                return (
                  <div
                    key={id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-[#144024]">{String(p['title'])}</p>
                      <p className="text-xs text-stone-500">
                        {String(p['category'])} · {String(p['status'])} · /news/{String(p['slug'])}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() =>
                          setPostEditor({
                            id,
                            title: String(p['title']),
                            slug: String(p['slug']),
                            category: String(p['category']),
                            excerpt: String(p['excerpt']),
                            body: String(p['body']),
                            coverUrl: String(p['coverUrl'] || ''),
                            author: String(p['author']),
                            status: String(p['status']),
                            seoTitle: String(p['seoTitle'] || ''),
                            seoDescription: String(p['seoDescription'] || ''),
                          })
                        }
                        className="text-[#144024] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
                          void loadTabData('posts');
                        }}
                        className="text-red-700 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 8. MESSAGES */}
        {tab === 'messages' && (
          <div className="space-y-6">
            <h1 className="font-serif text-3xl font-semibold text-[#144024]">
              Contact Form Submissions
            </h1>
            <div className="space-y-4">
              {messagesList.length === 0 ? (
                <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-sm text-stone-500">
                  No messages yet.
                </div>
              ) : (
                messagesList.map((msg) => {
                  const id = Number(msg['id']);
                  return (
                    <div key={id} className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-2">
                      <div className="flex flex-wrap justify-between gap-2">
                        <p className="font-semibold text-[#144024]">
                          {String(msg['subject'])} — {String(msg['name'])}
                        </p>
                        <select
                          value={String(msg['status'])}
                          onChange={async (e) => {
                            await adminFetch(`/api/admin/messages/${id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: e.target.value }),
                            });
                            void loadTabData('messages');
                          }}
                          className="px-2.5 py-1 rounded border border-stone-300 text-xs bg-white"
                        >
                          <option value="unread">unread</option>
                          <option value="read">read</option>
                          <option value="replied">replied</option>
                        </select>
                      </div>
                      <p className="text-xs text-stone-500">
                        {String(msg['email'])} · {String(msg['phone'] || 'No phone')} ·{' '}
                        {formatDate(String(msg['createdAt']))}
                      </p>
                      <p className="text-sm text-stone-700 pt-1">{String(msg['message'])}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 9. SETTINGS & OUTBOX */}
        {tab === 'settings' && (
          <div className="space-y-8">
            <h1 className="font-serif text-3xl font-semibold text-[#144024]">
              Foundation Settings & Email Outbox
            </h1>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await adminFetch('/api/admin/settings', {
                  method: 'PUT',
                  body: JSON.stringify({ settings: settingsMap }),
                });
                if (res.ok) {
                  await refreshConfig();
                  setNotice('Settings saved across public site and member billing.');
                }
              }}
              className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { key: 'membership_fee_kobo', label: 'Membership Fee (Kobo, 100000 = ₦1,000)' },
                  { key: 'referral_rate_percent', label: 'Referral Reward (%)' },
                  { key: 'referral_levels', label: 'Referral Levels (1 = Direct)' },
                  { key: 'activation_day', label: 'Monthly Activation Day (1-28)' },
                  { key: 'amazon_page_url', label: 'Challenge College Amazon URL' },
                  { key: 'whatsapp_number', label: 'WhatsApp Number (digits)' },
                  { key: 'contact_email', label: 'Secretariat Email' },
                  { key: 'contact_phone', label: 'Secretariat Phone' },
                  { key: 'contact_address', label: 'Office Address' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={settingsMap[field.key] || ''}
                      onChange={(e) =>
                        setSettingsMap({ ...settingsMap, [field.key]: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Email Templates (JSON)
                </label>
                <textarea
                  rows={4}
                  value={settingsMap['email_templates'] || ''}
                  onChange={(e) =>
                    setSettingsMap({ ...settingsMap, email_templates: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
              >
                Save Settings
              </button>
            </form>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-3">
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                Recent Transactional Emails (Outbox)
              </h2>
              <div className="divide-y divide-stone-100 text-xs">
                {outboxList.map((em) => (
                  <div key={Number(em['id'])} className="py-2.5">
                    <p className="font-semibold text-[#144024]">
                      To: {String(em['toEmail'])} · {String(em['subject'])} ({String(em['status'])})
                    </p>
                    <p className="text-stone-600 mt-0.5 line-clamp-2">{String(em['bodyPreview'])}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 10. ADMIN USERS */}
        {tab === 'users' && (
          <div className="space-y-6">
            <h1 className="font-serif text-3xl font-semibold text-[#144024]">
              Admin Users & Roles
            </h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await adminFetch('/api/admin/users', {
                  method: 'POST',
                  body: JSON.stringify(newAdmin),
                });
                if (res.ok) {
                  setNotice('Administrator added.');
                  setNewAdmin({ fullName: '', email: '', role: 'editor', password: '' });
                  void loadTabData('users');
                }
              }}
              className="bg-white border border-[#E5DFD3] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newAdmin.fullName}
                onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <select
                value={newAdmin.role}
                onChange={(e) =>
                  setNewAdmin({ ...newAdmin, role: e.target.value as 'super_admin' | 'editor' })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              >
                <option value="editor">Editor (Blog & News only)</option>
                <option value="super_admin">Super Admin (Full access)</option>
              </select>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password (min 8 chars)"
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
              >
                Add Admin
              </button>
            </form>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 divide-y divide-stone-100">
              {adminUsersList.map((u) => {
                const id = Number(u['id']);
                return (
                  <div key={id} className="py-3 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <Shield className="w-4 h-4 text-[#8F650D]" />
                      <div>
                        <p className="font-semibold text-[#144024]">{String(u['fullName'])}</p>
                        <p className="text-xs text-stone-500">
                          {String(u['email'])} · {String(u['role'])}
                        </p>
                      </div>
                    </div>
                    {id !== adminInfo.id && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
                          void loadTabData('users');
                        }}
                        className="text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
