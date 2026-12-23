import React from 'react';
import { BookOpen, ExternalLink, GraduationCap } from 'lucide-react';
import { BannerPreview } from '../components/MediaFrame.tsx';
import { BANNER_CHALLENGE_COLLEGE } from '../lib/brandAssets.ts';
import { usePageMeta } from '../lib/format.ts';

const AMAZON_URL = 'https://www.amazon.com';

const BOOKS = [
  { number: 1, title: 'I SAW HEAVEN' },
  { number: 2, title: 'THE DRAGON' },
  { number: 3, title: 'I SAW AMERICA FELL' },
  { number: 4, title: 'THE 4TH DIMENSION' },
  { number: 5, title: 'SEE GOD FACE TO FACE' },
  { number: 6, title: 'THE MAINFRAME' },
  { number: 7, title: '7X7 DIMENSIONS OF JESUS CHRIST' },
  { number: 8, title: 'JESUS SCHOOL OF PRAYERS' },
  { number: 9, title: 'DAILY FIRE RATION' },
  { number: 10, title: 'THE RICHEST MAN IN ISRAEL' },
];

export function ChallengeCollegePage() {
  usePageMeta(
    'Challenge College — Christian for the WRONG Reasons (10 Books) by Yemi Aanu',
    'Christian for the WRONG Reasons — a 10 step REALIGNMENT course in LAST DAYS MINISTRY TO THE LOST SHEEP OF THE HOUSE OF ISRAEL. By Yemi Aanu (The Realignment Coach for this Dispensation).',
  );

  return (
    <div>
      <section className="bg-[#0B180F] text-white border-b border-[#144024] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E5C158] mb-3">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>CADEFO Challenge College</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-white leading-tight">
              Christian for the <span className="text-[#E5C158]">WRONG</span> Reasons
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-200 leading-relaxed">
              A 10 step <strong className="text-white">REALIGNMENT</strong> course in{' '}
              <strong className="text-white">
                LAST DAYS MINISTRY TO THE LOST SHEEP OF THE HOUSE OF ISRAEL.
              </strong>
            </p>
            <p className="mt-3 text-sm sm:text-base font-serif italic text-[#E5C158]">
              By Yemi Aanu (The Realignment Coach for this Dispensation)
            </p>
            <div className="mt-8">
              <a
                href={AMAZON_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B180F] font-bold text-sm sm:text-base transition-colors"
              >
                Available on Amazon.com
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <BannerPreview
              src={BANNER_CHALLENGE_COLLEGE}
              alt="Official Challenge College banner featuring Yemi Aanu and the 10-book series"
              priority="high"
            />
          </div>
        </div>
        <div className="covenant-ribbon w-full mt-14 -mb-14 lg:mt-20 lg:-mb-20" aria-hidden="true" />
      </section>

      <section className="py-16 lg:py-20 bg-[#FAF8F3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D] mb-2">
                Complete 10-Book Course
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#144024]">
                Our Books
              </h2>
              <p className="mt-2 text-sm text-stone-600 max-w-2xl">
                By <strong>Yemi Aanu</strong> — <em>The Realignment Coach for this Dispensation</em>.
                Select any book below to visit Amazon.com.
              </p>
            </div>
            <a
              href={AMAZON_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[#144024] hover:text-[#8F650D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              www.amazon.com
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {BOOKS.map((book) => (
              <li
                key={book.number}
                className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 flex items-center justify-between gap-4 hover:border-[#D4AF37] transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className="w-11 h-11 rounded-xl bg-[#144024] text-[#E5C158] border border-[#D4AF37]/40 font-mono text-sm font-semibold flex items-center justify-center shrink-0 tabular-nums"
                    aria-hidden="true"
                  >
                    {String(book.number).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#8F650D] tabular-nums">
                      Book {book.number} of 10
                    </p>
                    <h3 className="font-serif text-base sm:text-lg font-semibold text-[#144024] leading-snug">
                      <a
                        href={AMAZON_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#8F650D] transition-colors"
                      >
                        {book.title}
                      </a>
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">By Yemi Aanu</p>
                  </div>
                </div>

                <a
                  href={AMAZON_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  aria-label={`Buy ${book.title} on Amazon.com`}
                >
                  Amazon
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>

          <div className="mt-10 bg-[#144024] text-white rounded-2xl p-7 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 border border-[#D4AF37]/30">
            <div className="flex items-start gap-3.5">
              <BookOpen className="w-6 h-6 text-[#E5C158] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-serif text-xl font-semibold text-white">
                  Christian for the WRONG Reasons — 10-Step Realignment Series
                </h3>
                <p className="mt-1 text-sm text-stone-200">
                  Last Days Ministry to the Lost Sheep of the House of Israel · By Yemi Aanu
                </p>
              </div>
            </div>
            <a
              href={AMAZON_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B180F] font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              Visit www.amazon.com
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
