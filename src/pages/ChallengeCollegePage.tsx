import React from 'react';
import { ExternalLink, GraduationCap } from 'lucide-react';
import { MediaFrame } from '../components/MediaFrame.tsx';
import { useAuth } from '../lib/authContext.tsx';
import { usePageMeta } from '../lib/format.ts';

const BOOKS = [
  {
    title: 'Christian Stewardship & Enterprise: Principles for Faith-Based Leadership',
    subtitle: 'Foundational Text · Business Ethics & Governance',
    description:
      'A practical guide for African entrepreneurs and executives seeking to align financial discipline, staff welfare, and marketplace honesty with biblical conviction.',
    cover: '/src/assets/images/college_leadership_book_1797423513909.jpg',
    amazonUrl: 'https://www.amazon.com/s?k=Christian+Stewardship+and+Enterprise+CADEFO',
  },
  {
    title: 'The Marketplace Chaplain: Pastoral Care Beyond the Sanctuary',
    subtitle: 'Chaplaincy Manual · Ministry & Community Care',
    description:
      'Equips ordained ministers and lay leaders for hospital visitation, workplace counsel, crisis bereavement support, and civic ethics.',
    cover: '/src/assets/images/chaplaincy_ministry_1797423515414.jpg',
    amazonUrl: 'https://www.amazon.com/s?k=Marketplace+Chaplain+CADEFO',
  },
  {
    title: 'Building Generational Institutions in Emerging Economies',
    subtitle: 'Case Studies · Strategy & Accountability',
    description:
      'Explores succession planning, cooperative capital, and board accountability for Christian founders scaling SMEs across West and East Africa.',
    cover: '/src/assets/images/about_foundation_outreach_1797423513800.jpg',
    amazonUrl: 'https://www.amazon.com/s?k=Building+Generational+Institutions+CADEFO',
  },
];

export function ChallengeCollegePage() {
  usePageMeta(
    'Challenge College — CADEFO Publications & Leadership Books',
    'Discover CADEFO Challenge College books on Christian stewardship, business ethics, and ministry leadership available on Amazon.',
  );

  const { publicConfig } = useAuth();

  return (
    <div>
      <section className="bg-white border-b border-[#E5DFD3] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-3">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>CADEFO Challenge College</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#16325C]">
              Equipping Leaders Through Grounded Christian Scholarship
            </h1>
            <p className="mt-5 text-base sm:text-lg text-stone-700 leading-relaxed">
              Challenge College is CADEFO’s teaching and publishing arm. We produce accessible,
              practical books designed for business owners, university students, pastors, and
              community builders who want biblical truth applied rigorously to everyday work.
            </p>
            <div className="mt-8">
              <a
                href={publicConfig.amazonPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white font-semibold text-sm sm:text-base transition-colors"
              >
                Visit CADEFO’s Page on Amazon
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-semibold text-[#16325C] mb-10">
            Featured Challenge College Books
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {BOOKS.map((book) => (
              <article
                key={book.title}
                className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden flex flex-col"
              >
                <MediaFrame
                  src={book.cover}
                  alt={book.title}
                  className="aspect-[4/3]"
                  fallbackTitle={book.title}
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#B47B1E]">{book.subtitle}</p>
                    <h3 className="font-serif text-xl font-semibold text-[#16325C] mt-2 leading-snug">
                      {book.title}
                    </h3>
                    <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                      {book.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-stone-100">
                    <a
                      href={book.amazonUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#16325C] hover:bg-[#0F2342] text-white text-sm font-semibold transition-colors"
                    >
                      Buy on Amazon
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
