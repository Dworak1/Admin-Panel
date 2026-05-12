import React from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import AdminLayout from '../layouts/AdminLayout';

// Pages — lazy loading keeps the login bundle small
import LoginPage from '../features/auth/LoginPage';
import DashboardPage from '../features/dashboard/DashboardPage';
import PendingQueue from '../features/articles/PendingQueue';
import PublishedArticles from '../features/articles/PublishedArticles';
import AIEditor from '../features/ai-editor/AIEditor';
import CategoriesPage from '../features/categories/CategoriesPage';
import LocationsPage from '../features/locations/LocationsPage';
import BreakingNewsPage from '../features/breaking-news/BreakingNewsPage';
import UsersPage from '../features/users/UsersPage';
import AdsPage from '../features/ads/AdsPage';
import ReportsPage from '../features/reports/ReportsPage';

// ─── Auth Guard ───────────────────────────────────────────────────────────────
// Protects all routes inside AdminLayout. Redirects to /login if not authenticated.
const RequireAuth: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Loading…</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

// ─── Ads Route Guard ─────────────────────────────────────────────────────────
// Ads management is Master Admin only.
const RequireMasterAdmin: React.FC = () => {
  const { isMasterAdmin } = useAuth();
  return isMasterAdmin ? <Outlet /> : <Navigate to="/" replace />;
};

// ─── Router ───────────────────────────────────────────────────────────────────
const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true,                element: <DashboardPage /> },
          { path: 'pending',            element: <PendingQueue /> },
          { path: 'published',          element: <PublishedArticles /> },
          { path: 'ai-editor',          element: <AIEditor /> },
          { path: 'categories',         element: <CategoriesPage /> },
          { path: 'locations',          element: <LocationsPage /> },
          { path: 'breaking-news',      element: <BreakingNewsPage /> },
          { path: 'users',              element: <UsersPage /> },
          { path: 'reports',            element: <ReportsPage /> },
          {
            element: <RequireMasterAdmin />,
            children: [
              { path: 'ads', element: <AdsPage /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="text-6xl font-black text-slate-200">404</p>
          <p className="text-slate-500 mt-2">Page not found</p>
          <a href="/" className="mt-4 inline-block btn-primary">Go home</a>
        </div>
      </div>
    ),
  },
]);

export const AppRoutes: React.FC = () => <RouterProvider router={router} />;
