import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useAuth } from '../lib/authContext.tsx';
import { usePageMeta } from '../lib/format.ts';

export function ContactPage() {
  usePageMeta(
    'Contact Us — CADEFO',
    'Reach the Christian Africa Development Foundation (CADEFO) secretariat by form, phone, email, or WhatsApp.',
  );

  const { publicConfig } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    website_hp: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const whatsappHref = `https://wa.me/${publicConfig.whatsappNumber.replace(/\D/g, '')}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not send message. Please check your entries.');
      } else {
        setSent(true);
        setForm({ name: '', email: '', phone: '', subject: '', message: '', website_hp: '' });
      }
    } catch {
      setError('Network error while sending message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-14 lg:py-20 bg-[#FAF8F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8F650D] mb-2">
            Contact CADEFO
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#144024]">
            Speak With Our Secretariat
          </h1>
          <p className="mt-4 text-base text-stone-700 leading-relaxed">
            Questions about World Christian Business Club membership, Challenge College, Chaplaincy
            applications, or the Members’ Life Insurance Group? Reach us directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8">
            {sent ? (
              <div className="py-8 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#144024]">
                    Message Received
                  </h2>
                  <p className="mt-2 text-stone-600 text-sm sm:text-base">
                    Thank you for writing to CADEFO. Our administrative desk has logged your
                    enquiry and will reply to your email shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-5 px-4 py-2 rounded-lg border border-[#144024] text-[#144024] text-sm font-semibold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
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
                    <label htmlFor="c-name" className="block text-sm font-medium text-stone-800 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-email" className="block text-sm font-medium text-stone-800 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="c-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="c-phone" className="block text-sm font-medium text-stone-800 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="c-phone"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+234..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-subject" className="block text-sm font-medium text-stone-800 mb-1.5">
                      Subject *
                    </label>
                    <input
                      id="c-subject"
                      type="text"
                      required
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="c-msg" className="block text-sm font-medium text-stone-800 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="c-msg"
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-lg bg-[#144024] hover:bg-[#0B180F] text-white font-semibold text-sm disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending Message...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-[#144024]">
                Office Details
              </h2>

              <div className="space-y-4 text-sm text-stone-700">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#8F650D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{publicConfig.contactAddress}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#8F650D] shrink-0" aria-hidden="true" />
                  <a href={`tel:${publicConfig.contactPhone}`} className="hover:text-[#144024]">
                    {publicConfig.contactPhone}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-[#8F650D] shrink-0" aria-hidden="true" />
                  <a href={`mailto:${publicConfig.contactEmail}`} className="hover:text-[#144024]">
                    {publicConfig.contactEmail}
                  </a>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5DFD3]">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white font-semibold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden">
              <iframe
                title="CADEFO Lagos Secretariat Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=3.3300%2C6.5800%2C3.3800%2C6.6200&layer=mapnik"
                className="w-full h-56 border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
