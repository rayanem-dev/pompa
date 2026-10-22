import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Building2, Plus, CalendarPlus, Ban, CheckCircle2, Users } from 'lucide-react';
import { createStation, listStations, listStationUsers, updateStation } from '../lib/admin';
import type { Station } from '../lib/types';
import { Badge, Button, Empty, Field, Modal, PageHeader, Stat } from '../components/ui';
import { useToast } from '../components/Toast';
import { dateOnly } from '../lib/format';

const schema = z.object({
  name: z.string().min(2, 'Nom requis'), city: z.string().min(2, 'Ville requise'),
  owner: z.string().min(2, 'Propriétaire requis'), phone: z.string().optional().default(''),
  currency: z.string().min(1), expires_at: z.string().min(1, 'Date requise'),
  manager_name: z.string().min(2, 'Nom requis'), manager_email: z.string().email('Email invalide'),
  manager_password: z.string().min(6, '6 caractères minimum'),
});

const addDays = (iso: string | null, n: number) => {
  const base = iso && iso > new Date().toISOString().slice(0, 10) ? new Date(iso) : new Date();
  base.setDate(base.getDate() + n);
  return base.toISOString().slice(0, 10);
};

export default function Admin() {
  const { t } = useTranslation();
  const toast = useToast();
  const [stations, setStations] = useState<Station[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const s = await listStations();
      setStations(s);
      const c: Record<string, number> = {};
      for (const x of s) c[x.id] = (await listStationUsers(x.id)).length;
      setCounts(c);
    } catch (e) { toast((e as Error).message, 'err'); }
  }, [toast]);
  useEffect(() => { refresh(); }, [refresh]);

  const today = new Date().toISOString().slice(0, 10);
  const expired = (s: Station) => !!s.expires_at && s.expires_at < today;
  const act = async (fn: () => Promise<void>) => { try { await fn(); await refresh(); toast(t('common.saved')); } catch (e) { toast((e as Error).message, 'err'); } };

  return (
    <>
      <PageHeader title={t('nav.stations')} subtitle={t('admin.sub')} actions={<Button onClick={() => setOpen(true)}><Plus size={16} /> {t('admin.add')}</Button>} />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label={t('admin.total')} value={stations.length} icon={<Building2 size={20} />} />
        <Stat label={t('admin.active')} value={stations.filter((s) => s.status === 'active' && !expired(s)).length} icon={<CheckCircle2 size={20} />} tone="green" />
        <Stat label={t('admin.blocked')} value={stations.filter((s) => s.status === 'suspended' || expired(s)).length} icon={<Ban size={20} />} tone="red" />
      </div>
      {stations.length === 0 ? <Empty icon={<Building2 size={36} />} text={t('admin.none')} /> : (
        <div className="space-y-3">
          {stations.map((s) => (
            <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-bold text-ink-900">{s.name}
                  {s.status === 'suspended' ? <Badge tone="red">{t('admin.suspended')}</Badge> : expired(s) ? <Badge tone="amber">{t('admin.expired')}</Badge> : <Badge tone="green">{t('common.active')}</Badge>}
                </div>
                <div className="text-xs text-ink-500">{s.city} · {s.owner} · {s.phone}</div>
                <div className="mt-1 flex items-center gap-3 text-xs text-ink-500"><span><Users size={12} className="me-1 inline" />{counts[s.id] ?? 0}</span><span>{t('settings.expires')} : {s.expires_at ? dateOnly(s.expires_at) : '—'}</span><span>{s.currency}</span></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="soft" onClick={() => act(() => updateStation(s.id, { expires_at: addDays(s.expires_at, 30) }))}><CalendarPlus size={16} /> +30 {t('admin.days')}</Button>
                <Button variant="soft" onClick={() => act(() => updateStation(s.id, { expires_at: addDays(s.expires_at, 365) }))}>+1 {t('admin.year')}</Button>
                {s.status === 'active'
                  ? <Button variant="danger" onClick={() => confirm(t('admin.confirmSuspend')) && act(() => updateStation(s.id, { status: 'suspended' }))}><Ban size={16} /> {t('admin.suspend')}</Button>
                  : <Button variant="primary" onClick={() => act(() => updateStation(s.id, { status: 'active' }))}>{t('admin.reactivate')}</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {open && <AddModal onClose={() => setOpen(false)} onDone={refresh} />}
    </>
  );
}

function AddModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema), defaultValues: { currency: 'DA', expires_at: addDays(null, 30), phone: '' },
  });
  return (
    <Modal open onClose={onClose} title={t('admin.add')}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
        try { await createStation(v); toast(t('common.saved')); onDone(); onClose(); } catch (e) { toast((e as Error).message, 'err'); }
      })}>
        <Field label={t('settings.station')} error={errors.name}><input className="input" {...register('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('admin.city')} error={errors.city}><input className="input" {...register('city')} /></Field>
          <Field label={t('admin.phone')}><input className="input" {...register('phone')} /></Field>
          <Field label={t('admin.owner')} error={errors.owner}><input className="input" {...register('owner')} /></Field>
          <Field label={t('settings.currency')}><select className="input" {...register('currency')}>{['DA', 'MAD', 'TND', 'EUR', 'XOF', 'USD'].map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <Field label={t('settings.expires')} error={errors.expires_at}><input className="input" type="date" {...register('expires_at')} /></Field>
        <div className="rounded-xl bg-ink-50 p-3"><div className="mb-2 text-xs font-bold uppercase text-ink-500">{t('admin.manager')}</div>
          <div className="space-y-3">
            <Field label={t('team.name')} error={errors.manager_name}><input className="input" {...register('manager_name')} /></Field>
            <Field label={t('auth.email')} error={errors.manager_email}><input className="input" type="email" {...register('manager_email')} /></Field>
            <Field label={t('auth.password')} error={errors.manager_password}><input className="input" {...register('manager_password')} /></Field>
          </div>
        </div>
        <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
      </form>
    </Modal>
  );
}
