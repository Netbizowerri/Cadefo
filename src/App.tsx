import React, { Component, Suspense, lazy, useLayoutEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { AuthProvider } from './lib/authContext.tsx';

// Route-based code splitting for mobile performance
const HomePage = lazy(() =>
  import('./pages/HomePage.tsx').then((m) => ({ default: m.HomePage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })),
);
const BusinessClubPage = lazy(() =>
  import('./pages/BusinessClubPage.tsx').then((m) => ({ default: m.BusinessClubPage })),
);
const BusinessClubJoinPage = lazy(() =>
  import('./pages/BusinessClubJoinPage.tsx').then((m) => ({ default: m.BusinessClubJoinPage })),
);
const MemberLoginPage = lazy(() =>
  import('./pages/MemberLoginPage.tsx').then((m) => ({ default: m.MemberLoginPage })),
);
const MemberDashboardPage = lazy(() =>
  import('./pages/MemberDashboardPage.tsx').then((m) => ({ default: m.MemberDashboardPage })),
);
const BookshopPage = lazy(() =>
  import('./pages/BookshopPage.tsx').then((m) => ({ default: m.BookshopPage })),
);
const ChallengeCollegePage = lazy(() =>
  import('./pages/ChallengeCollegePage.tsx').then((m) => ({ default: m.ChallengeCollegePage })),
);
const ChaplainsPage = lazy(() =>
  import('./pages/ChaplainsPage.tsx').then((m) => ({ default: m.ChaplainsPage })),
);
const NewsListPage = lazy(() =>
  import('./pages/NewsListPage.tsx').then((m) => ({ default: m.NewsListPage })),
);
const NewsDetailPage = lazy(() =>
  import('./pages/NewsDetailPage.tsx').then((m) => ({ default: m.NewsDetailPage })),
);
const InsurancePage = lazy(() =>
  import('./pages/InsurancePage.tsx').then((m) => ({ default: m.InsurancePage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage.tsx').then((m) => ({ default: m.ContactPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage.tsx').then((m) => ({ default: m.AdminDashboardPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/LegalPages.tsx').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/LegalPages.tsx').then((m) => ({ default: m.TermsPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/LegalPages.tsx').then((m) => ({ default: m.NotFoundPage })),
);

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-white border border-[#E5DFD3] rounded-2xl p-8">
            <h1 className="font-serif text-2xl font-semibold text-[#144024]">
              Something Went Wrong
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Please refresh the page to continue using the CADEFO web application.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#144024] text-white text-sm font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname, search, hash, key } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search, hash, key]);

  return null;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Layout>
            <Suspense
              fallback={
                <div className="py-24 text-center text-sm text-stone-500">
                  Loading CADEFO...
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/business-club" element={<BusinessClubPage />} />
                <Route path="/business-club/join" element={<BusinessClubJoinPage />} />
                <Route path="/business-club/login" element={<MemberLoginPage />} />
                <Route path="/business-club/account" element={<MemberDashboardPage />} />
                <Route path="/bookshop" element={<BookshopPage />} />
                <Route path="/challenge-college" element={<ChallengeCollegePage />} />
                <Route path="/chaplains" element={<ChaplainsPage />} />
                <Route path="/news" element={<NewsListPage />} />
                <Route path="/news/:slug" element={<NewsDetailPage />} />
                <Route path="/insurance" element={<InsurancePage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/adminlogin" element={<AdminDashboardPage />} />
                <Route path="/admin/*" element={<AdminDashboardPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </AppErrorBoundary>
  );
}
