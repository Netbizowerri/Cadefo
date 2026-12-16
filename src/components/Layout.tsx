import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, MessageCircle, X } from 'lucide-react';
import { useAuth } from '../lib/authContext.tsx';

export function CadefoCrest({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="8" fill="#16325C" />
      <circle cx="18" cy="18" r="11" stroke="#C98E2B" strokeWidth="1.5" />
      <path d="M18 9.5V26.5M12.5 15.5H23.5" stroke="#FAF8F3" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { publicConfig, memberToken } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [programsOpen, setProgramsOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setProgramsOpen(false);
  }, [location.key]);

  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return <div className="min-h-screen bg-[#FAF8F3] text-[#1C1917]">{children}</div>;
  }

  const whatsappHref = `https://wa.me/${publicConfig.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello CADEFO Secretariat, I would like to make an enquiry.',
  )}`;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2 ${
      isActive
        ? 'text-[#16325C] border-[#B47B1E]'
        : 'text-stone-700 border-transparent hover:text-[#16325C] hover:border-stone-300'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1C1917]">
      {/* Sticky Header adhering strictly to 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-[#B47B1E]"
          >
            <CadefoCrest className="w-8 h-8 shrink-0" />
            <span className="font-serif text-xl font-bold tracking-tight text-[#16325C]">
              CADEFO
            </span>
          </Link>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/business-club" className={navLinkClass}>
              Business Club
            </NavLink>
            <div
              className="relative"
              onMouseEnter={() => setProgramsOpen(true)}
              onMouseLeave={() => setProgramsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setProgramsOpen((o) => !o)}
                className="flex items-center gap-1 text-sm font-medium text-stone-700 hover:text-[#16325C] whitespace-nowrap shrink-0 py-1 cursor-pointer"
                aria-expanded={programsOpen}
              >
                Programs
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {programsOpen && (
                <div className="absolute left-0 top-full pt-2 w-56 z-50">
                  <div className="bg-white border border-[#E5DFD3] rounded-xl shadow-lg py-2">
                    <Link
                      to="/challenge-college"
                      onClick={() => setProgramsOpen(false)}
                      className="block px-4 py-2.5 text-sm text-stone-800 hover:bg-[#FAF8F3] hover:text-[#16325C]"
                    >
                      Challenge College
                    </Link>
                    <Link
                      to="/chaplains"
                      onClick={() => setProgramsOpen(false)}
                      className="block px-4 py-2.5 text-sm text-stone-800 hover:bg-[#FAF8F3] hover:text-[#16325C]"
                    >
                      CADEFO Chaplains
                    </Link>
                    <Link
                      to="/insurance"
                      onClick={() => setProgramsOpen(false)}
                      className="block px-4 py-2.5 text-sm text-stone-800 hover:bg-[#FAF8F3] hover:text-[#16325C]"
                    >
                      Life Insurance Group
                    </Link>
                    <Link
                      to="/bookshop"
                      onClick={() => setProgramsOpen(false)}
                      className="block px-4 py-2.5 text-sm text-stone-800 hover:bg-[#FAF8F3] hover:text-[#16325C]"
                    >
                      Bookshop
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <NavLink to="/news" className={navLinkClass}>
              News
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Zone 3: Member Login link + Gold CTA button */}
          <div className="hidden lg:flex items-center gap-5 shrink-0">
            <Link
              to={memberToken ? '/business-club/account' : '/business-club/login'}
              className="text-sm font-medium text-[#16325C] hover:text-[#B47B1E] whitespace-nowrap shrink-0 transition-colors"
            >
              {memberToken ? 'Member Account' : 'Member Login'}
            </Link>
            <Link
              to="/business-club/join"
              className="px-4 py-2.5 rounded-lg bg-[#B47B1E] hover:bg-[#9C6816] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              Join the Business Club
            </Link>
          </div>

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2.5 rounded-lg text-[#16325C] hover:bg-stone-200/60 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#E5DFD3] px-4 py-5 space-y-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/about', label: 'About Us' },
              { to: '/business-club', label: 'World Christian Business Club' },
              { to: '/challenge-college', label: 'Challenge College' },
              { to: '/chaplains', label: 'CADEFO Chaplains' },
              { to: '/insurance', label: 'Members’ Life Insurance Group' },
              { to: '/news', label: 'News Bulletin & Blogs' },
              { to: '/bookshop', label: 'Bookshop' },
              { to: '/contact', label: 'Contact Us' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-800 hover:bg-[#FAF8F3] hover:text-[#16325C]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-4 mt-3 border-t border-[#E5DFD3] flex flex-col gap-3">
              <Link
                to={memberToken ? '/business-club/account' : '/business-club/login'}
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 px-4 text-center rounded-lg border border-[#16325C] text-[#16325C] font-semibold text-sm"
              >
                {memberToken ? 'Member Account' : 'Member Login'}
              </Link>
              <Link
                to="/business-club/join"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 px-4 text-center rounded-lg bg-[#B47B1E] text-white font-semibold text-sm"
              >
                Join the Business Club
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#0F2342] text-stone-200 border-t border-[#16325C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <CadefoCrest className="w-8 h-8" />
                <span className="font-serif text-xl font-bold text-white tracking-tight">
                  CADEFO
                </span>
              </div>
              <p className="text-sm text-stone-300 leading-relaxed">
                Christian Africa Development Foundation. Raising ethical Christian enterprises,
                community chaplains, and compassionate member stewardship across Africa.
              </p>
            </div>

            <div>
              <h3 className="font-serif text-base font-semibold text-white mb-4">
                Foundation & Programs
              </h3>
              <ul className="space-y-2.5 text-sm text-stone-300">
                <li>
                  <Link to="/about" className="hover:text-[#E2B25C] transition-colors">
                    About CADEFO
                  </Link>
                </li>
                <li>
                  <Link to="/business-club" className="hover:text-[#E2B25C] transition-colors">
                    World Christian Business Club
                  </Link>
                </li>
                <li>
                  <Link to="/challenge-college" className="hover:text-[#E2B25C] transition-colors">
                    Challenge College
                  </Link>
                </li>
                <li>
                  <Link to="/chaplains" className="hover:text-[#E2B25C] transition-colors">
                    CADEFO Chaplains
                  </Link>
                </li>
                <li>
                  <Link to="/insurance" className="hover:text-[#E2B25C] transition-colors">
                    Members’ Life Insurance Group
                  </Link>
                </li>
                <li>
                  <Link to="/bookshop" className="hover:text-[#E2B25C] transition-colors">
                    Bookshop
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-serif text-base font-semibold text-white mb-4">
                Members & Governance
              </h3>
              <ul className="space-y-2.5 text-sm text-stone-300">
                <li>
                  <Link to="/business-club/join" className="hover:text-[#E2B25C] transition-colors">
                    Register Online
                  </Link>
                </li>
                <li>
                  <Link to="/business-club/login" className="hover:text-[#E2B25C] transition-colors">
                    Member Login
                  </Link>
                </li>
                <li>
                  <Link to="/news" className="hover:text-[#E2B25C] transition-colors">
                    News Bulletin & Blogs
                  </Link>
                </li>
                <li>
                  <Link to="/privacy-policy" className="hover:text-[#E2B25C] transition-colors">
                    Privacy Policy (NDPA)
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-[#E2B25C] transition-colors">
                    Membership Terms
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="hover:text-[#E2B25C] transition-colors">
                    Staff Admin Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-serif text-base font-semibold text-white mb-4">
                Secretariat Contact
              </h3>
              <div className="space-y-2.5 text-sm text-stone-300">
                <p>{publicConfig.contactAddress}</p>
                <p>
                  <a
                    href={`tel:${publicConfig.contactPhone}`}
                    className="hover:text-[#E2B25C] transition-colors"
                  >
                    {publicConfig.contactPhone}
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${publicConfig.contactEmail}`}
                    className="hover:text-[#E2B25C] transition-colors"
                  >
                    {publicConfig.contactEmail}
                  </a>
                </p>
                <div className="flex items-center gap-4 pt-2 text-xs text-stone-300">
                  {publicConfig.facebookUrl && (
                    <a
                      href={publicConfig.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#E2B25C]"
                    >
                      Facebook
                    </a>
                  )}
                  {publicConfig.xUrl && (
                    <a
                      href={publicConfig.xUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#E2B25C]"
                    >
                      X
                    </a>
                  )}
                  {publicConfig.linkedinUrl && (
                    <a
                      href={publicConfig.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#E2B25C]"
                    >
                      LinkedIn
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
            <p>
              © {new Date().getFullYear()} Christian Africa Development Foundation (CADEFO). All
              rights reserved.
            </p>
            <div className="flex items-center gap-5">
              <Link to="/privacy-policy" className="hover:text-white">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-white">
                Terms of Membership
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Click-to-Chat Button */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with CADEFO on WhatsApp"
        className="fixed bottom-4 right-4 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold shadow-lg transition-transform duration-150 hover:-translate-y-0.5"
      >
        <MessageCircle className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp Desk</span>
      </a>
    </div>
  );
}
