import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { remove, save } from '../lib/db';
import { setLang } from '../lib/i18n';
import { money, vol } from '../lib/format';
import type { Fuel, Nozzle, Pump, Tank } from '../lib/types';
import { LogoPicker } from '../components/Logo';
import { Badge, Button, Field, Modal, PageHeader } from '../components/ui';
import { useToast } from '../components/Toast';

const num = z.number({ invalid_type_error: 'Nombre requis' }).min(0, 'Doit être positif');
const fuelSchema = z.object({ name: z.string().min(2, 'Nom requis'), price: num.positive('Doit être > 0'), color: z.string() });
const tankSchema = z.object({
  name: z.string().min(2, 'Nom requis'), fuel_id: z.string().min(1, 'Choisir un carburant'),
  capacity: num.positive('Doit être > 0'), initial_volume: num, min_level: num,
}).refine((v) => v.initial_volume <= v.capacity, { path: ['initial_volume'], message: 'Supérieur à la capacité' });
const pumpSchema = z.object({ name: z.string().min(1, 'Nom requis') });
const nozzleSchema = z.object({
  name: z.string().min(1, 'Nom requis'), fuel_id: z.string().min(1, 'Requis'), tank_id: z.string().min(1, 'Requis'), last_index: num,
});

type Dlg = { kind: 'fuel'; row?: Fuel } | { kind: 'tank'; row?: Tank } | { kind: 'pump'; row?: Pump } | { kind: 'nozzle'; row?: Nozzle; pump_id: string } | null;

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { station } = useAuth();
  const d = useData();
  const [dlg, setDlg] = useState<Dlg>(null);
  const del = (table: 'fuels' | 'tanks' | 'pumps' | 'nozzles', id: string) => confirm(t('common.confirmDelete')) && remove(table, id);
  const Sec = ({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) => (
    <section className="card mb-4">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-ink-900">{title}</h2><Button variant="soft" className="!py-1.5" onClick={onAdd}><Plus size={14} /> {t('common.add')}</Button></div>
      <div className="divide-y divide-ink-100">{children}</div>
    </section>
  );
  const Item = ({ title, sub, onEdit, onDelete }: { title: React.ReactNode; sub?: React.ReactNode; onEdit: () => void; onDelete: () => void }) => (
    <div className="flex items-center justify-between py-2.5">
      <div><div className="text-sm font-semibold">{title}</div>{sub && <div className="text-xs text-ink-500">{sub}</div>}</div>
      <div className="flex"><button className="btn-ghost !p-1.5" onClick={onEdit}><Pencil size={16} /></button><button className="btn-ghost !p-1.5 text-red-500" onClick={onDelete}><Trash2 size={16} /></button></div>
    </div>
  );

  return (
    <>
      <PageHeader title={t('nav.settings')} subtitle={station?.name} />
      <section className="card mb-4">
        <h2 className="mb-3 font-bold text-ink-900">{t('settings.general')}</h2>
        <div className="mb-3 grid gap-1 text-sm text-ink-600">
          <div><b>{t('settings.station')} :</b> {station?.name} ({station?.city})</div>
          <div><b>{t('settings.currency')} :</b> {station?.currency}</div>
          <div><b>{t('settings.expires')} :</b> {station?.expires_at ?? '—'}</div>
        </div>
        <span className="label">{t('settings.language')}</span>
        <div className="flex gap-2">
          {[['fr', 'Français'], ['ar', 'العربية']].map(([k, l]) => <Button key={k} variant={i18n.language === k ? 'primary' : 'ghost'} onClick={() => setLang(k)}>{l}</Button>)}
        </div>
      </section>

      <section className="card mb-4"><h2 className="mb-3 font-bold text-ink-900">{t('settings.logo')}</h2><LogoPicker /></section>

      <Sec title={t('settings.fuels')} onAdd={() => setDlg({ kind: 'fuel' })}>
        {d.fuels.map((f) => <Item key={f.id} title={<span className="flex items-center gap-2"><i className="inline-block h-3 w-3 rounded-full" style={{ background: f.color }} />{f.name}</span>} sub={money(f.price) + ' / L'} onEdit={() => setDlg({ kind: 'fuel', row: f })} onDelete={() => del('fuels', f.id)} />)}
      </Sec>
      <Sec title={t('settings.tanks')} onAdd={() => setDlg({ kind: 'tank' })}>
        {d.tanks.map((x) => <Item key={x.id} title={x.name} sub={`${d.fuels.find((f) => f.id === x.fuel_id)?.name} · ${vol(x.capacity)}`} onEdit={() => setDlg({ kind: 'tank', row: x })} onDelete={() => del('tanks', x.id)} />)}
      </Sec>
      <Sec title={t('settings.pumps')} onAdd={() => setDlg({ kind: 'pump' })}>
        {d.pumps.map((p) => (
          <div key={p.id} className="py-2.5">
            <Item title={p.name} onEdit={() => setDlg({ kind: 'pump', row: p })} onDelete={() => del('pumps', p.id)} />
            <div className="ms-3 space-y-1 border-s-2 border-ink-100 ps-3">
              {d.nozzles.filter((n) => n.pump_id === p.id).map((n) => (
                <Item key={n.id} title={<>{n.name} <Badge>{d.fuels.find((f) => f.id === n.fuel_id)?.name}</Badge></>} sub={`${d.tanks.find((x) => x.id === n.tank_id)?.name} · ${t('settings.index')} ${n.last_index}`} onEdit={() => setDlg({ kind: 'nozzle', row: n, pump_id: p.id })} onDelete={() => del('nozzles', n.id)} />
              ))}
              <Button variant="ghost" className="!py-1 text-xs" onClick={() => setDlg({ kind: 'nozzle', pump_id: p.id })}><Plus size={12} /> {t('settings.addNozzle')}</Button>
            </div>
          </div>
        ))}
      </Sec>
      {dlg && <FormDialog dlg={dlg} onClose={() => setDlg(null)} />}
    </>
  );
}

function FormDialog({ dlg, onClose }: { dlg: NonNullable<Dlg>; onClose: () => void }) {
  const { t } = useTranslation();
  const { station } = useAuth();
  const d = useData();
  const toast = useToast();
  const schema = dlg.kind === 'fuel' ? fuelSchema : dlg.kind === 'tank' ? tankSchema : dlg.kind === 'pump' ? pumpSchema : nozzleSchema;
  const defaults: Record<string, unknown> = dlg.row ? { ...dlg.row } :
    dlg.kind === 'fuel' ? { name: '', price: 0, color: '#f97316' } :
    dlg.kind === 'tank' ? { name: '', fuel_id: '', capacity: 0, initial_volume: 0, min_level: 0 } :
    dlg.kind === 'pump' ? { name: '' } : { name: '', fuel_id: '', tank_id: '', last_index: 0 };
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>({ resolver: zodResolver(schema as z.ZodTypeAny), defaultValues: defaults });
  const e = errors as Record<string, { message?: string }>;
  const n = (k: string) => register(k, { valueAsNumber: true });
  const table = ({ fuel: 'fuels', tank: 'tanks', pump: 'pumps', nozzle: 'nozzles' } as const)[dlg.kind];
  const fuelSel = <select className="input" {...register('fuel_id')}><option value="">—</option>{d.fuels.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>;
  return (
    <Modal open onClose={onClose} title={t(`settings.dlg.${dlg.kind}`)}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v: Record<string, unknown>) => {
        const extra = dlg.kind === 'nozzle' ? { pump_id: dlg.pump_id } : {};
        await save(table, station!.id, { ...dlg.row, ...v, ...extra } as never);
        toast(t('common.saved')); onClose();
      })}>
        <Field label={t('team.name')} error={e.name}><input className="input" {...register('name')} /></Field>
        {dlg.kind === 'fuel' && <>
          <Field label={t('settings.price')} error={e.price}><input className="input" type="number" step="any" inputMode="decimal" {...n('price')} /></Field>
          <Field label={t('settings.color')}><input className="h-11 w-full rounded-xl border border-ink-200" type="color" {...register('color')} /></Field>
        </>}
        {dlg.kind === 'tank' && <>
          <Field label={t('reports.fuel')} error={e.fuel_id}>{fuelSel}</Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label={t('settings.capacity')} error={e.capacity}><input className="input" type="number" step="any" {...n('capacity')} /></Field>
            <Field label={t('settings.initial')} error={e.initial_volume}><input className="input" type="number" step="any" {...n('initial_volume')} /></Field>
            <Field label={t('settings.minLevel')} error={e.min_level}><input className="input" type="number" step="any" {...n('min_level')} /></Field>
          </div>
        </>}
        {dlg.kind === 'nozzle' && <>
          <Field label={t('reports.fuel')} error={e.fuel_id}>{fuelSel}</Field>
          <Field label={t('tanks.tank')} error={e.tank_id}><select className="input" {...register('tank_id')}><option value="">—</option>{d.tanks.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          <Field label={t('settings.index')} error={e.last_index}><input className="input" type="number" step="any" {...n('last_index')} /></Field>
        </>}
        <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
      </form>
    </Modal>
  );
}
