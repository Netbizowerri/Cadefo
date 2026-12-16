import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileUp, Lock, ShieldCheck } from 'lucide-react';
import { MediaFrame } from '../components/MediaFrame.tsx';
import { useAuth } from '../lib/authContext.tsx';
import { formatDate, usePageMeta } from '../lib/format.ts';

interface InsuranceDashboardState {
  member: {
    membershipNumber: string;
    fullName: string;
    status: string;
  };
  insurance: {
    membership: {
      id: number;
      nextOfKinName: string;
      nextOfKinRelationship: string;
      nextOfKinPhone: string;
      nextOfKinAddress: string;
      beneficiaryDetails: string | null;
      status: string;
    } | null;
    claims: Array<{
      id: number;
      claimReference: string;
      claimType: string;
      affectedMemberName: string;
      incidentDate: string;
      status: string;
      notes: string | null;
      createdAt: string;
    }>;
  };
}

interface InsuranceNewsItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string | null;
}

export function InsurancePage() {
  usePageMeta(
    'Members’ Life Insurance Group — CADEFO',
    'Overview of the CADEFO Members Life Insurance Group, eligibility for Business Club members, enrolment, and online claims tracking.',
  );

  const { memberToken, memberFetch } = useAuth();
  const [memberState, setMemberState] = useState<InsuranceDashboardState | null>(null);
  const [insuranceNews, setInsuranceNews] = useState<InsuranceNewsItem[]>([]);

  const [joinForm, setJoinForm] = useState({
    nextOfKinName: '',
    nextOfKinRelationship: '',
    nextOfKinPhone: '',
    nextOfKinAddress: '',
    beneficiaryDetails: '',
    consentAccepted: false,
  });
  const [joinMsg, setJoinMsg] = useState('');
  const [joinErr, setJoinErr] = useState('');

  const [claimForm, setClaimForm] = useState({
    claimType: 'Injury' as 'Injury' | 'Death',
    affectedMemberName: '',
    incidentDate: '',
    incidentPlace: '',
    description: '',
    claimantName: '',
    claimantRelationship: '',
    contactPhone: '',
  });
  const [claimFiles, setClaimFiles] = useState<File[]>([]);
  const [claimMsg, setClaimMsg] = useState('');
  const [claimErr, setClaimErr] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const loadMemberInsurance = useCallback(async () => {
    if (!memberToken) return;
    const res = await memberFetch('/api/member/dashboard');
    if (res.ok) {
      const json = (await res.json()) as InsuranceDashboardState;
      setMemberState(json);
      if (json.insurance.membership) {
        setJoinForm({
          nextOfKinName: json.insurance.membership.nextOfKinName,
          nextOfKinRelationship: json.insurance.membership.nextOfKinRelationship,
          nextOfKinPhone: json.insurance.membership.nextOfKinPhone,
          nextOfKinAddress: json.insurance.membership.nextOfKinAddress,
          beneficiaryDetails: json.insurance.membership.beneficiaryDetails || '',
          consentAccepted: true,
        });
      }
      setClaimForm((prev) => ({
        ...prev,
        affectedMemberName: prev.affectedMemberName || json.member.fullName,
      }));
    }
  }, [memberFetch, memberToken]);

  useEffect(() => {
    void loadMemberInsurance();
    fetch('/api/posts?category=Insurance&limit=3')
      .then((r) => r.json())
      .then((d: { posts?: InsuranceNewsItem[] }) => setInsuranceNews(d.posts || []))
      .catch(() => undefined);
  }, [loadMemberInsurance]);

  async function handleJoinGroup(e: React.FormEvent) {
    e.preventDefault();
    setJoinErr('');
    setJoinMsg('');
    const res = await memberFetch('/api/insurance/join', {
      method: 'POST',
      body: JSON.stringify(joinForm),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      setJoinErr(data.error || 'Unable to submit enrolment.');
      return;
    }
    setJoinMsg(data.message || 'Enrolment submitted.');
    await loadMemberInsurance();
  }

  async function handleSubmitClaim(e: React.FormEvent) {
    e.preventDefault();
    setClaimErr('');
    setClaimMsg('');
    if (claimFiles.length > 5) {
      setClaimErr('You can upload up to 5 supporting files.');
      return;
    }
    setSubmittingClaim(true);
    try {
      const fd = new FormData();
      Object.entries(claimForm).forEach(([k, v]) => fd.append(k, v));
      claimFiles.forEach((f) => fd.append('documents', f));

      const res = await memberFetch('/api/insurance/claims', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setClaimErr(data.error || 'Could not submit claim.');
        return;
      }
      setClaimMsg(data.message || 'Claim submitted.');
      setClaimFiles([]);
      setClaimForm((prev) => ({
        ...prev,
        incidentDate: '',
        incidentPlace: '',
        description: '',
        claimantName: '',
        claimantRelationship: '',
        contactPhone: '',
      }));
      await loadMemberInsurance();
    } finally {
      setSubmittingClaim(false);
    }
  }

  return (
    <div>
      {/* Public Intro */}
      <section className="bg-white border-b border-[#E5DFD3] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-3">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>CADEFO Members’ Life Insurance Group</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#16325C]">
              Mutual Family Protection for Business Club Members
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed">
              The CADEFO Members’ Life Insurance Group stands beside active World Christian Business
              Club members and their next of kin during serious injury or bereavement. Enrolment and
              claims tracking are managed securely online.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
                <p className="font-semibold text-[#16325C]">Eligibility</p>
                <p className="text-stone-600 mt-1">
                  Open exclusively to active, paid-up members of the World Christian Business Club.
                </p>
              </div>
              <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-xl p-4">
                <p className="font-semibold text-[#16325C]">How Claims Work</p>
                <p className="text-stone-600 mt-1">
                  Submit incident details and supporting PDF/image documentation online and track
                  status updates in real time.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <MediaFrame
              src="/src/assets/images/insurance_family_security_1797423516649.jpg"
              alt="Nigerian business owners protected by CADEFO Members Life Insurance Group"
              className="rounded-2xl border border-[#E5DFD3] aspect-[4/3]"
              priority="high"
            />
          </div>
        </div>
      </section>

      {/* Insurance News & Updates */}
      {insuranceNews.length > 0 && (
        <section className="py-12 bg-[#FAF8F3] border-b border-[#E5DFD3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-2xl font-semibold text-[#16325C] mb-6">
              Insurance News & Guidelines
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {insuranceNews.map((item) => (
                <Link
                  key={item.id}
                  to={`/news/${item.slug}`}
                  className="bg-white border border-[#E5DFD3] rounded-2xl p-6 hover:border-[#B47B1E] transition-colors"
                >
                  <p className="text-xs text-stone-500">{formatDate(item.publishedAt)}</p>
                  <h3 className="font-serif text-lg font-semibold text-[#16325C] mt-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-stone-600 mt-2 line-clamp-2">{item.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Members-Only Enrolment & Claims Area */}
      <section className="py-16 bg-[#FAF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {!memberToken || !memberState ? (
            <div className="max-w-2xl mx-auto bg-white border border-[#E5DFD3] rounded-2xl p-8 sm:p-10 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#16325C]/10 text-[#16325C] mb-4">
                <Lock className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#16325C]">
                Members-Only Enrolment & Claims Portal
              </h2>
              <p className="mt-3 text-sm sm:text-base text-stone-600">
                The CADEFO Members’ Life Insurance Group is reserved for verified World Christian
                Business Club members. Log in with your Membership Number to enrol or file a claim,
                or join the Business Club today.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
                <Link
                  to="/business-club/login"
                  className="px-6 py-3 rounded-lg bg-[#16325C] text-white font-semibold text-sm"
                >
                  Member Login
                </Link>
                <Link
                  to="/business-club/join"
                  className="px-6 py-3 rounded-lg bg-[#B47B1E] text-white font-semibold text-sm"
                >
                  Join the Business Club
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Join Insurance Group Form */}
                <form
                  onSubmit={handleJoinGroup}
                  className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-semibold text-[#16325C]">
                      Join the Insurance Group
                    </h2>
                    {memberState.insurance.membership && (
                      <span className="text-xs font-semibold text-[#B47B1E]">
                        Status: {memberState.insurance.membership.status}
                      </span>
                    )}
                  </div>

                  <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-lg px-4 py-2.5 text-sm">
                    <span className="text-stone-500">Membership Number: </span>
                    <span className="font-mono font-bold text-[#16325C]">
                      {memberState.member.membershipNumber}
                    </span>
                  </div>

                  {joinErr && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {joinErr}
                    </p>
                  )}
                  {joinMsg && (
                    <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {joinMsg}
                    </p>
                  )}

                  <input
                    type="text"
                    required
                    placeholder="Next of Kin Full Name *"
                    value={joinForm.nextOfKinName}
                    onChange={(e) => setJoinForm({ ...joinForm, nextOfKinName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Relationship *"
                      value={joinForm.nextOfKinRelationship}
                      onChange={(e) =>
                        setJoinForm({ ...joinForm, nextOfKinRelationship: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Next of Kin Phone *"
                      value={joinForm.nextOfKinPhone}
                      onChange={(e) => setJoinForm({ ...joinForm, nextOfKinPhone: e.target.value })}
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Next of Kin Address *"
                    value={joinForm.nextOfKinAddress}
                    onChange={(e) => setJoinForm({ ...joinForm, nextOfKinAddress: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                  <textarea
                    rows={2}
                    placeholder="Optional Beneficiary Allocation Notes"
                    value={joinForm.beneficiaryDetails}
                    onChange={(e) =>
                      setJoinForm({ ...joinForm, beneficiaryDetails: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />
                  <label className="flex items-start gap-2.5 text-sm text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={joinForm.consentAccepted}
                      onChange={(e) =>
                        setJoinForm({ ...joinForm, consentAccepted: e.target.checked })
                      }
                      className="mt-1 w-4 h-4"
                    />
                    <span>
                      I consent to CADEFO verifying my Business Club standing and maintaining next
                      of kin records for welfare protection.
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-lg bg-[#16325C] hover:bg-[#0F2342] text-white font-semibold text-sm cursor-pointer"
                  >
                    {memberState.insurance.membership ? 'Update Enrolment' : 'Submit Enrolment'}
                  </button>
                </form>

                {/* Submit Claim Form */}
                <form
                  onSubmit={handleSubmitClaim}
                  className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 space-y-4"
                >
                  <h2 className="font-serif text-2xl font-semibold text-[#16325C]">
                    Submit an Insurance Claim
                  </h2>
                  <div className="bg-[#FAF8F3] border border-[#E5DFD3] rounded-lg px-4 py-2.5 text-sm">
                    <span className="text-stone-500">Filing under ID: </span>
                    <span className="font-mono font-bold text-[#16325C]">
                      {memberState.member.membershipNumber}
                    </span>
                  </div>

                  {claimErr && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {claimErr}
                    </p>
                  )}
                  {claimMsg && (
                    <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {claimMsg}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={claimForm.claimType}
                      onChange={(e) =>
                        setClaimForm({
                          ...claimForm,
                          claimType: e.target.value as 'Injury' | 'Death',
                        })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
                    >
                      <option value="Injury">Claim Type: Injury</option>
                      <option value="Death">Claim Type: Death of Member</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Affected Member Name *"
                      value={claimForm.affectedMemberName}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, affectedMemberName: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={claimForm.incidentDate}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, incidentDate: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Place of Incident *"
                      value={claimForm.incidentPlace}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, incidentPlace: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>

                  <textarea
                    required
                    rows={3}
                    placeholder="Description of incident *"
                    value={claimForm.description}
                    onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Claimant Name *"
                      value={claimForm.claimantName}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, claimantName: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Relationship *"
                      value={claimForm.claimantRelationship}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, claimantRelationship: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Contact Phone *"
                      value={claimForm.contactPhone}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, contactPhone: e.target.value })
                      }
                      className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>

                  <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-stone-300 bg-[#FAF8F3] cursor-pointer">
                    <FileUp className="w-5 h-5 text-[#16325C]" aria-hidden="true" />
                    <span className="text-xs text-stone-700">
                      {claimFiles.length > 0
                        ? `${claimFiles.length} document(s) attached`
                        : 'Upload supporting docs (PDF/JPG/PNG, max 5MB each, up to 5 files)'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setClaimFiles(Array.from(e.target.files || []).slice(0, 5))}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submittingClaim}
                    className="w-full py-3 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {submittingClaim ? 'Submitting Claim...' : 'Submit Claim'}
                  </button>
                </form>
              </div>

              {/* My Claims History */}
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8">
                <h2 className="font-serif text-2xl font-semibold text-[#16325C] mb-4">My Claims</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] text-xs uppercase text-stone-500">
                        <th className="py-2.5 pr-4">Reference</th>
                        <th className="py-2.5 pr-4">Type</th>
                        <th className="py-2.5 pr-4">Affected Member</th>
                        <th className="py-2.5 pr-4">Incident Date</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Committee Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {memberState.insurance.claims.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-stone-500">
                            You have not filed any insurance claims.
                          </td>
                        </tr>
                      ) : (
                        memberState.insurance.claims.map((c) => (
                          <tr key={c.id}>
                            <td className="py-3 pr-4 font-mono font-semibold text-[#16325C]">
                              {c.claimReference}
                            </td>
                            <td className="py-3 pr-4">{c.claimType}</td>
                            <td className="py-3 pr-4">{c.affectedMemberName}</td>
                            <td className="py-3 pr-4">{c.incidentDate}</td>
                            <td className="py-3 pr-4 font-semibold text-[#B47B1E]">{c.status}</td>
                            <td className="py-3 text-stone-600">{c.notes || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
