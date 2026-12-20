import React, { useState } from 'react';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { usePageMeta } from '../lib/format.ts';

export function BookshopPage() {
  usePageMeta(
    'Bookshop (Coming Soon) — CADEFO',
    'The official CADEFO online Bookshop is launching soon. Leave your email to be notified when titles open for direct orders.',
  );

  const [email, setEmail] = useState('');
  const [hp, setHp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookshop/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website_hp: hp }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to save your email. Please check and try again.');
      } else {
        setSubmitted(true);
        setEmail('');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-16 lg:py-24 bg-[#FAF8F3]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#144024] text-[#E5C158] mb-6">
          <BookOpen className="w-7 h-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D] mb-2">
          Coming Soon
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#144024]">
          The CADEFO Bookshop
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed">
          We are preparing our direct Naira bookshop for CADEFO leadership handbooks, Challenge
          College textbooks, and Christian stewardship guides across Nigeria and Africa.
        </p>

        <div className="mt-10 bg-white border border-[#E5DFD3] rounded-2xl p-7 sm:p-9 text-left">
          {submitted ? (
            <div className="flex items-start gap-3 text-emerald-800">
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5 text-emerald-700" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#144024]">
                  You are on the launch list
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Thank you! We will send a single notification email as soon as the CADEFO Bookshop
                  opens.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#144024]">
                Get Notified When We Open
              </h2>
              <p className="text-sm text-stone-600">
                Enter your email address and we will alert you on launch day.
              </p>

              {/* Honeypot field */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />

              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="waitlist-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="waitlist-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 px-4 py-3 rounded-lg border border-stone-300 bg-white text-stone-900 text-sm focus:border-[#144024]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Notify Me'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
