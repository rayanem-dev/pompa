import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { useAuth } from './lib/auth';
import Layout from './components/Layout';
import Login from './pages/Login';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Shifts = lazy(() => import('./pages/Shifts'));
const Tanks = lazy(() => import('./pages/Tanks'));
const Deliveries = lazy(() => import('./pages/Deliveries'));
const Stock = lazy(() => import('./pages/Stock'));
const Reports = lazy(() => import('./pages/Reports'));
const Team = lazy(() => import('./pages/Team'));
const Settings = lazy(() => import('./pages/Settings'));
const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  const { user, loading, blocked, signOut } = useAuth();
  const { t } = useTranslation();
  if (loading) return <div className="grid min-h-screen place-items-center text-ink-400">…</div>;
  if (!user) return <Login />;
  if (blocked)
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="card max-w-sm !p-8 text-center">
          <Lock className="mx-auto mb-3 text-red-500" size={36} />
          <h1 className="mb-2 text-xl font-bold">{t(`blocked.${blocked}`)}</h1>
          <p className="mb-5 text-sm text-ink-500">{t('blocked.help')}</p>
          <button className="btn-soft" onClick={signOut}>{t('auth.logout')}</button>
        </div>
      </div>
    );

  const role = user.role;
  const home = role === 'superadmin' ? '/admin' : role === 'manager' ? '/' : '/shifts';
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          {role === 'superadmin' && <Route path="/admin" element={<Admin />} />}
          {role === 'manager' && (
            <>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tanks" element={<Tanks />} />
              <Route path="/deliveries" element={<Deliveries />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/team" element={<Team />} />
              <Route path="/settings" element={<Settings />} />
            </>
          )}
          {role !== 'superadmin' && (
            <>
              <Route path="/shifts" element={<Shifts />} />
              <Route path="/stock" element={<Stock />} />
            </>
          )}
          <Route path="*" element={<Navigate to={home} replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
