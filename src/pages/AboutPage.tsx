import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MediaFrame, Reveal } from '../components/MediaFrame.tsx';
import { usePageMeta } from '../lib/format.ts';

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
    desc: 'Equipping leaders with grounded leadership texts and mentorship through Challenge College.',
  },
];

const LEADERSHIP = [
  {
    initials: 'EN',
    name: 'Rev. Dr. Emmanuel Nwosu',
    role: 'Founder & President, CADEFO',
    bio: 'Leads CADEFO’s continental vision for Christian marketplace leadership, theological education, and civic chaplaincy across West Africa.',
  },
  {
    initials: 'SA',
    name: 'Dr. Samuel Adeyemi',
    role: 'Dean, Challenge College',
    bio: 'Author and enterprise governance educator overseeing Challenge College curriculum, research monographs, and leadership publications.',
  },
  {
    initials: 'OB',
    name: 'Mrs. Olufunke Balogun',
    role: 'Director of Member Stewardship & Welfare',
    bio: 'Coordinates the World Christian Business Club secretariat, referral accountability, and the Members’ Life Insurance Group desk.',
  },
];

export function AboutPage() {
  usePageMeta(
    'About Us — CADEFO (Christian Africa Development Foundation)',
    'Learn about CADEFO’s story, vision, mission, core values, leadership team, and impact across Africa.',
  );

  return (
    <div>
      <section className="bg-white border-b border-[#E5DFD3] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-3">
                About CADEFO
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#16325C] leading-tight">
                Faith-Led Development & Ethical Enterprise in Africa
              </h1>
              <p className="mt-5 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
                The Christian Africa Development Foundation (CADEFO) was established to bridge the
                gap between Sunday worship and Monday commerce—raising Christian men and women whose
                businesses, ministries, and community service reflect enduring trustworthiness.
              </p>
            </div>
            <div className="lg:col-span-5">
              <MediaFrame
                src="/src/assets/images/about_foundation_outreach_1797423513800.jpg"
                alt="CADEFO leadership planning session"
                className="rounded-2xl border border-[#E5DFD3] aspect-[4/3]"
                priority="high"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <Reveal>
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 h-full">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E]">
                Our Vision
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#16325C] mt-2">
                A Continent Transformed by Covenant Stewardship
              </h2>
              <p className="mt-3 text-stone-700 leading-relaxed">
                To see thriving African communities anchored by honest Christian entrepreneurs,
                well-trained marketplace chaplains, and mutual welfare networks that protect families
                in times of need.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.06}>
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 h-full">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E]">
                Our Mission
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#16325C] mt-2">
                Equip, Connect & Stand Beside Christian Builders
              </h2>
              <p className="mt-3 text-stone-700 leading-relaxed">
                To mobilise Christian business owners through the World Christian Business Club,
                educate leaders through Challenge College books, deploy compassionate Chaplains, and
                administer transparent group welfare support.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-16 bg-white border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-semibold text-[#16325C] mb-8">
            Core Foundation Values
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((v, i) => (
              <div key={v.title} className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-2xl p-6">
                <span className="font-mono text-xs font-semibold text-[#B47B1E]">
                  0{i + 1}.
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#16325C] mt-2">{v.title}</h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3] border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-2">
              Governance & Management
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#16325C]">
              Foundation Leadership
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LEADERSHIP.map((leader) => (
              <div key={leader.name} className="bg-white border border-[#E5DFD3] rounded-2xl p-7">
                <div className="w-14 h-14 rounded-full bg-[#16325C] text-[#E2B25C] font-serif text-lg font-bold flex items-center justify-center mb-4">
                  {leader.initials}
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#16325C]">{leader.name}</h3>
                <p className="text-xs font-semibold text-[#B47B1E] mt-1">{leader.role}</p>
                <p className="mt-3 text-sm text-stone-600 leading-relaxed">{leader.bio}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-[#16325C] text-white rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-serif text-2xl font-semibold">
                Partner with CADEFO through the Business Club
              </h3>
              <p className="mt-2 text-sm text-stone-300 max-w-xl">
                Register online to receive your official Membership Number, welcome E-Book, and
                access to CADEFO programs.
              </p>
            </div>
            <Link
              to="/business-club/join"
              className="px-6 py-3 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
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
