import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { BannerPreview } from '../components/MediaFrame.tsx';
import { useAuth } from '../lib/authContext.tsx';
import {
  BANNER_BUSINESS_CLUB,
  CADEFO_MOTTO,
  CADEFO_MOTTO_REF,
  WCBC_LOGO,
} from '../lib/brandAssets.ts';
import { formatNaira, usePageMeta } from '../lib/format.ts';

export function BusinessClubPage() {
  usePageMeta(
    'World Christian Business Club — CADEFO',
    'Join the World Christian Business Club for ₦1,000/year. Unity (John 17 KJV): Learn, Build, Mentor, Invest, Create. Permanent Membership Number, free E-Book, 20% referral reward, and Life Insurance Group eligibility.',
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
      <section className="bg-[#0B180F] text-white py-14 lg:py-20 border-b border-[#144024]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-4 mb-5">
              <img
                src={WCBC_LOGO}
                alt="Official World Christian Business Club logo"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black border-2 border-[#D4AF37]/70 object-cover shadow-xl shrink-0"
                referrerPolicy="no-referrer"
              />
              <div>
                <p className="font-serif italic text-sm text-[#E5C158]">
                  “{CADEFO_MOTTO}” — {CADEFO_MOTTO_REF}
                </p>
                <p className="text-xs font-semibold uppercase tracking-widest text-stone-300 mt-1">
                  World Christian Business Club · Unity (John 17 KJV)
                </p>
              </div>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Never Walk Alone Again
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-200 leading-relaxed">
              Together: <strong className="text-[#E5C158]">Learn · Build · Mentor · Invest · Create</strong>.
              Rooted in corporate stewardship and covenant unity, join for{' '}
              <strong className="text-white">{feeText}</strong> per year to build large,
              ethical industries and corporations.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                to="/business-club/join"
                className="px-7 py-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#C49E2A] text-[#0B180F] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                Join the Movement ({feeText}/yr)
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={memberToken ? '/business-club/account' : '/business-club/login'}
                className="px-7 py-3.5 rounded-lg border border-[#E5C158]/50 hover:bg-white/10 text-white font-semibold text-sm sm:text-base text-center transition-colors whitespace-nowrap"
              >
                {memberToken ? 'Member Account' : 'Member Login'}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <BannerPreview
              src={BANNER_BUSINESS_CLUB}
              alt="Official World Christian Business Club banner — Unity John 17 KJV, Never Walk Alone Again"
              priority="high"
            />
          </div>
        </div>
        <div className="covenant-ribbon w-full mt-14 -mb-14 lg:mt-20 lg:-mb-20" aria-hidden="true" />
      </section>

      <section className="py-12 bg-[#144024] text-white border-b border-[#0B180F]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <p className="font-serif text-xl sm:text-2xl text-[#E5C158] italic">
            “Now we shall own largest Business corporations and build industries.”
          </p>
          <p className="mt-2 text-xs sm:text-sm text-stone-200">
            Democracy in commerce & corporate governance · Genesis 1:26 · John 17 (KJV)
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
              <p className="font-mono text-xs font-semibold text-[#8F650D]">01. Registration</p>
              <h2 className="font-serif text-xl font-semibold text-[#144024] mt-2">
                Register & Pay {feeText}
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                Complete the 3-minute online form, optionally enter the Membership Number of who
                introduced you, and pay securely via card, bank transfer, or USSD.
              </p>
            </div>
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
              <p className="font-mono text-xs font-semibold text-[#8F650D]">02. Instant ID & E-Book</p>
              <h2 className="font-serif text-xl font-semibold text-[#144024] mt-2">
                Receive CADEFO Membership ID
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                Your unique Membership Number is issued on payment confirmation alongside a direct
                download link to your complimentary E-Book.
              </p>
            </div>
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
              <p className="font-mono text-xs font-semibold text-[#8F650D]">03. Grow & Earn 20%</p>
              <h2 className="font-serif text-xl font-semibold text-[#144024] mt-2">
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
          <h2 className="font-serif text-3xl font-semibold text-[#144024] mb-8">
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
                  <span className="font-serif text-lg font-semibold text-[#144024]">{item.q}</span>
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
