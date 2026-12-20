import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../lib/authContext.tsx';
import { formatDate, formatNaira, usePageMeta } from '../lib/format.ts';

interface DashboardData {
  member: {
    id: number;
    membershipNumber: string;
    fullName: string;
    email: string;
    phone: string;
    address: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    occupation: string | null;
    church: string | null;
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
    status: string;
    joinedAt: string | null;
    expiresAt: string | null;
  };
  summary: {
    feeDueKobo: number;
    feePaidKobo: number;
    otherPaidKobo: number;
    annualFeeKobo: number;
  };
  payments: Array<{
    id: number;
    type: string;
    description: string;
    amountKobo: number;
    gateway: string;
    gatewayReference: string;
    status: string;
    paidAt: string | null;
    createdAt: string;
  }>;
  referrals: {
    people: Array<{
      id: number;
      fullName: string;
      membershipNumber: string | null;
      status: string;
      joinedAt: string | null;
      createdAt: string;
    }>;
    rewards: Array<{
      id: number;
      rewardKobo: number;
      status: string;
      activateOn: string;
      payoutReference: string | null;
    }>;
    totals: {
      pendingKobo: number;
      activatedKobo: number;
      paidKobo: number;
    };
  };
  insurance: {
    membership: { status: string } | null;
    claims: Array<{ id: number; claimReference: string; status: string }>;
  };
  ebookDownloadUrl: string;
}

export function MemberDashboardPage() {
  usePageMeta(
    'Member Dashboard — World Christian Business Club (CADEFO)',
    'View your Membership Number, fees due, fees paid, payment receipts, E-Book download, and 20% referral rewards.',
  );

  const { memberToken, setMemberToken, memberFetch } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [profileForm, setProfileForm] = useState({
    phone: '',
    address: '',
    city: '',
    state: '',
    country: 'Nigeria',
    occupation: '',
    church: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
  });
  const [profileMsg, setProfileMsg] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');

  const [renewCheckout, setRenewCheckout] = useState<{
    reference: string;
    amountKobo: number;
  } | null>(null);

  const [receiptModal, setReceiptModal] = useState<{
    receiptNumber: string;
    memberName: string;
    membershipNumber: string;
    description: string;
    amountFormatted: string;
    reference: string;
    status: string;
    paidAt: string;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!memberToken) return;
    setLoading(true);
    try {
      const res = await memberFetch('/api/member/dashboard');
      if (res.status === 401) {
        setMemberToken(null);
        navigate('/business-club/login');
        return;
      }
      const json = (await res.json()) as DashboardData & { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to load dashboard.');
      setData(json);
      setProfileForm({
        phone: json.member.phone || '',
        address: json.member.address || '',
        city: json.member.city || '',
        state: json.member.state || '',
        country: json.member.country || 'Nigeria',
        occupation: json.member.occupation || '',
        church: json.member.church || '',
        bankName: json.member.bankName || '',
        accountNumber: json.member.accountNumber || '',
        accountName: json.member.accountName || '',
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load account.');
    } finally {
      setLoading(false);
    }
  }, [memberFetch, memberToken, navigate, setMemberToken]);

  useEffect(() => {
    if (!memberToken) {
      navigate('/business-club/login');
      return;
    }
    const ref = searchParams.get('reference');
    if (ref) {
      fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: ref }),
      }).finally(() => void loadDashboard());
    } else {
      void loadDashboard();
    }
  }, [loadDashboard, memberToken, navigate, searchParams]);

  async function handleRenew() {
    setError('');
    const res = await memberFetch('/api/member/renew', { method: 'POST' });
    const json = (await res.json()) as {
      mode?: string;
      authorizationUrl?: string;
      reference?: string;
      amountKobo?: number;
      error?: string;
    };
    if (!res.ok) {
      setError(json.error || 'Unable to start renewal.');
      return;
    }
    if (json.mode === 'paystack' && json.authorizationUrl) {
      window.location.href = json.authorizationUrl;
      return;
    }
    if (json.reference && json.amountKobo) {
      setRenewCheckout({ reference: json.reference, amountKobo: json.amountKobo });
    }
  }

  async function confirmRenewPayment() {
    if (!renewCheckout) return;
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: renewCheckout.reference }),
    });
    if (res.ok) {
      setRenewCheckout(null);
      await loadDashboard();
    }
  }

  async function openReceipt(paymentId: number) {
    const res = await memberFetch(`/api/payments/${paymentId}/receipt`);
    if (res.ok) {
      setReceiptModal(await res.json());
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg('');
    const res = await memberFetch('/api/member/profile', {
      method: 'PATCH',
      body: JSON.stringify(profileForm),
    });
    if (res.ok) {
      setProfileMsg('Profile and bank payout details saved.');
      await loadDashboard();
    } else {
      setProfileMsg('Could not update profile.');
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg('');
    const res = await memberFetch('/api/member/change-password', {
      method: 'POST',
      body: JSON.stringify(pwForm),
    });
    const json = (await res.json()) as { message?: string; error?: string };
    setPwMsg(res.ok ? json.message || 'Password updated.' : json.error || 'Failed.');
    if (res.ok) setPwForm({ currentPassword: '', newPassword: '' });
  }

  if (loading) {
    return (
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-44 bg-white border border-[#E5DFD3] rounded-2xl animate-pulse" />
      </section>
    );
  }

  if (!data) {
    return (
      <section className="py-16 max-w-2xl mx-auto px-4 text-center">
        <p className="text-red-700">{error || 'Unable to load member dashboard.'}</p>
      </section>
    );
  }

  const { member, summary, payments, referrals, insurance, ebookDownloadUrl } = data;
  const referralShareLink = `${window.location.origin}/business-club/join?ref=${encodeURIComponent(
    member.membershipNumber,
  )}`;

  const daysToExpiry = member.expiresAt
    ? Math.ceil((new Date(member.expiresAt).getTime() - Date.now()) / 86400000)
    : 365;
  const canRenew = member.status === 'expired' || daysToExpiry <= 30;

  return (
    <section className="py-10 lg:py-14 bg-[#FAF8F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Member Identity Header */}
        <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
              <span className="font-semibold uppercase tracking-widest text-[#8F650D]">
                World Christian Business Club
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  member.status === 'active' ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                Status: {member.status.toUpperCase()}
              </span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#144024] mt-1">
              {member.fullName}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-stone-600">
              <div className="inline-flex items-center gap-2 bg-[#FAF8F3] border border-[#E5DFD3] rounded-lg px-3 py-1.5">
                <span className="font-mono font-bold text-[#144024]">
                  {member.membershipNumber}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(member.membershipNumber);
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 1800);
                  }}
                  className="text-xs font-semibold text-[#8F650D] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  {copiedId ? 'Copied' : 'Copy'}
                </button>
              </div>
              <span>Joined: {formatDate(member.joinedAt)}</span>
              <span>Expires: {formatDate(member.expiresAt)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={ebookDownloadUrl}
              className="px-4 py-2.5 rounded-lg bg-[#8F650D] hover:bg-[#755108] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download E-Book
            </a>
            {canRenew && (
              <button
                type="button"
                onClick={handleRenew}
                className="px-4 py-2.5 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Renew ({formatNaira(summary.annualFeeKobo)})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMemberToken(null);
                navigate('/business-club/login');
              }}
              className="px-4 py-2.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>

        {renewCheckout && (
          <div className="bg-white border border-[#8F650D] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                Complete Annual Renewal ({formatNaira(renewCheckout.amountKobo)})
              </h2>
              <p className="text-xs text-stone-600 font-mono mt-1">
                Reference: {renewCheckout.reference}
              </p>
            </div>
            <button
              type="button"
              onClick={confirmRenewPayment}
              className="px-5 py-2.5 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
            >
              Confirm Renewal Payment
            </button>
          </div>
        )}

        {/* Account Summary Cards (Required: Membership Fee Due, Membership Fee Paid, Other Payments Paid) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Membership Fee Due
            </p>
            <p className="font-mono text-3xl font-bold text-[#144024] mt-2 tabular-nums">
              {formatNaira(summary.feeDueKobo)}
            </p>
            <p className="text-xs text-stone-500 mt-1">
              {summary.feeDueKobo === 0 ? 'All annual dues settled' : 'Renewal payment required'}
            </p>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Membership Fee Paid
            </p>
            <p className="font-mono text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
              {formatNaira(summary.feePaidKobo)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Total verified club dues paid</p>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Other Payments Paid
            </p>
            <p className="font-mono text-3xl font-bold text-[#144024] mt-2 tabular-nums">
              {formatNaira(summary.otherPaidKobo)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Levies & foundation contributions</p>
          </div>
        </div>

        {/* Payments History & Insurance Quick Access */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-white border border-[#E5DFD3] rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#144024] mb-4">
              Payments History
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Description</th>
                    <th className="py-2.5 pr-4 text-right">Amount</th>
                    <th className="py-2.5 pr-4">Reference</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-stone-500">
                        No payment transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 whitespace-nowrap text-stone-600">
                          {formatDate(p.paidAt || p.createdAt)}
                        </td>
                        <td className="py-3 pr-4 font-medium text-stone-800">{p.description}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#144024]">
                          {formatNaira(p.amountKobo)}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-stone-500">
                          {p.gatewayReference}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`text-xs font-semibold ${
                              p.status === 'success' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {p.status === 'success' && (
                            <button
                              type="button"
                              onClick={() => openReceipt(p.id)}
                              className="text-xs font-semibold text-[#144024] hover:text-[#8F650D] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                              Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E5DFD3] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Members’ Life Insurance Group</span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-[#144024] mt-2">
                Welfare Protection Status
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                {insurance.membership
                  ? `Group Enrolment Status: ${insurance.membership.status}`
                  : 'Not yet enrolled in the CADEFO Members’ Life Insurance Group.'}
              </p>
              <p className="mt-2 text-xs text-stone-500 tabular-nums">
                Submitted claims: {insurance.claims.length}
              </p>
            </div>
            <div className="mt-6 space-y-2.5">
              <Link
                to="/insurance"
                className="block w-full text-center px-4 py-2.5 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white text-sm font-semibold"
              >
                {insurance.membership ? 'Manage Insurance & File Claim' : 'Join Insurance Group'}
              </Link>
            </div>
          </div>
        </div>

        {/* Referrals Section */}
        <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                20% Direct Referral Program
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#144024] mt-1">
                People You Introduced & Rewards Ledger
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl px-4 py-2.5">
              <span className="text-xs text-stone-600 truncate max-w-[240px] sm:max-w-xs font-mono">
                {referralShareLink}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(referralShareLink);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="px-3 py-1.5 rounded-md bg-[#144024] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? 'Copied Link' : 'Copy Referral Link'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
              <p className="text-xs text-stone-500">Pending (Next Monthly Cycle)</p>
              <p className="font-mono text-xl font-bold text-amber-800 mt-1 tabular-nums">
                {formatNaira(referrals.totals.pendingKobo)}
              </p>
            </div>
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
              <p className="text-xs text-stone-500">Activated (Ready for Payout)</p>
              <p className="font-mono text-xl font-bold text-[#144024] mt-1 tabular-nums">
                {formatNaira(referrals.totals.activatedKobo)}
              </p>
            </div>
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
              <p className="text-xs text-stone-500">Paid to Bank Account</p>
              <p className="font-mono text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                {formatNaira(referrals.totals.paidKobo)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E5DFD3] text-xs uppercase text-stone-500">
                  <th className="py-2.5 pr-4">Introduced Member</th>
                  <th className="py-2.5 pr-4">Membership ID</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {referrals.people.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-stone-500">
                      Share your Membership Number ({member.membershipNumber}) to earn 20% rewards
                      when peers join.
                    </td>
                  </tr>
                ) : (
                  referrals.people.map((person) => (
                    <tr key={person.id}>
                      <td className="py-3 pr-4 font-medium text-stone-800">{person.fullName}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-stone-600">
                        {person.membershipNumber || 'Pending payment'}
                      </td>
                      <td className="py-3 pr-4 text-stone-600">
                        {formatDate(person.joinedAt || person.createdAt)}
                      </td>
                      <td className="py-3">
                        <span
                          className={`text-xs font-semibold ${
                            person.status === 'active' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {person.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Profile & Password Management */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-8 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#8F650D]" aria-hidden="true" />
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                Edit Profile & Bank Payout Details
              </h2>
            </div>
            {profileMsg && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {profileMsg}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="tel"
                required
                placeholder="Phone"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Occupation / Business"
                value={profileForm.occupation}
                onChange={(e) => setProfileForm({ ...profileForm, occupation: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Address"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Church / Ministry"
                value={profileForm.church}
                onChange={(e) => setProfileForm({ ...profileForm, church: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Bank Name"
                value={profileForm.bankName}
                onChange={(e) => setProfileForm({ ...profileForm, bankName: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Account Number"
                value={profileForm.accountNumber}
                onChange={(e) => setProfileForm({ ...profileForm, accountNumber: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Account Name"
                value={profileForm.accountName}
                onChange={(e) => setProfileForm({ ...profileForm, accountName: e.target.value })}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white text-sm font-semibold cursor-pointer"
            >
              Save Profile Changes
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="lg:col-span-4 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-[#144024]">Change Password</h2>
            {pwMsg && <p className="text-xs font-semibold text-[#144024]">{pwMsg}</p>}
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="New Password (min 8 chars)"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg border border-[#144024] text-[#144024] hover:bg-[#144024]/5 text-sm font-semibold cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 border border-[#E5DFD3] space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#8F650D] font-semibold">
                  CADEFO Official Receipt
                </p>
                <p className="font-mono text-sm font-bold text-[#144024]">
                  {receiptModal.receiptNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                Close
              </button>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-500">Member</dt>
                <dd className="font-medium text-stone-900">{receiptModal.memberName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Membership ID</dt>
                <dd className="font-mono font-semibold text-[#144024]">
                  {receiptModal.membershipNumber}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Description</dt>
                <dd className="text-right max-w-[220px]">{receiptModal.description}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Amount Paid</dt>
                <dd className="font-mono font-bold text-emerald-700 tabular-nums">
                  {receiptModal.amountFormatted}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Reference</dt>
                <dd className="font-mono text-xs">{receiptModal.reference}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Paid Date</dt>
                <dd>{formatDate(receiptModal.paidAt)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
            >
              Print / Save PDF Receipt
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
