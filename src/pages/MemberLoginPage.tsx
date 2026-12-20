import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../lib/authContext.tsx';
import { WCBC_LOGO } from '../lib/brandAssets.ts';
import { usePageMeta } from '../lib/format.ts';

export function MemberLoginPage() {
  usePageMeta(
    'Member Login — World Christian Business Club (CADEFO)',
    'Log in with your CADEFO Membership Number and password to access your account ledger, E-Book, referrals, and insurance forms.',
  );

  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('reset');
  const navigate = useNavigate();
  const { setMemberToken } = useAuth();

  const [membershipNumber, setMembershipNumber] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(resetToken ? 'reset' : 'login');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/member/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipNumber, password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Login failed.');
        return;
      }
      setMemberToken(data.token);
      navigate('/business-club/account');
    } catch {
      setError('Network error while logging in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/member/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipNumber }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to process request.');
      } else {
        setNotice(data.message || 'Check your registered email for a password reset link.');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!resetToken) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/member/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, password: newPassword }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Reset failed.');
      } else {
        setNotice(data.message || 'Password updated. Please sign in.');
        setMode('login');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="py-16 lg:py-24 bg-[#FAF8F3] px-4">
      <div className="max-w-md mx-auto bg-white border border-[#E5DFD3] rounded-2xl p-7 sm:p-9">
        <div className="flex items-center gap-3 mb-4">
          <img
            src={WCBC_LOGO}
            alt="Official World Christian Business Club logo"
            className="w-14 h-14 rounded-full bg-black border-2 border-[#D4AF37]/70 object-cover shadow-sm shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
            World Christian Business Club
          </div>
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#144024]">
          {mode === 'login'
            ? 'Member Login'
            : mode === 'forgot'
            ? 'Reset Member Password'
            : 'Choose New Password'}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {mode === 'login'
            ? 'Sign in with your permanent CADEFO Membership Number and password.'
            : mode === 'forgot'
            ? 'Enter your Membership Number to receive a password reset link on your registered email.'
            : 'Enter a new password (minimum 8 characters) for your account.'}
        </p>

        {error && (
          <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {error}
          </p>
        )}
        {notice && (
          <div className="mt-4 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="m-num" className="block text-sm font-medium text-stone-800 mb-1">
                Membership Number
              </label>
              <input
                id="m-num"
                type="text"
                required
                autoComplete="username"
                placeholder="CADEFO-000001"
                value={membershipNumber}
                onChange={(e) => setMembershipNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label htmlFor="m-pw" className="block text-sm font-medium text-stone-800 mb-1">
                Password
              </label>
              <input
                id="m-pw"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                }}
                className="text-[#144024] hover:text-[#8F650D] font-medium cursor-pointer"
              >
                Forgot password?
              </button>
              <Link to="/business-club/join" className="text-[#8F650D] font-semibold">
                New member? Register
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Log In'}
            </button>

            <p className="text-xs text-stone-500 pt-2 border-t border-stone-100">
              Preview sample member ID: <span className="font-mono">CADEFO-000001</span> (or
              register a brand-new member to receive your own ID instantly).
            </p>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="mt-6 space-y-4">
            <div>
              <label htmlFor="f-num" className="block text-sm font-medium text-stone-800 mb-1">
                Membership Number
              </label>
              <input
                id="f-num"
                type="text"
                required
                placeholder="CADEFO-000001"
                value={membershipNumber}
                onChange={(e) => setMembershipNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 font-mono text-sm uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full py-2 text-xs font-semibold text-stone-600 cursor-pointer"
            >
              Back to Login
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="nr-pw" className="block text-sm font-medium text-stone-800 mb-1">
                New Password (min 8 characters)
              </label>
              <input
                id="nr-pw"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
