import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AdminAuthProvider, RequireAuth, useAdminAuth } from "./components/auth";
import { AdminLayout } from "./components/AdminLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Bookings from "./pages/Bookings";
import Messages from "./pages/Messages";
import Subscribers from "./pages/Subscribers";
import PagesManager from "./pages/PagesManager";
import PageBuilder from "./pages/PageBuilder";
import { CollectionEditor, CollectionList } from "./pages/CollectionManager";
import NavManager from "./pages/NavManager";
import MediaLibraryPage from "./pages/MediaLibraryPage";
import ThemeSettingsPage from "./pages/ThemeSettingsPage";
import StoragePage from "./pages/StoragePage";
import CoverStudioPage from "./pages/CoverStudioPage";
import AdminUsers from "./pages/AdminUsers";

function SuperadminOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAdminAuth();
  return user?.role === "superadmin" ? <>{children}</> : <Navigate to="/admin" replace />;
}

const COLLECTION_KEYS = ["posts", "projects", "services"];

export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <Toaster position="top-right" closeButton toastOptions={{ style: { fontFamily: "var(--dl-font-body)", borderRadius: 18, background: "rgb(var(--surface))", color: "rgb(var(--ink))", border: "none", boxShadow: "0 2px 4px rgb(0 0 0 / .06), 0 24px 48px -20px rgb(0 0 0 / .35)" } }} />
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="messages" element={<Messages />} />
          <Route path="subscribers" element={<Subscribers />} />
          <Route path="pages" element={<PagesManager />} />
          <Route path="pages/:id" element={<PageBuilder />} />
          {COLLECTION_KEYS.map((k) => <Route key={k} path={k} element={<CollectionList key={k} name={k} />} />)}
          {COLLECTION_KEYS.map((k) => <Route key={`${k}-e`} path={`${k}/:id`} element={<CollectionEditor key={k} name={k} />} />)}
          <Route path="navigation" element={<NavManager />} />
          <Route path="media" element={<MediaLibraryPage />} />
          <Route path="covers" element={<CoverStudioPage />} />
          <Route path="theme" element={<ThemeSettingsPage />} />
          <Route path="storage" element={<SuperadminOnly><StoragePage /></SuperadminOnly>} />
          <Route path="users" element={<SuperadminOnly><AdminUsers /></SuperadminOnly>} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  );
}
