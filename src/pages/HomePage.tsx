import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, HeartHandshake, ShieldCheck, Users } from 'lucide-react';
import { MediaFrame, Reveal } from '../components/MediaFrame.tsx';
import { useAuth } from '../lib/authContext.tsx';
import { formatDate, formatNaira, usePageMeta } from '../lib/format.ts';

interface PostSummary {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  coverUrl: string | null;
  author: string;
  publishedAt: string | null;
}

export function HomePage() {
  usePageMeta(
    'CADEFO — Christian Africa Development Foundation & World Christian Business Club',
    'Official website of CADEFO and the World Christian Business Club: online membership, E-Book delivery, 20% referral rewards, Challenge College, Chaplaincy, and Members Life Insurance Group.',
  );

  const { publicConfig } = useAuth();
  const [latestPosts, setLatestPosts] = useState<PostSummary[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/posts?limit=3')
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((data: { posts?: PostSummary[] }) => setLatestPosts(data.posts || []))
      .catch(() => setLatestPosts([]))
      .finally(() => setPostsLoading(false));
  }, []);

  const benefits = [
    {
      num: '01',
      title: 'Permanent Membership Number',
      desc: 'Receive an instant, verifiable CADEFO Membership Number upon registration and payment confirmation.',
    },
    {
      num: '02',
      title: 'Complimentary Foundation E-Book',
      desc: 'Delivered directly to your email upon joining and always available inside your Member Account.',
    },
    {
      num: '03',
      title: 'Personal Stewardship Ledger',
      desc: 'Log in anytime to review fees due, membership fees paid, receipts, and foundation levies.',
    },
    {
      num: '04',
      title: `${publicConfig.referralRatePercent}% Direct Referral Reward`,
      desc: `Earn ${formatNaira(
        Math.round((publicConfig.membershipFeeKobo * publicConfig.referralRatePercent) / 100),
      )} for every verified member you introduce with your Membership Number.`,
    },
    {
      num: '05',
      title: 'Members’ Life Insurance Group',
      desc: 'Active Business Club members qualify to enrol for family welfare protection and file claims online.',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#B47B1E] mb-4">
                Faith · Integrity · African Enterprise
              </p>
              <h1
                className="font-serif font-semibold text-[#16325C] tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.4rem)' }}
              >
                Welcome to Christian Africa Development Foundation (CADEFO)
              </h1>
              <p className="mt-5 text-base sm:text-lg text-stone-700 leading-relaxed max-w-xl">
                Equipping Christian entrepreneurs, marketplace leaders, and community chaplains to
                build enduring institutions rooted in biblical stewardship and mutual accountability.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  to="/business-club/join"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#16325C] hover:bg-[#0F2342] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
                >
                  Join the World Christian Business Club
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/business-club/login"
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border border-[#16325C] text-[#16325C] hover:bg-[#16325C]/5 font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
                >
                  Member Login
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E5DFD3] grid grid-cols-3 gap-6">
                <div>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#16325C] tabular-nums">
                    {formatNaira(publicConfig.membershipFeeKobo)}
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5">Annual club fee</p>
                </div>
                <div>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#16325C] tabular-nums">
                    {publicConfig.referralRatePercent}%
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5">Direct referral reward</p>
                </div>
                <div>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#16325C] tabular-nums">
                    &lt; 3 min
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5">Instant ID issuance</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <MediaFrame
                src="/src/assets/images/hero_cadefo_summit_1797423514004.jpg"
                alt="African Christian business leaders conversing at the CADEFO summit hall"
                priority="high"
                className="rounded-2xl border border-[#E5DFD3] h-72 sm:h-96 lg:h-full min-h-[340px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Business Club Strip */}
      <section className="bg-[#16325C] text-white border-b border-[#0F2342]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <ShieldCheck className="w-5 h-5 text-[#E2B25C] shrink-0" aria-hidden="true" />
            <span className="font-serif text-base sm:text-lg font-medium tracking-wide">
              World Christian Business Club (CADEFO Members only)
            </span>
          </div>
          <Link
            to="/business-club"
            className="text-sm font-semibold text-[#E2B25C] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            Explore Membership Benefits
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* About CADEFO Summary */}
      <section className="py-16 lg:py-24 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <MediaFrame
                  src="/src/assets/images/about_foundation_outreach_1797423513800.jpg"
                  alt="CADEFO foundation leadership roundtable reviewing community impact plans"
                  className="rounded-2xl border border-[#E5DFD3] aspect-[4/3]"
                />
              </div>
              <div className="lg:col-span-7 space-y-5">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#B47B1E]">
                  About the Foundation
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#16325C]">
                  Building Credible Christian Leadership Across Africa
                </h2>
                <p className="text-stone-700 leading-relaxed text-base">
                  The Christian Africa Development Foundation (CADEFO) brings together business
                  owners, scholars, chaplains, and church-rooted professionals committed to ethical
                  enterprise and practical community care.
                </p>
                <p className="text-stone-600 leading-relaxed text-base">
                  Through the World Christian Business Club, Challenge College publications,
                  chaplaincy commissioning, and the Members’ Life Insurance Group, CADEFO builds
                  trusted pathways for spiritual maturity and economic resilience.
                </p>
                <div className="pt-2">
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#16325C] hover:text-[#B47B1E] transition-colors"
                  >
                    Read CADEFO’s Story, Vision & Leadership
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* World Christian Business Club Benefits */}
      <section className="py-16 lg:py-24 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#B47B1E] mb-2">
              World Christian Business Club
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#16325C]">
              Five Pillars Included in Your {formatNaira(publicConfig.membershipFeeKobo)} Annual Membership
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b, idx) => (
              <Reveal key={b.num} delay={idx * 0.04} className={idx === 0 ? 'lg:col-span-2' : ''}>
                <div className="h-full bg-white border border-[#E5DFD3] rounded-2xl p-7 flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#B47B1E]">
                      {b.num}.
                    </span>
                    <h3 className="font-serif text-xl font-semibold text-[#16325C] mt-2">
                      {b.title}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
                      {b.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}

            <Reveal delay={0.2}>
              <div className="h-full bg-[#16325C] text-white rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-white">
                    Ready to receive your CADEFO Membership Number?
                  </h3>
                  <p className="mt-2.5 text-sm text-stone-300 leading-relaxed">
                    Complete registration and pay {formatNaira(publicConfig.membershipFeeKobo)}{' '}
                    securely online in under three minutes.
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to="/business-club/join"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white text-sm font-semibold transition-colors"
                  >
                    Join Now
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Challenge College & Chaplaincy Teasers */}
      <section className="py-16 lg:py-24 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal>
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl overflow-hidden h-full flex flex-col">
              <MediaFrame
                src="/src/assets/images/college_leadership_book_1797423513909.jpg"
                alt="Hardcover Christian leadership book published by CADEFO Challenge College"
                className="aspect-[16/10]"
              />
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#B47B1E]">
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Challenge College</span>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#16325C] mt-2">
                    Practical Literature for Marketplace & Ministry Leaders
                  </h3>
                  <p className="mt-3 text-stone-600 text-sm sm:text-base leading-relaxed">
                    Explore CADEFO Challenge College textbooks and leadership monographs published for
                    Christian professionals, pastors, and seminary students.
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to="/challenge-college"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#16325C] hover:text-[#B47B1E]"
                  >
                    View Challenge College Books
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl overflow-hidden h-full flex flex-col">
              <MediaFrame
                src="/src/assets/images/chaplaincy_ministry_1797423515414.jpg"
                alt="CADEFO Chaplain offering spiritual counsel in a community study"
                className="aspect-[16/10]"
              />
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#B47B1E]">
                    <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                    <span>CADEFO Chaplains</span>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#16325C] mt-2">
                    Serve Hospitals, Workplaces & Civic Communities
                  </h3>
                  <p className="mt-3 text-stone-600 text-sm sm:text-base leading-relaxed">
                    Ordained ministers and endorsed marketplace pastors can review requirements and
                    submit a Chaplaincy application with ministerial references and CV online.
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to="/chaplains"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#16325C] hover:text-[#B47B1E]"
                  >
                    Apply to Become a Chaplain
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Latest 3 News Bulletin & Blog Posts */}
      <section className="py-16 lg:py-24 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#B47B1E] mb-2">
                News Bulletin & Blogs
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#16325C]">
                Latest from CADEFO
              </h2>
            </div>
            <Link
              to="/news"
              className="text-sm font-semibold text-[#16325C] hover:text-[#B47B1E] inline-flex items-center gap-1.5"
            >
              Read all bulletins
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {postsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-[#E5DFD3] rounded-2xl p-6 h-80 animate-pulse"
                />
              ))}
            </div>
          ) : latestPosts.length === 0 ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center text-stone-600">
              No bulletins published yet. Check back shortly for CADEFO updates.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestPosts.map((post) => (
                <article
                  key={post.id}
                  className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden flex flex-col"
                >
                  <MediaFrame
                    src={post.coverUrl}
                    alt={post.title}
                    className="aspect-[16/10]"
                    fallbackTitle={post.title}
                  />
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-stone-500">
                        <span className="font-semibold text-[#B47B1E]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <time>{formatDate(post.publishedAt)}</time>
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-[#16325C] mt-2 leading-snug">
                        <Link to={`/news/${post.slug}`} className="hover:text-[#B47B1E]">
                          {post.title}
                        </Link>
                      </h3>
                      <p className="mt-2.5 text-sm text-stone-600 line-clamp-3">{post.excerpt}</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-stone-100">
                      <Link
                        to={`/news/${post.slug}`}
                        className="text-sm font-semibold text-[#16325C] hover:text-[#B47B1E] inline-flex items-center gap-1"
                      >
                        Read article
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Final Call-to-Action Banner */}
      <section className="py-16 lg:py-20 bg-[#0F2342] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E2B25C] mb-3">
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Annual Stewardship Membership</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
            Become a Verified Member of the World Christian Business Club
          </h2>
          <p className="mt-4 text-base text-stone-300 max-w-2xl mx-auto leading-relaxed">
            Join for {formatNaira(publicConfig.membershipFeeKobo)} per year, receive your instant
            Membership Number and E-Book, unlock Members’ Life Insurance Group access, and earn{' '}
            {publicConfig.referralRatePercent}% rewards when introducing peers.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/business-club/join"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white font-semibold text-base transition-colors"
            >
              Register & Pay {formatNaira(publicConfig.membershipFeeKobo)}
            </Link>
            <Link
              to="/insurance"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg border border-white/30 hover:bg-white/10 text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#E2B25C]" aria-hidden="true" />
              Learn About Members’ Insurance
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
