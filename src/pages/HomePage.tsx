import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, HeartHandshake, Users } from 'lucide-react';
import { BannerPreview, MediaFrame, Reveal } from '../components/MediaFrame.tsx';
import { useAuth } from '../lib/authContext.tsx';
import {
  BANNER_BUSINESS_CLUB,
  BANNER_CHALLENGE_COLLEGE,
  BANNER_CHAPLAINCY,
  BANNER_JOIN_THE_SHIFT,
  CADEFO_CREST,
  CADEFO_MOTTO,
  CADEFO_MOTTO_REF,
  CHAPLAINS_LOGO,
  WCBC_LOGO,
} from '../lib/brandAssets.ts';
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

const FOUR_TEACHINGS = [
  {
    num: '01',
    title: 'Be Born Again',
    scripture: 'John 3:3 (KJV)',
    desc: '“Except a man be born again, he cannot see the kingdom of God.” Every lasting Christian enterprise begins with genuine spiritual rebirth.',
  },
  {
    num: '02',
    title: 'Know the Holy Ghost',
    scripture: 'Daily Teacher & Partner',
    desc: 'Not merely a doctrine to acknowledge, but a daily Teacher, Guide, and Partner in wisdom, counsel, and marketplace leadership.',
  },
  {
    num: '03',
    title: 'Understand the Kingdom',
    scripture: 'Spiritual & Temporal',
    desc: 'The Kingdom of God is both spiritual—nurtured by priests within the Church—and temporal—apprenticed by mentors in business, industry, and enterprise.',
  },
  {
    num: '04',
    title: 'Unity in Big Business',
    scripture: 'John 17 (KJV) · Genesis 1:26',
    desc: 'Never walk alone again. Together we learn, build, mentor, invest, and create generational enterprises anchored in covenant unity.',
  },
];

const OFFICIAL_BANNERS = [
  {
    src: BANNER_JOIN_THE_SHIFT,
    alt: 'Join The Shift — CADEFO four core teachings and free book banner',
    label: 'Join the Shift',
    caption: 'We Teach Only Four Things · Free Book Offer',
    to: '/about',
  },
  {
    src: BANNER_BUSINESS_CLUB,
    alt: 'World Christian Business Club — Unity John 17 KJV banner',
    label: 'World Christian Business Club',
    caption: 'Unity · Learn · Build · Mentor · Invest · Create',
    to: '/business-club',
  },
  {
    src: BANNER_CHALLENGE_COLLEGE,
    alt: 'Challenge College — 10-step re-alignment and Last Days Ministry 10-volume series',
    label: 'Challenge College',
    caption: 'Spiritual & Temporal Training · 10-Volume Series',
    to: '/challenge-college',
  },
  {
    src: BANNER_CHAPLAINCY,
    alt: 'CADEFO Chaplaincy — We Care Matthew 25:35-36 training and ordination banner',
    label: 'CADEFO Chaplaincy',
    caption: 'Training · Ordination · Specialization',
    to: '/chaplains',
  },
];

export function HomePage() {
  usePageMeta(
    'CADEFO — Christian Africa Development Foundation & World Christian Business Club',
    'The Beautiful ones are now born (Isaiah 4:2 KJV). Official website of CADEFO and the World Christian Business Club: online membership, free E-Book, 20% referral rewards, Challenge College, Chaplaincy, and Members Life Insurance Group.',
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
      title: 'Free E-Book: “Christian for Wrong Reasons”',
      desc: 'Complimentary foundational E-Book delivered directly to your email upon joining and stored in your Member Account.',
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
      {/* Hero Section anchored in CADEFO Logo Obsidian, Africa Forest Green & Burnished Gold */}
      <section className="relative bg-[#0B180F] text-white border-b border-[#144024] overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 65% 75% at 78% 45%, rgba(20, 64, 36, 0.55) 0%, rgba(11, 24, 15, 0) 70%), radial-gradient(circle at 20% 85%, rgba(212, 175, 55, 0.1) 0%, transparent 55%)',
          }}
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="font-serif italic text-sm sm:text-base text-[#E5C158] mb-3">
                “{CADEFO_MOTTO}” — {CADEFO_MOTTO_REF}
              </p>
              <h1
                className="font-serif font-semibold text-white tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
              >
                Join <span className="text-[#E5C158]">the Shift</span> with Christian Africa
                Development Foundation
              </h1>
              <p className="mt-5 text-base sm:text-lg text-stone-200 leading-relaxed max-w-2xl">
                Home of the <strong className="text-white">World Christian Business Club</strong>,
                Challenge College, CADEFO Chaplaincy, and the Members’ Life Insurance Group. Never
                walk alone again—together we learn, build, mentor, invest, and create enduring
                Christian institutions across Africa.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  to="/business-club/join"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#C49E2A] text-[#0B180F] font-bold text-sm sm:text-base transition-colors whitespace-nowrap"
                >
                  Join the Movement
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/business-club/login"
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border border-[#E5C158]/50 text-[#FAF8F3] hover:bg-white/10 font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
                >
                  Member Login
                </Link>
              </div>

              <div className="mt-9 pt-6 border-t border-white/15 grid grid-cols-3 gap-6 max-w-lg">
                <div>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#E5C158] tabular-nums">
                    {formatNaira(publicConfig.membershipFeeKobo)}
                  </p>
                  <p className="text-xs text-stone-300 mt-0.5">Annual club fee</p>
                </div>
                <div>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#E5C158] tabular-nums">
                    {publicConfig.referralRatePercent}%
                  </p>
                  <p className="text-xs text-stone-300 mt-0.5">Direct referral reward</p>
                </div>
                <div>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#E5C158] tabular-nums">
                    Free E-Book
                  </p>
                  <p className="text-xs text-stone-300 mt-0.5">Issued on joining</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center justify-center">
              <div className="w-full max-w-[360px] rounded-2xl bg-black border border-[#D4AF37]/50 p-3 shadow-2xl">
                <img
                  src={CADEFO_CREST}
                  alt="Official CADEFO crest depicting the map of Africa, cross, lamb, lion, and gold chevron ring"
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-square object-contain rounded-xl"
                />
              </div>
              <p className="mt-3 text-xs tracking-wide text-stone-300 text-center">
                Official Emblem · Christian Africa Development Foundation
              </p>
            </div>
          </div>
        </div>
        <div className="covenant-ribbon w-full" aria-hidden="true" />
      </section>

      {/* Dedicated Business Club Strip */}
      <section className="bg-[#144024] text-white border-b border-[#0B180F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <img
              src={WCBC_LOGO}
              alt="World Christian Business Club logo"
              className="w-10 h-10 rounded-full bg-black border border-[#D4AF37]/70 object-cover shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="font-serif text-base sm:text-lg font-medium tracking-wide">
              Never Walk Alone Again · Learn · Build · Mentor · Invest · Create
            </span>
          </div>
          <Link
            to="/business-club"
            className="text-sm font-semibold text-[#E5C158] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            Explore Business Club
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* We Teach Only Four Things — Directly from the Client's "Join THE SHIFT" Banner */}
      <section className="py-16 lg:py-24 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#8F650D] mb-2">
                Our Four Core Teachings
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#144024]">
                We Teach Only Four Things
              </h2>
            </div>
            <p className="text-sm font-serif italic text-stone-600 max-w-sm">
              “Now we shall own largest Business corporations and build industries.”
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {FOUR_TEACHINGS.map((item, idx) => (
              <Reveal key={item.num} delay={idx * 0.05}>
                <div className="h-full bg-white border border-[#E5DFD3] rounded-2xl p-7 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#144024] text-[#E5C158] font-mono text-sm font-semibold">
                        {item.num}
                      </span>
                      <span className="text-xs font-medium text-[#8F650D]">{item.scripture}</span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#144024]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Official Program Banners Showcase (All 4 client-supplied banners) */}
      <section className="py-16 lg:py-24 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#8F650D] mb-2">
              Official CADEFO Arms & Publications
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#144024]">
              Explore Our Four Official Mandates
            </h2>
            <p className="mt-3 text-sm sm:text-base text-stone-600">
              Click any official banner to view full details or visit the dedicated program page.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {OFFICIAL_BANNERS.map((banner, idx) => (
              <Reveal key={banner.label} delay={idx * 0.05}>
                <article className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 h-full flex flex-col">
                  <BannerPreview src={banner.src} alt={banner.alt} />
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#144024]">
                        {banner.label}
                      </h3>
                      <p className="text-xs text-stone-600 mt-0.5">{banner.caption}</p>
                    </div>
                    <Link
                      to={banner.to}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#144024] hover:text-[#8F650D] whitespace-nowrap shrink-0"
                    >
                      Open
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* World Christian Business Club Benefits */}
      <section className="py-16 lg:py-24 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12 flex items-center gap-4">
              <img
                src={WCBC_LOGO}
                alt="World Christian Business Club logo"
                className="w-16 h-16 rounded-full bg-black border-2 border-[#D4AF37]/70 object-cover shadow-md shrink-0"
                referrerPolicy="no-referrer"
              />
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase text-[#8F650D] mb-1">
                  World Christian Business Club
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#144024]">
                  Five Pillars Included in Your {formatNaira(publicConfig.membershipFeeKobo)} Annual
                  Membership
                </h2>
              </div>
            </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b, idx) => (
              <Reveal key={b.num} delay={idx * 0.04} className={idx === 0 ? 'lg:col-span-2' : ''}>
                <div className="h-full bg-white border border-[#E5DFD3] rounded-2xl p-7 flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#8F650D]">
                      {b.num}.
                    </span>
                    <h3 className="font-serif text-xl font-semibold text-[#144024] mt-2">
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
              <div className="h-full bg-[#144024] text-white rounded-2xl p-7 flex flex-col justify-between border border-[#D4AF37]/30">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-white">
                    Ready to receive your CADEFO Membership Number?
                  </h3>
                  <p className="mt-2.5 text-sm text-stone-200 leading-relaxed">
                    Complete registration and pay {formatNaira(publicConfig.membershipFeeKobo)}{' '}
                    securely online in under three minutes.
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to="/business-club/join"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#C49E2A] text-[#0B180F] text-sm font-bold transition-colors"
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

      {/* Challenge College & Chaplaincy Quick Links */}
      <section className="py-16 lg:py-24 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal>
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl p-7 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Challenge College</span>
                </div>
                <h3 className="font-serif text-2xl font-semibold text-[#144024] mt-2">
                  Deep Spiritual & Magnanimous Temporal Training
                </h3>
                <p className="mt-3 text-stone-600 text-sm sm:text-base leading-relaxed">
                  <em>Christian for the WRONG Reasons</em> — a 10 step realignment course in{' '}
                  <em>Last Days Ministry to the Lost Sheep of the House of Israel</em> by Yemi Aanu
                  (The Realignment Coach for this Dispensation). All 10 books available on Amazon.com.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/challenge-college"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#144024] hover:text-[#8F650D]"
                >
                  Explore Challenge College
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl p-7 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3.5">
                  <img
                    src={CHAPLAINS_LOGO}
                    alt="CADEFO Chaplains logo"
                    className="w-14 h-14 rounded-full bg-black border-2 border-[#D4AF37]/70 object-cover shadow-sm shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                      <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                      <span>CADEFO Chaplains · Matthew 25:35–36</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[#144024] mt-1">
                      We Care · Training, Ordination & Specialization
                    </h3>
                  </div>
                </div>
                <p className="mt-3 text-stone-600 text-sm sm:text-base leading-relaxed">
                  Serve in Church without borders across schools, prisons, inter-denominational
                  chapels, sports, security, and community rescue. Apply online with references and
                  CV.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/chaplains"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#144024] hover:text-[#8F650D]"
                >
                  Apply to Become a Chaplain
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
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
              <p className="text-xs font-semibold tracking-widest uppercase text-[#8F650D] mb-2">
                News Bulletin & Blogs
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#144024]">
                Latest from CADEFO
              </h2>
            </div>
            <Link
              to="/news"
              className="text-sm font-semibold text-[#144024] hover:text-[#8F650D] inline-flex items-center gap-1.5"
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
                        <span className="font-semibold text-[#8F650D]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <time>{formatDate(post.publishedAt)}</time>
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-[#144024] mt-2 leading-snug">
                        <Link to={`/news/${post.slug}`} className="hover:text-[#8F650D]">
                          {post.title}
                        </Link>
                      </h3>
                      <p className="mt-2.5 text-sm text-stone-600 line-clamp-3">{post.excerpt}</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-stone-100">
                      <Link
                        to={`/news/${post.slug}`}
                        className="text-sm font-semibold text-[#144024] hover:text-[#8F650D] inline-flex items-center gap-1"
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
      <section className="py-16 lg:py-20 bg-[#0B180F] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E5C158] mb-3">
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Annual Stewardship Membership</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
            Become a Verified Member of the World Christian Business Club
          </h2>
          <p className="mt-4 text-base text-stone-300 max-w-2xl mx-auto leading-relaxed">
            Join for {formatNaira(publicConfig.membershipFeeKobo)} per year, receive your instant
            Membership Number and free E-Book, unlock Members’ Life Insurance Group access, and earn{' '}
            {publicConfig.referralRatePercent}% rewards when introducing peers.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/business-club/join"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#C49E2A] text-[#0B180F] font-bold text-base transition-colors"
            >
              Register & Pay {formatNaira(publicConfig.membershipFeeKobo)}
            </Link>
            <Link
              to="/insurance"
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg border border-white/30 hover:bg-white/10 text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#E5C158]" aria-hidden="true" />
              Learn About Members’ Insurance
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
