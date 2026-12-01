import { lazy, Suspense, type ReactNode } from 'react';
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useRouteError,
} from 'react-router';
import { AppShell } from './layout/AppShell';
import { useAuth } from './auth';
import { EmptyState, SkeletonList } from '../components/ui/States';
import { Button } from '../components/ui/Button';

const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const CapturePage = lazy(() => import('../features/capture/CapturePage'));
const TriagePage = lazy(() => import('../features/triage/TriagePage'));
const ComposerPage = lazy(() => import('../features/composer/ComposerPage'));
const DispatchPage = lazy(() => import('../features/dispatch/DispatchPage'));
const ReportsPage = lazy(() => import('../features/reports/ReportsPage'));
const ClientsPage = lazy(() => import('../features/clients/ClientsPage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));

const page = (element: ReactNode) => <Suspense fallback={<SkeletonList rows={4} />}>{element}</Suspense>;

/** Redirects unauthenticated users to /login, remembering where they were headed. */
function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="p-8">
        <SkeletonList rows={4} />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  { path: 'login', element: page(<LoginPage />), errorElement: <RouteError /> },
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/capture" replace /> },
          { path: 'capture', element: page(<CapturePage />) },
          { path: 'triage', element: page(<TriagePage />) },
          { path: 'composer', element: page(<ComposerPage />) },
          { path: 'dispatch', element: page(<DispatchPage />) },
          { path: 'dispatch/:reportId', element: page(<DispatchPage />) },
          { path: 'reports', element: page(<ReportsPage />) },
          { path: 'clients', element: page(<ClientsPage />) },
          { path: 'settings', element: page(<SettingsPage />) },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

function NotFound() {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="Página no encontrada"
      description="La ruta que buscás no existe."
      action={
        <Button variant="primary" onClick={() => navigate('/capture')}>
          Ir a Captura
        </Button>
      }
    />
  );
}

function RouteError() {
  const error = useRouteError();
  return (
    <div className="mx-auto max-w-lg p-8">
      <EmptyState
        title="Algo salió mal"
        description={error instanceof Error ? error.message : 'Error inesperado'}
        action={
          <Button variant="primary" onClick={() => window.location.assign('/capture')}>
            Volver al inicio
          </Button>
        }
      />
    </div>
  );
}
