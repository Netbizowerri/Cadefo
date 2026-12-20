import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Copy, CreditCard, Download, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/authContext.tsx';
import { WCBC_LOGO } from '../lib/brandAssets.ts';
import { formatDate, formatNaira, usePageMeta } from '../lib/format.ts';

interface CheckoutSession {
  mode: 'paystack' | 'paystack_test_checkout';
  reference: string;
  amountKobo: number;
  authorizationUrl?: string;
  email?: string;
  fullName?: string;
}

interface VerifiedSuccess {
  membershipNumber: string;
  fullName: string;
  email: string;
  expiresAt: string;
  amountKobo: number;
  reference: string;
  ebookDownloadUrl: string;
  token: string;
}

export function BusinessClubJoinPage() {
  usePageMeta(
    'Register — World Christian Business Club (CADEFO)',
    'Complete your World Christian Business Club registration and pay ₦1,000 online to receive your Membership Number and E-Book.',
  );

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { publicConfig, setMemberToken } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    gender: '',
    address: '',
    city: '',
    state: '',
    country: 'Nigeria',
    occupation: '',
    church: '',
    referrerCodeOrName: searchParams.get('ref') || '',
    bankName: '',
    accountNumber: '',
    accountName: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
    website_hp: '',
  });

  const [referrerLookup, setReferrerLookup] = useState<{
    checking: boolean;
    valid: boolean;
    firstName?: string;
    isNameFallback?: boolean;
  }>({ checking: false, valid: false });

  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const [success, setSuccess] = useState<VerifiedSuccess | null>(null);
  const [copied, setCopied] = useState(false);

  // Verify Paystack callback reference if redirected back from Paystack
  useEffect(() => {
    const callbackRef = searchParams.get('reference') || searchParams.get('trxref');
    if (callbackRef && !success) {
      setVerifying(true);
      fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: callbackRef }),
      })
        .then(async (res) => {
          const data = (await res.json()) as VerifiedSuccess & { error?: string };
          if (!res.ok) throw new Error(data.error || 'Unable to verify payment.');
          setSuccess(data);
          setMemberToken(data.token);
        })
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : 'Payment verification failed.');
        })
        .finally(() => setVerifying(false));
    }
  }, [searchParams, setMemberToken, success]);

  // Live "WHO INTRODUCES YOU?" Membership Number validation
  useEffect(() => {
    const val = form.referrerCodeOrName.trim();
    if (!val) {
      setReferrerLookup({ checking: false, valid: false });
      return;
    }

    const looksLikeId = /^CADEFO-\d{4,}$/i.test(val);
    if (!looksLikeId) {
      setReferrerLookup({ checking: false, valid: false, isNameFallback: true });
      return;
    }

    const timer = setTimeout(async () => {
      setReferrerLookup({ checking: true, valid: false });
      try {
        const res = await fetch(`/api/referrers/validate?code=${encodeURIComponent(val)}`);
        const data = (await res.json()) as { valid: boolean; firstName?: string };
        setReferrerLookup({
          checking: false,
          valid: data.valid,
          firstName: data.firstName,
          isNameFallback: !data.valid,
        });
      } catch {
        setReferrerLookup({ checking: false, valid: false });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [form.referrerCodeOrName]);

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!form.acceptTerms) {
      setError('Please accept the Membership Terms and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/members/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as CheckoutSession & { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not initiate registration.');
        return;
      }
      if (data.mode === 'paystack' && data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      setCheckout(data);
    } catch {
      setError('Network error while creating registration.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmCheckoutPayment() {
    if (!checkout) return;
    setError('');
    setVerifying(true);
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: checkout.reference }),
      });
      const data = (await res.json()) as VerifiedSuccess & { error?: string };
      if (!res.ok) {
        setError(data.error || 'Payment confirmation failed.');
        return;
      }
      setSuccess(data);
      setCheckout(null);
      setMemberToken(data.token);
    } catch {
      setError('Network error during payment verification.');
    } finally {
      setVerifying(false);
    }
  }

  function copyMembershipNumber() {
    if (!success) return;
    navigator.clipboard.writeText(success.membershipNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (verifying && !checkout) {
    return (
      <section className="py-20 bg-[#FAF8F3] text-center px-4">
        <div className="max-w-md mx-auto bg-white border border-[#E5DFD3] rounded-2xl p-8">
          <p className="font-serif text-xl font-semibold text-[#144024]">
            Confirming Payment & Issuing Membership Number...
          </p>
          <p className="mt-2 text-sm text-stone-600">
            Please wait while CADEFO verifies your Paystack transaction.
          </p>
        </div>
      </section>
    );
  }

  if (success) {
    return (
      <section className="py-16 bg-[#FAF8F3] px-4">
        <div className="max-w-xl mx-auto bg-white border border-[#E5DFD3] rounded-2xl p-8 sm:p-10 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
            Membership Activated
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#144024] mt-2">
            Welcome to the World Christian Business Club, {success.fullName}
          </h1>
          <p className="mt-3 text-sm text-stone-600">
            Your payment of{' '}
            <strong className="tabular-nums">{formatNaira(success.amountKobo)}</strong> (Ref:{' '}
            <span className="font-mono">{success.reference}</span>) is confirmed. Keep your permanent
            Membership Number below to log in anytime.
          </p>

          <div className="mt-6 bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-5 flex items-center justify-between gap-4">
            <div className="text-left">
              <p className="text-xs text-stone-500">Your Membership Number</p>
              <p className="font-mono text-2xl font-bold text-[#144024] tracking-wide mt-0.5">
                {success.membershipNumber}
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Valid until {formatDate(success.expiresAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={copyMembershipNumber}
              className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#144024] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              {copied ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <a
              href={success.ebookDownloadUrl}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#8F650D] hover:bg-[#755108] text-white font-semibold text-sm transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download Your Free E-Book (PDF)
            </a>
            <button
              type="button"
              onClick={() => navigate('/business-club/account')}
              className="flex-1 px-5 py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer transition-colors"
            >
              Open Member Dashboard
            </button>
          </div>
          <p className="mt-4 text-xs text-stone-500">
            A welcome receipt and E-Book download link have also been dispatched to{' '}
            <strong>{success.email}</strong>.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 lg:py-16 bg-[#FAF8F3]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="mb-8 flex items-center gap-4">
          <img
            src={WCBC_LOGO}
            alt="Official World Christian Business Club logo"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black border-2 border-[#D4AF37]/70 object-cover shadow-md shrink-0"
            referrerPolicy="no-referrer"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D] mb-1">
              World Christian Business Club
            </p>
            <h1 className="font-serif text-2xl sm:text-4xl font-semibold text-[#144024]">
              Member Registration ({formatNaira(publicConfig.membershipFeeKobo)}/Year)
            </h1>
            <p className="mt-1.5 text-sm text-stone-600">
              Already registered?{' '}
              <Link to="/business-club/login" className="font-semibold text-[#144024] underline">
                Log in with your Membership Number
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Paystack Checkout Panel when awaiting payment confirmation */}
        {checkout && (
          <div className="mb-8 bg-white border border-[#8F650D] rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                  Paystack Checkout Ready
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#144024] mt-1">
                  Complete Annual Fee Payment
                </h2>
              </div>
              <span className="font-mono text-xl font-bold text-[#144024] tabular-nums">
                {formatNaira(checkout.amountKobo)}
              </span>
            </div>
            <div className="mt-4 bg-[#FAF8F3] rounded-xl p-4 text-sm text-stone-700 space-y-1">
              <p>
                <strong>Applicant:</strong> {checkout.fullName} ({checkout.email})
              </p>
              <p>
                <strong>Payment Reference:</strong>{' '}
                <span className="font-mono">{checkout.reference}</span>
              </p>
              <p className="text-xs text-stone-500 pt-1">
                Channels supported: Nigerian Debit/Credit Cards, Bank Transfer, USSD.
              </p>
            </div>
            {error && (
              <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleConfirmCheckoutPayment}
                disabled={verifying}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                {verifying
                  ? 'Verifying Payment...'
                  : `Confirm ${formatNaira(checkout.amountKobo)} Payment`}
              </button>
              <button
                type="button"
                onClick={() => setCheckout(null)}
                className="px-5 py-3.5 rounded-lg border border-stone-300 text-stone-700 text-sm font-semibold cursor-pointer"
              >
                Edit Form
              </button>
            </div>
          </div>
        )}

        {!checkout && (
          <form
            onSubmit={handleRegisterSubmit}
            className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website_hp}
              onChange={(e) => setForm({ ...form, website_hp: e.target.value })}
              className="hidden"
              aria-hidden="true"
            />

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {error}
              </p>
            )}

            {/* Personal Details */}
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#144024] mb-4">
                1. Personal & Ministry Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="r-name" className="block text-sm font-medium text-stone-800 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="r-name"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-email" className="block text-sm font-medium text-stone-800 mb-1">
                    Email Address *
                  </label>
                  <input
                    id="r-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-phone" className="block text-sm font-medium text-stone-800 mb-1">
                    Phone Number * (Nigerian or International)
                  </label>
                  <input
                    id="r-phone"
                    type="tel"
                    required
                    placeholder="+234 803 000 0000"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-gender" className="block text-sm font-medium text-stone-800 mb-1">
                    Gender (Optional)
                  </label>
                  <select
                    id="r-gender"
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="r-address" className="block text-sm font-medium text-stone-800 mb-1">
                    Street Address
                  </label>
                  <input
                    id="r-address"
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-city" className="block text-sm font-medium text-stone-800 mb-1">
                    City
                  </label>
                  <input
                    id="r-city"
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-state" className="block text-sm font-medium text-stone-800 mb-1">
                    State
                  </label>
                  <input
                    id="r-state"
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-country" className="block text-sm font-medium text-stone-800 mb-1">
                    Country
                  </label>
                  <input
                    id="r-country"
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-occ" className="block text-sm font-medium text-stone-800 mb-1">
                    Occupation / Business (Optional)
                  </label>
                  <input
                    id="r-occ"
                    type="text"
                    value={form.occupation}
                    onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="r-church" className="block text-sm font-medium text-stone-800 mb-1">
                    Church / Ministry (Optional)
                  </label>
                  <input
                    id="r-church"
                    type="text"
                    value={form.church}
                    onChange={(e) => setForm({ ...form, church: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* WHO INTRODUCES YOU? */}
            <div className="pt-5 border-t border-[#E5DFD3]">
              <h2 className="font-serif text-xl font-semibold text-[#144024] mb-1">
                2. Who Introduces You? (Optional)
              </h2>
              <p className="text-xs text-stone-600 mb-3">
                Enter your introducer’s Membership Number (e.g.{' '}
                <span className="font-mono">CADEFO-000001</span>) for instant verification, or type
                their full name if you do not have their number.
              </p>
              <input
                id="r-ref"
                type="text"
                placeholder="CADEFO-000001 or Introducer Full Name"
                value={form.referrerCodeOrName}
                onChange={(e) => setForm({ ...form, referrerCodeOrName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
              />
              {referrerLookup.checking && (
                <p className="mt-1.5 text-xs text-stone-500">Checking Membership Number...</p>
              )}
              {!referrerLookup.checking && referrerLookup.valid && (
                <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                  Verified introducer: {referrerLookup.firstName} (20% referral reward will be
                  credited on confirmation)
                </p>
              )}
              {!referrerLookup.checking &&
                form.referrerCodeOrName.trim().length > 0 &&
                !referrerLookup.valid &&
                referrerLookup.isNameFallback && (
                  <p className="mt-1.5 text-xs text-amber-800">
                    Recorded as introducer name for CADEFO Admin matching.
                  </p>
                )}
            </div>

            {/* Optional Bank Transfer Details for Referral Payouts */}
            <div className="pt-5 border-t border-[#E5DFD3]">
              <h2 className="font-serif text-xl font-semibold text-[#144024] mb-1">
                3. Bank Details for Referral Reward Payouts (Optional)
              </h2>
              <p className="text-xs text-stone-600 mb-3">
                You can provide your Nigerian bank account now or update it later in your Member
                Dashboard to receive 20% referral payouts.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Bank Name"
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="Account Number"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="Account Name"
                  value={form.accountName}
                  onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
              </div>
            </div>

            {/* Password & Terms */}
            <div className="pt-5 border-t border-[#E5DFD3]">
              <h2 className="font-serif text-xl font-semibold text-[#144024] mb-4">
                4. Account Security
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="r-pw" className="block text-sm font-medium text-stone-800 mb-1">
                    Password * (min 8 characters)
                  </label>
                  <input
                    id="r-pw"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="r-pw2" className="block text-sm font-medium text-stone-800 mb-1">
                    Confirm Password *
                  </label>
                  <input
                    id="r-pw2"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <label className="mt-5 flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                  className="mt-1 w-4 h-4 rounded border-stone-300"
                />
                <span className="text-sm text-stone-700">
                  I accept the{' '}
                  <Link to="/terms" className="text-[#144024] underline font-medium">
                    Membership Terms
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy-policy" className="text-[#144024] underline font-medium">
                    Privacy Policy (NDPA)
                  </Link>
                  .
                </span>
              </label>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E5DFD3]">
              <div className="flex items-center gap-2 text-xs text-stone-600">
                <Lock className="w-4 h-4 text-[#144024]" aria-hidden="true" />
                <span>Secured via Paystack · Instant Membership Number & E-Book</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3.5 rounded-lg bg-[#8F650D] hover:bg-[#755108] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {submitting
                  ? 'Preparing Checkout...'
                  : `Continue to Pay ${formatNaira(publicConfig.membershipFeeKobo)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
