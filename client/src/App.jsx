import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import CatalogPage from "./pages/CatalogPage";
import LibraryPage from "./pages/LibraryPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import DetailPage from "./pages/DetailPage";
import CollectionsPage from "./pages/CollectionsPage";
import CollectionPage from "./pages/CollectionPage";
import SharedCollectionPage from "./pages/SharedCollectionPage";
import StatisticsPage from "./pages/StatisticsPage";
import AdminPage from "./pages/admin/AdminPage";
import AdminWorkPage from "./pages/admin/AdminWorkPage";
import AdminReferencesPage from "./pages/admin/AdminReferencesPage";

function AppRoutes() {
  const { user } = useAuth();

  if (!user) return <AuthPage />;

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/catalog" replace />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="library/statistics" element={<StatisticsPage />} />
        <Route path="library/collections" element={<CollectionsPage />} />
        <Route path="library/collections/:id" element={<CollectionPage />} />
        <Route path="shared/collections/:token" element={<SharedCollectionPage />} />
        <Route path="recommendations" element={<RecommendationsPage />} />
        {user.role === "admin" && <>
          <Route path="admin" element={<AdminPage />} />
          <Route path="admin/new" element={<AdminWorkPage />} />
          <Route path="admin/works/:id" element={<AdminWorkPage />} />
          <Route path="admin/references" element={<AdminReferencesPage />} />
        </>}
        
        <Route path="work/:id" element={<DetailPage />} />
        <Route path="private/:id" element={<DetailPage />} />
        
        <Route path="*" element={<Navigate to="/catalog" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
