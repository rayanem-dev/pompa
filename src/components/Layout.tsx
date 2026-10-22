import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, Timer, Droplets, Truck, Package, BarChart3, Users, Settings, Building2, LogOut, Wifi, WifiOff, RefreshCw, Languages, Fuel } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useSync, syncNow } from '../lib/sync';
import { setLang } from '../lib/i18n';
import { CLOUD } from '../lib/supabase';

export default function Layout() {
  const { t, i18n } = useTranslation();
  const { user, station, signOut } = useAuth();
  const sync = useSync();
  const role = user!.role;

  const items =
    role === 'superadmin'
      ? [{ to: '/admin', icon: Building2, label: t('nav.stations') }]
      : role === 'manager'
        ? [
            { to: '/', icon: LayoutDashboard, label: t('nav.dashboard') },
            { to: '/shifts', icon: Timer, label: t('nav.shifts') },
            { to: '/tanks', icon: Droplets, label: t('nav.tanks') },
            { to: '/deliveries', icon: Truck, label: t('nav.deliveries') },
            { to: '/stock', icon: Package, label: t('nav.stock') },
            { to: '/reports', icon: BarChart3, label: t('nav.reports') },
            { to: '/team', icon: Users, label: t('nav.team') },
            { to: '/settings', icon: Settings, label: t('nav.settings') },
          ]
        : [
            { to: '/shifts', icon: Timer, label: t('nav.shifts') },
            { to: '/stock', icon: Package, label: t('nav.stock') },
          ];

  const link = (compact: boolean) => ({ isActive }: { isActive: boolean }) =>
    compact
      ? `flex min-w-[68px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold ${isActive ? 'text-brand-700' : 'text-ink-500'}`
      : `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-100'}`;

  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print hidden w-64 shrink-0 flex-col border-e border-ink-100 bg-white p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="rounded-xl bg-brand-600 p-2 text-white"><Fuel size={20} /></div>
          <div>
            <div className="text-lg font-extrabold leading-none text-ink-900">Pompa</div>
            <div className="max-w-[10rem] truncate text-xs text-ink-500">{station?.name ?? 'Super admin'}</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} className={link(false)}>
              <i.icon size={18} /> {i.label}
            </NavLink>
          ))}
        </nav>
        <Footer />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-ink-100 bg-white/90 px-4 py-2.5 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-brand-600 p-1.5 text-white"><Fuel size={16} /></div>
            <span className="font-extrabold text-ink-900">{station?.name ?? 'Pompa'}</span>
          </div>
          <div className="flex items-center gap-1">
            <button className="btn-ghost !p-2" onClick={() => setLang(i18n.language === 'ar' ? 'fr' : 'ar')} aria-label="lang"><Languages size={18} /></button>
            <button className="btn-ghost !p-2" onClick={signOut} aria-label="logout"><LogOut size={18} /></button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-8 md:pb-8">
          <Suspense fallback={<div className="py-20 text-center text-ink-400">…</div>}><Outlet /></Suspense>
        </main>
        <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex gap-1 overflow-x-auto border-t border-ink-100 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur md:hidden">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} className={link(true)}>
              <i.icon size={20} /> {i.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );

  function Footer() {
    return (
      <div className="space-y-2 border-t border-ink-100 pt-3">
        {role !== 'superadmin' && <SyncBadge />}
        <div className="px-2 text-xs text-ink-500">
          <div className="font-semibold text-ink-700">{user!.full_name}</div>
          <div>{t(`roles.${role}`)}</div>
        </div>
        <div className="flex gap-1">
          <button className="btn-ghost flex-1 !py-2" onClick={() => setLang(i18n.language === 'ar' ? 'fr' : 'ar')}><Languages size={16} /> {i18n.language === 'ar' ? 'FR' : 'AR'}</button>
          <button className="btn-ghost flex-1 !py-2" onClick={signOut}><LogOut size={16} /> {t('auth.logout')}</button>
        </div>
      </div>
    );
  }

  function SyncBadge() {
    return (
      <button
        onClick={() => syncNow(station?.id ?? null)}
        className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${sync.online ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
      >
        {sync.syncing ? <RefreshCw size={14} className="animate-spin" /> : sync.online ? <Wifi size={14} /> : <WifiOff size={14} />}
        <span className="flex-1 text-start">
          {!CLOUD ? t('sync.demo') : !sync.online ? t('sync.offline') : sync.syncing ? t('sync.syncing') : sync.error ? t('sync.error') : t('sync.ok')}
          {sync.pending > 0 && ` · ${t('sync.pending', { n: sync.pending })}`}
        </span>
      </button>
    );
  }
}
