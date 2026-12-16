import React, { useState } from 'react';
import { CheckCircle2, FileUp, HeartHandshake } from 'lucide-react';
import { MediaFrame } from '../components/MediaFrame.tsx';
import { usePageMeta } from '../lib/format.ts';

export function ChaplainsPage() {
  usePageMeta(
    'CADEFO Chaplains — Ministry & Application',
    'Learn about CADEFO Chaplaincy and submit your online application with ministerial references and CV.',
  );

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    gender: '',
    address: '',
    state: '',
    country: 'Nigeria',
    church: '',
    denomination: '',
    ministerialPosition: '',
    yearsInMinistry: '3',
    qualifications: '',
    reason: '',
    referenceName: '',
    referencePhone: '',
    declarationAccepted: false,
    website_hp: '',
  });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.declarationAccepted) {
      setError('Please accept the ministerial declaration checkbox before submitting.');
      return;
    }
    if (cvFile && cvFile.size > 5 * 1024 * 1024) {
      setError('CV file size must not exceed 5MB.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (cvFile) fd.append('cv', cvFile);

      const res = await fetch('/api/chaplains/apply', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { reference?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not submit application.');
        return;
      }
      setSubmittedRef(data.reference || 'SUBMITTED');
    } catch {
      setError('Network error while submitting application.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <section className="bg-white border-b border-[#E5DFD3] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-3">
              <HeartHandshake className="w-4 h-4" aria-hidden="true" />
              <span>CADEFO Chaplaincy Corps</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#16325C]">
              CADEFO Chaplains
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed">
              CADEFO Chaplains extend compassionate pastoral presence beyond church walls—serving
              in hospitals, corporate workplaces, correctional facilities, educational campuses, and
              community crisis response across Africa.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
                <p className="font-mono text-xs font-semibold text-[#B47B1E]">Step 01</p>
                <p className="font-serif text-base font-semibold text-[#16325C] mt-1">
                  Church Accountability
                </p>
                <p className="text-xs text-stone-600 mt-1">
                  Active local church standing and credible ministerial reference.
                </p>
              </div>
              <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
                <p className="font-mono text-xs font-semibold text-[#B47B1E]">Step 02</p>
                <p className="font-serif text-base font-semibold text-[#16325C] mt-1">
                  Board Review
                </p>
                <p className="text-xs text-stone-600 mt-1">
                  Evaluation of ministerial qualifications, training, and pastoral testimony.
                </p>
              </div>
              <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
                <p className="font-mono text-xs font-semibold text-[#B47B1E]">Step 03</p>
                <p className="font-serif text-base font-semibold text-[#16325C] mt-1">
                  Commissioning
                </p>
                <p className="text-xs text-stone-600 mt-1">
                  Induction orientation and regional deployment as an endorsed CADEFO Chaplain.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <MediaFrame
              src="/src/assets/images/chaplaincy_ministry_1797423515414.jpg"
              alt="CADEFO Chaplain counseling community members"
              className="rounded-2xl border border-[#E5DFD3] aspect-[4/3]"
              priority="high"
            />
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#FAF8F3]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-2">
              How to Become a CADEFO Chaplain
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#16325C]">
              Chaplaincy Application Form
            </h2>
          </div>

          {submittedRef ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 flex items-start gap-4">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#16325C]">
                  Application Received ({submittedRef})
                </h3>
                <p className="mt-2 text-sm sm:text-base text-stone-600">
                  Thank you for applying to serve with CADEFO Chaplaincy. We have sent a confirmation
                  email to <strong>{form.email}</strong> and notified the Chaplaincy Board for
                  review.
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website_hp}
                onChange={(e) => setForm({ ...form, website_hp: e.target.value })}
                className="hidden"
                aria-hidden="true"
              />

              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Residential Address *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">State *</label>
                  <input
                    type="text"
                    required
                    autoComplete="address-level1"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">Country *</label>
                  <input
                    type="text"
                    required
                    autoComplete="country-name"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Local Church *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.church}
                    onChange={(e) => setForm({ ...form, church: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Denomination *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.denomination}
                    onChange={(e) => setForm({ ...form, denomination: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Ministerial Position *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Associate Pastor, Evangelist"
                    value={form.ministerialPosition}
                    onChange={(e) => setForm({ ...form, ministerialPosition: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Years in Ministry *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    required
                    value={form.yearsInMinistry}
                    onChange={(e) => setForm({ ...form, yearsInMinistry: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1">
                  Academic & Ministerial Qualifications *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.qualifications}
                  onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1">
                  Why Do You Want to Join CADEFO Chaplaincy? *
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Reference Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.referenceName}
                    onChange={(e) => setForm({ ...form, referenceName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1">
                    Reference Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.referencePhone}
                    onChange={(e) => setForm({ ...form, referencePhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  Upload CV / Ministerial Resume (PDF only, max 5MB)
                </label>
                <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-stone-300 bg-[#FAF8F3] cursor-pointer hover:border-[#16325C]">
                  <FileUp className="w-5 h-5 text-[#16325C]" aria-hidden="true" />
                  <span className="text-sm text-stone-700">
                    {cvFile ? `${cvFile.name} (${Math.round(cvFile.size / 1024)} KB)` : 'Choose PDF file'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <label className="flex items-start gap-3 cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={form.declarationAccepted}
                  onChange={(e) => setForm({ ...form, declarationAccepted: e.target.checked })}
                  className="mt-1 w-4 h-4 rounded border-stone-300"
                />
                <span className="text-sm text-stone-700">
                  I solemnly declare that the ministerial information provided above is true and I
                  agree to abide by the ethical standards of the CADEFO Chaplaincy Board.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3.5 rounded-lg bg-[#16325C] hover:bg-[#0F2342] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting Application...' : 'Submit Chaplain Application'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
