import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/authContext.tsx';
import { formatNaira, usePageMeta } from '../lib/format.ts';

export function PrivacyPolicyPage() {
  usePageMeta(
    'Privacy Policy (NDPA Compliance) — CADEFO',
    'How CADEFO protects member personal data, uploads, and payment records under the Nigeria Data Protection Act (NDPA).',
  );

  return (
    <section className="py-14 lg:py-20 bg-[#FAF8F3]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 bg-white border border-[#E5DFD3] rounded-2xl p-8 sm:p-10 space-y-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E]">
          Data Protection & Privacy
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#16325C]">
          CADEFO Privacy Policy
        </h1>
        <p className="text-sm text-stone-700 leading-relaxed">
          Christian Africa Development Foundation (CADEFO) respects your privacy and handles personal
          data in compliance with the Nigeria Data Protection Act (NDPA). We collect only the
          information strictly needed to administer your World Christian Business Club membership,
          process verified payments, deliver your E-Book, manage referral payouts, review chaplain
          applications, and process Members’ Life Insurance Group claims.
        </p>
        <h2 className="font-serif text-xl font-semibold text-[#16325C]">
          1. Uploaded Documents & Security
        </h2>
        <p className="text-sm text-stone-700 leading-relaxed">
          Chaplaincy CVs and Insurance Claim supporting documents are stored privately outside the
          public web directory and are accessible only to authorised CADEFO reviewers and the
          submitting member.
        </p>
        <h2 className="font-serif text-xl font-semibold text-[#16325C]">
          2. Payments & Credentials
        </h2>
        <p className="text-sm text-stone-700 leading-relaxed">
          Online card, bank transfer, and USSD payments are processed via Paystack. CADEFO never
          stores raw card numbers. Passwords are salted and hashed prior to storage.
        </p>
        <div className="pt-4 border-t border-[#E5DFD3]">
          <Link to="/contact" className="text-sm font-semibold text-[#16325C] hover:text-[#B47B1E]">
            Contact our Data Protection Desk
          </Link>
        </div>
      </div>
    </section>
  );
}

export function TermsPage() {
  usePageMeta(
    'Membership Terms & Conditions — World Christian Business Club (CADEFO)',
    'Terms governing annual membership, referral rewards, E-Book access, and Members Life Insurance Group eligibility.',
  );
  const { publicConfig } = useAuth();
  const feeText = formatNaira(publicConfig.membershipFeeKobo);

  return (
    <section className="py-14 lg:py-20 bg-[#FAF8F3]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 bg-white border border-[#E5DFD3] rounded-2xl p-8 sm:p-10 space-y-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E]">
          World Christian Business Club
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#16325C]">
          Membership Terms & Conditions
        </h1>
        <p className="text-sm text-stone-700 leading-relaxed">
          1. <strong>Annual Fee & Validity:</strong> Membership of the World Christian Business Club
          carries an annual fee of {feeText} (valid for 12 months from confirmation). Upon payment
          verification, a permanent Membership Number (e.g., CADEFO-000001) is issued automatically.
        </p>
        <p className="text-sm text-stone-700 leading-relaxed">
          2. <strong>Referral Rewards:</strong> Active members earn a single-level{' '}
          {publicConfig.referralRatePercent}% reward on the initial annual membership fee of new
          members who register with their Membership Number. Rewards enter Pending status on
          payment confirmation, activate on the configured monthly cycle, and are paid out by bank
          transfer. Self-referrals are prohibited.
        </p>
        <p className="text-sm text-stone-700 leading-relaxed">
          3. <strong>Members’ Life Insurance Group:</strong> Active Business Club members may apply
          to join the welfare insurance group and submit claims subject to documentation review by
          the CADEFO Insurance Committee.
        </p>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  usePageMeta('Page Not Found — CADEFO', 'The requested page could not be found on CADEFO.');
  return (
    <section className="py-24 bg-[#FAF8F3] text-center px-4">
      <p className="font-mono text-sm font-semibold text-[#B47B1E]">404</p>
      <h1 className="font-serif text-4xl font-semibold text-[#16325C] mt-2">Page Not Found</h1>
      <p className="mt-3 text-stone-600 max-w-md mx-auto text-sm sm:text-base">
        The page you requested may have moved or does not exist.
      </p>
      <div className="mt-8">
        <Link
          to="/"
          className="px-6 py-3 rounded-lg bg-[#16325C] text-white font-semibold text-sm hover:bg-[#0F2342]"
        >
          Return to CADEFO Home
        </Link>
      </div>
    </section>
  );
}
