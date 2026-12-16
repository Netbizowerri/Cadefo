import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useAuth } from '../lib/authContext.tsx';
import { formatNaira, usePageMeta } from '../lib/format.ts';

export function BusinessClubPage() {
  usePageMeta(
    'World Christian Business Club — CADEFO',
    'Join the World Christian Business Club for ₦1,000/year. Receive a permanent Membership Number, complimentary E-Book, 20% referral reward, and Life Insurance Group eligibility.',
  );

  const { publicConfig, memberToken } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const feeText = formatNaira(publicConfig.membershipFeeKobo);
  const rewardText = formatNaira(
    Math.round((publicConfig.membershipFeeKobo * publicConfig.referralRatePercent) / 100),
  );

  const faqs = [
    {
      q: 'Who can join the World Christian Business Club?',
      a: 'Christian business owners, professionals, artisans, ministry stewards, and aspiring entrepreneurs across Nigeria and the diaspora who uphold ethical marketplace conduct.',
    },
    {
      q: 'How quickly do I get my Membership Number?',
      a: 'Immediately after Paystack confirms your annual fee, our server assigns your permanent CADEFO Membership Number (for example, CADEFO-000001) and emails your complimentary E-Book link.',
    },
    {
      q: 'How does the 20% referral reward work?',
      a: `Share your Membership Number or referral link with peers. Whenever a new member registers with your Membership Number and completes their ${feeText} initial fee, ${rewardText} (${publicConfig.referralRatePercent}%) is credited as Pending and activated on the ${publicConfig.activationDay}st of the following month for bank payout.`,
    },
    {
      q: 'Does my Membership Number change when I renew?',
      a: 'No. Your CADEFO Membership Number is permanent for life and stays the same across yearly renewals.',
    },
  ];

  return (
    <div>
      <section className="bg-[#0F2342] text-white py-16 lg:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E2B25C] mb-3">
            World Christian Business Club (CADEFO Members only)
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
            Covenant Commerce, Accountability & Mutual Stewardship
          </h1>
          <p className="mt-5 text-base sm:text-lg text-stone-300 max-w-2xl mx-auto leading-relaxed">
            Become a verified member for <strong className="text-white">{feeText}</strong> per
            year. Receive an instant Membership Number, our foundational E-Book, a transparent
            member ledger, and eligibility for CADEFO’s Members’ Life Insurance Group.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/business-club/join"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              Join Now ({feeText}/year)
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to={memberToken ? '/business-club/account' : '/business-club/login'}
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg border border-white/30 hover:bg-white/10 text-white font-semibold text-base transition-colors"
            >
              {memberToken ? 'Go to Member Account' : 'Log in with Membership Number'}
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
              <p className="font-mono text-xs font-semibold text-[#B47B1E]">01. Registration</p>
              <h2 className="font-serif text-xl font-semibold text-[#16325C] mt-2">
                Register & Pay {feeText}
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                Complete the 3-minute online form, optionally enter the Membership Number of who
                introduced you, and pay securely via card, bank transfer, or USSD.
              </p>
            </div>
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
              <p className="font-mono text-xs font-semibold text-[#B47B1E]">02. Instant ID & E-Book</p>
              <h2 className="font-serif text-xl font-semibold text-[#16325C] mt-2">
                Receive CADEFO Membership ID
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                Your unique Membership Number is issued on payment confirmation alongside a direct
                download link to the World Christian Business Club E-Book.
              </p>
            </div>
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
              <p className="font-mono text-xs font-semibold text-[#B47B1E]">03. Grow & Earn 20%</p>
              <h2 className="font-serif text-xl font-semibold text-[#16325C] mt-2">
                Refer Peers & Access Insurance
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                Earn {rewardText} per verified new member introduced, track your payments ledger,
                and join the CADEFO Members’ Life Insurance Group.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-serif text-3xl font-semibold text-[#16325C] mb-8">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3]">
            {faqs.map((item, idx) => (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left py-2 cursor-pointer"
                  aria-expanded={openFaq === idx}
                >
                  <span className="font-serif text-lg font-semibold text-[#16325C]">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-stone-500 shrink-0 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed pr-6">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
