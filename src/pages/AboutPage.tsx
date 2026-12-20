import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BannerPreview, Reveal } from '../components/MediaFrame.tsx';
import {
  BANNER_JOIN_THE_SHIFT,
  CADEFO_CREST,
  CADEFO_MOTTO,
  CADEFO_MOTTO_REF,
  FOUNDER_PORTRAIT,
} from '../lib/brandAssets.ts';
import { usePageMeta } from '../lib/format.ts';

const EMBLEM_SYMBOLS = [
  {
    title: 'Map of Africa & Cross',
    desc: 'Rooted in deep heritage green, symbolizing Christian faith shaping ethical development, enterprise, and renewal across the continent.',
  },
  {
    title: 'The Lamb & The Lion',
    desc: 'Christ’s humility, care, and compassion (the Lamb) joined with courageous leadership, justice, and strength (the Lion).',
  },
  {
    title: 'Interlocking Gold Chevron Ring',
    desc: 'Covenant unity and African craftsmanship—binding members together in mutual stewardship, integrity, and lasting legacy.',
  },
];

const VALUES = [
  {
    title: 'Biblical Integrity',
    desc: 'Honesty in every contract, transparent stewardship of member funds, and zero compromise on marketplace ethics.',
  },
  {
    title: 'African Enterprise Renewal',
    desc: 'Supporting indigenous founders, farmers, educators, and professionals to build durable generational institutions.',
  },
  {
    title: 'Compassionate Community Care',
    desc: 'Standing alongside families and workplaces through trained CADEFO Chaplains and our Members’ Life Insurance Group.',
  },
  {
    title: 'Practical Learning',
    desc: 'Equipping leaders with both spiritual alignment and temporal business acumen through Challenge College.',
  },
];

const LEADERSHIP = [
  {
    initials: 'YA',
    name: 'Yemi Omo-Oshikoya Aanu, Esq.',
    role: 'Founder & President, CADEFO',
    bio: 'D. Christian Ministry; HND Business Admin (Bida, 1st Set); PGDE, LL.B, BL, VKMS+. Legal practitioner, author of the 10-volume Last Days Ministry series, and visionary of the World Christian Business Club.',
  },
  {
    initials: 'CC',
    name: 'Challenge College Faculty',
    role: 'Academic & Publishing Directorate',
    bio: 'Oversees deep spiritual and temporal leadership training, research monographs, and the 10-step re-alignment curriculum.',
  },
  {
    initials: 'CW',
    name: 'Member Stewardship & Welfare Desk',
    role: 'Business Club & Chaplaincy Secretariat',
    bio: 'Coordinates the World Christian Business Club ledger, referral accountability, chaplaincy commissioning, and the Members’ Life Insurance Group.',
  },
];

export function AboutPage() {
  usePageMeta(
    'About Us — CADEFO (Christian Africa Development Foundation)',
    'Learn about CADEFO’s official emblem, vision, mission, core values, founder Yemi Omo-Oshikoya Aanu, and impact across Africa.',
  );

  return (
    <div>
      <section className="bg-[#0B180F] text-white border-b border-[#144024] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="font-serif italic text-sm sm:text-base text-[#E5C158] mb-3">
                “{CADEFO_MOTTO}” — {CADEFO_MOTTO_REF}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
                Faith-Led Development & Ethical Enterprise in Africa
              </h1>
              <p className="mt-5 text-base sm:text-lg text-stone-200 leading-relaxed max-w-2xl">
                The Christian Africa Development Foundation (CADEFO) was established to bridge the
                gap between Sunday worship and Monday commerce—raising Christian men and women whose
                businesses, ministries, and community service reflect enduring trustworthiness.
              </p>
            </div>
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[360px] pt-4 pr-4 pb-2 pl-2">
                {/* Ambient warm gold & forest halo */}
                <div
                  className="absolute -inset-3 rounded-3xl opacity-70 pointer-events-none blur-2xl"
                  style={{
                    background:
                      'radial-gradient(circle at 60% 35%, rgba(212,175,55,0.28) 0%, rgba(20,64,36,0.35) 55%, transparent 80%)',
                  }}
                  aria-hidden="true"
                />

                {/* Offset architectural gold frame */}
                <div
                  className="absolute top-0 right-0 bottom-6 left-6 rounded-2xl border border-[#D4AF37]/55 pointer-events-none"
                  aria-hidden="true"
                />

                {/* Decorative subtle inner dot-grid corner accents */}
                <div
                  className="absolute -bottom-1 left-0 w-16 h-16 rounded-bl-2xl border-b-2 border-l-2 border-[#D4AF37]/80 pointer-events-none"
                  aria-hidden="true"
                />

                {/* Portrait pedestal card */}
                <figure className="relative rounded-2xl overflow-hidden bg-[#0B180F] border border-[#D4AF37]/70 shadow-2xl">
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src={FOUNDER_PORTRAIT}
                      alt="Yemi Omo-Oshikoya Aanu, Esq. — Founder and President of CADEFO"
                      loading="eager"
                      fetchPriority="high"
                      decoding="sync"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <figcaption className="relative px-5 py-4 bg-gradient-to-t from-[#0B180F] via-[#0B180F]/95 to-[#144024]/90 border-t border-[#D4AF37]/35">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-serif text-lg font-semibold text-[#E5C158] leading-snug">
                          Yemi Omo-Oshikoya Aanu, Esq.
                        </p>
                        <p className="text-xs text-stone-200 mt-0.5">
                          Founder & President, CADEFO
                        </p>
                      </div>
                      <img
                        src={CADEFO_CREST}
                        alt="CADEFO Emblem"
                        className="w-10 h-10 rounded-lg bg-black border border-[#D4AF37]/50 object-contain p-0.5 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p className="text-[11px] text-stone-400 mt-2 tracking-wide">
                      D. Christian Ministry · LL.B, BL · Author & Visionary
                    </p>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </div>
        <div className="covenant-ribbon w-full mt-14 -mb-14 lg:mt-20 lg:-mb-20" aria-hidden="true" />
      </section>

      {/* Official Crest Symbolism */}
      <section className="py-16 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D] mb-2">
                Our Official Emblem
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#144024]">
                Meaning of the CADEFO Crest
              </h2>
            </div>
            <div className="w-24 h-24 rounded-2xl bg-black border border-[#D4AF37]/60 p-1.5 shadow-md shrink-0">
              <img
                src={CADEFO_CREST}
                alt="Official CADEFO crest depicting Africa map, cross, lamb, lion, and gold chevron ring"
                className="w-full h-full object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {EMBLEM_SYMBOLS.map((sym, i) => (
              <div key={sym.title} className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl p-6">
                <span className="font-mono text-xs font-semibold text-[#8F650D]">0{i + 1}.</span>
                <h3 className="font-serif text-xl font-semibold text-[#144024] mt-2">
                  {sym.title}
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{sym.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vision, Mission & Join The Shift Visual */}
      <section className="py-16 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Reveal>
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 h-full">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                  Our Vision
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#144024] mt-2">
                  A Continent Transformed by Covenant Stewardship
                </h2>
                <p className="mt-3 text-stone-700 leading-relaxed">
                  To see thriving African communities anchored by honest Christian entrepreneurs,
                  well-trained marketplace chaplains, and mutual welfare networks that protect
                  families in times of need.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 h-full">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D]">
                  Our Mission
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#144024] mt-2">
                  Equip, Connect & Stand Beside Christian Builders
                </h2>
                <p className="mt-3 text-stone-700 leading-relaxed">
                  To mobilise Christian business owners through the World Christian Business Club,
                  educate leaders through Challenge College books, deploy compassionate Chaplains,
                  and administer transparent group welfare support.
                </p>
              </div>
            </Reveal>
          </div>

          <div className="max-w-4xl mx-auto">
            <BannerPreview
              src={BANNER_JOIN_THE_SHIFT}
              alt="Join The Shift — CADEFO four core teachings banner"
              caption="Official CADEFO Mandate Poster — “We Teach Only Four Things” & “Join the Shift”"
            />
          </div>
        </div>
      </section>

      <section className="py-16 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-semibold text-[#144024] mb-8">
            Core Foundation Values
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((v, i) => (
              <div key={v.title} className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl p-6">
                <span className="font-mono text-xs font-semibold text-[#8F650D]">
                  0{i + 1}.
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#144024] mt-2">{v.title}</h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D] mb-2">
              Governance & Management
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#144024]">
              Foundation Leadership
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LEADERSHIP.map((leader) => (
              <div key={leader.name} className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
                <div className="w-14 h-14 rounded-full bg-[#144024] text-[#E5C158] border border-[#D4AF37]/50 font-serif text-lg font-bold flex items-center justify-center mb-4">
                  {leader.initials}
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#144024]">{leader.name}</h3>
                <p className="text-xs font-semibold text-[#8F650D] mt-1">{leader.role}</p>
                <p className="mt-3 text-sm text-stone-600 leading-relaxed">{leader.bio}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-[#144024] text-white rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#D4AF37]/30">
            <div>
              <h3 className="font-serif text-2xl font-semibold">
                Partner with CADEFO through the Business Club
              </h3>
              <p className="mt-2 text-sm text-stone-200 max-w-xl">
                Register online to receive your official Membership Number, welcome E-Book, and
                access to CADEFO programs.
              </p>
            </div>
            <Link
              to="/business-club/join"
              className="px-6 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#C49E2A] text-[#0B180F] font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              Join Business Club
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
