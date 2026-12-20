import React from 'react';
import { ExternalLink, GraduationCap } from 'lucide-react';
import { BannerPreview, MediaFrame } from '../components/MediaFrame.tsx';
import { useAuth } from '../lib/authContext.tsx';
import { BANNER_CHALLENGE_COLLEGE } from '../lib/brandAssets.ts';
import { usePageMeta } from '../lib/format.ts';

const BOOKS = [
  {
    title: 'Last Days Ministry to the Lost Sheep of the House of Israel (10 Volumes)',
    subtitle: 'Flagship Series · Yemi Omo-Oshikoya Aanu',
    description:
      'A 10-step re-alignment for the End-Time—first revealed in 2001—bringing believers from ground zero to optimum spiritual maturity and total manifestation in Christ.',
    cover: BANNER_CHALLENGE_COLLEGE,
    amazonUrl: 'https://www.amazon.com/s?k=Last+Days+Ministry+Yemi+Aanu',
    fit: 'contain' as const,
  },
  {
    title: 'Christian for Wrong Reasons',
    subtitle: 'Complimentary Club E-Book · Free to Members',
    description:
      'Practical teaching challenging surface-level faith and guiding Christian entrepreneurs, ministers, and professionals toward authentic spiritual and temporal purpose.',
    cover: '/src/assets/images/college_leadership_book_1797423513909.jpg',
    amazonUrl: 'https://www.amazon.com/s?k=Christian+for+Wrong+Reasons+CADEFO',
    fit: 'cover' as const,
  },
  {
    title: 'Democracy & Kingdom Stewardship',
    subtitle: 'Governance & Enterprise · Yemi Aanu Esq.',
    description:
      'Explores liberty in public civic voting and commercial association—forming Public Liability Companies anchored by persons of value and accountable corporate governance.',
    cover: '/src/assets/images/about_foundation_outreach_1797423513800.jpg',
    amazonUrl: 'https://www.amazon.com/s?k=Democracy+Yemi+Aanu+CADEFO',
    fit: 'cover' as const,
  },
];

export function ChallengeCollegePage() {
  usePageMeta(
    'Challenge College — CADEFO Publications & Leadership Books',
    'Be trained in Deep Spiritual as well as magnanimous Temporal/Physical knowledge. Discover Challenge College books by Yemi Omo-Oshikoya Aanu.',
  );

  const { publicConfig } = useAuth();

  return (
    <div>
      <section className="bg-[#0B180F] text-white border-b border-[#144024] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E5C158] mb-3">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>CADEFO Challenge College</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Deep Spiritual & Magnanimous Temporal Training
            </h1>
            <p className="mt-5 text-base sm:text-lg text-stone-200 leading-relaxed">
              Challenge College is CADEFO’s teaching and publishing arm led by{' '}
              <strong className="text-white">Yemi Omo-Oshikoya Aanu</strong> (D. Christian Ministry;
              HND Business Admin, PGDE, LL.B, BL, VKMS+), offering a 10-step re-alignment rooted in
              Scripture and marketplace mastery.
            </p>
            <div className="mt-8">
              <a
                href={publicConfig.amazonPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#C49E2A] text-[#0B180F] font-bold text-sm sm:text-base transition-colors"
              >
                Visit CADEFO’s Page on Amazon
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <BannerPreview
              src={BANNER_CHALLENGE_COLLEGE}
              alt="Official Challenge College banner featuring Yemi Omo-Oshikoya Aanu and Last Days Ministry 10-volume series"
              priority="high"
            />
          </div>
        </div>
        <div className="covenant-ribbon w-full mt-14 -mb-14 lg:mt-20 lg:-mb-20" aria-hidden="true" />
      </section>

      <section className="py-16 bg-[#FAF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-semibold text-[#144024] mb-10">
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
                  className="aspect-[3/2]"
                  fit={book.fit}
                  fallbackTitle={book.title}
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#8F650D]">{book.subtitle}</p>
                    <h3 className="font-serif text-xl font-semibold text-[#144024] mt-2 leading-snug">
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
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white text-sm font-semibold transition-colors"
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
