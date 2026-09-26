import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { ThemeProvider } from "./theme/ThemeContext";
import { ModeProvider } from "./lib/mode";
import { PagesProvider } from "./content/PagesContext";
import { NavProvider } from "./hooks/NavProvider";
import { Header } from "./components/site/Header";
import { Footer } from "./components/site/Footer";
import { usePageTracking } from "./lib/analytics";
import DynamicPage from "./pages/DynamicPage";
import NotFound from "./pages/NotFound";
import { PostDetail, ProjectDetail, ServiceDetail } from "./pages/Details";

const AdminApp = lazy(() => import("./admin/AdminApp"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  return null;
}

function PublicLayout() {
  usePageTracking();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-[100] rounded-full bg-sun px-4 py-2 text-sm font-semibold text-[#111010] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <ScrollToTop />
      <Header />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ModeProvider>
    <ThemeProvider>
      <PagesProvider>
        <NavProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/admin/*" element={<Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-zinc-50"><img src="/brand/mark.png" alt="" className="h-12 rounded-full animate-pulse opacity-50" /></div>}><AdminApp /></Suspense>} />
              <Route element={<PublicLayout />}>
                <Route path="/" element={<DynamicPage slugOverride="home" />} />
                <Route path="/services/:slug" element={<ServiceDetail />} />
                <Route path="/work/:slug" element={<ProjectDetail />} />
                <Route path="/writing/:slug" element={<PostDetail />} />
                <Route path="/blog/:slug" element={<PostDetail />} />
                <Route path="/articles/:slug" element={<PostDetail />} />
                <Route path="/:slug" element={<DynamicPage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </NavProvider>
      </PagesProvider>
    </ThemeProvider>
    </ModeProvider>
  );
}
