import { useMemo, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Play, Square, Timer } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { db, save, uid } from '../lib/db';
import { litres, shiftTotals } from '../lib/calc';
import { dateTime, money, vol } from '../lib/format';
import type { Shift, Reading, Nozzle } from '../lib/types';
import { Badge, Button, Empty, Field, Modal, PageHeader } from '../components/ui';
import { useToast } from '../components/Toast';

const n = z.number({ invalid_type_error: 'Nombre requis' }).min(0, 'Doit être positif');

const openSchema = z.object({
  attendant_id: z.string().min(1, 'Choisir un pompiste'),
  readings: z.array(z.object({ nozzle_id: z.string(), name: z.string(), index_start: n })),
});
const closeSchema = z.object({
  readings: z.array(z.object({ id: z.string(), name: z.string(), index_start: z.number(), index_end: n })),
  cash: n, card: n, coupons: n, note: z.string().max(300).optional(),
}).superRefine((v, ctx) => {
  v.readings.forEach((r, i) => {
    if (r.index_end < r.index_start) ctx.addIssue({ code: 'custom', path: ['readings', i, 'index_end'], message: 'Index fin < index début' });
  });
});

export default function Shifts() {
  const { t } = useTranslation();
  const { user, station } = useAuth();
  const d = useData();
  const [opening, setOpening] = useState(false);
  const [closing, setClosing] = useState<Shift | null>(null);
  const [detail, setDetail] = useState<Shift | null>(null);
  const isManager = user!.role === 'manager';

  const shifts = useMemo(
    () => d.shifts.filter((s) => isManager || s.attendant_id === user!.id).sort((a, b) => b.opened_at.localeCompare(a.opened_at)),
    [d.shifts, isManager, user],
  );
  const myOpen = d.shifts.find((s) => s.status === 'open' && s.attendant_id === user!.id);

  return (
    <>
      <PageHeader
        title={t('nav.shifts')}
        subtitle={t('shifts.sub')}
        actions={<Button onClick={() => setOpening(true)} disabled={d.nozzles.length === 0}><Play size={16} /> {t('shifts.open')}</Button>}
      />
      {d.nozzles.length === 0 && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{t('shifts.noNozzles')}</p>}
      {!isManager && myOpen && <p className="mb-3 rounded-xl bg-brand-50 p-3 text-sm font-medium text-brand-800">{t('shifts.myOpen')}</p>}

      {shifts.length === 0 ? <Empty icon={<Timer size={36} />} text={t('shifts.none')} /> : (
        <div className="space-y-2.5">
          {shifts.map((s) => {
            const x = shiftTotals(s, d.readings);
            return (
              <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-bold text-ink-900">{s.attendant_name} {s.status === 'open' ? <Badge tone="amber">{t('shifts.statusOpen')}</Badge> : <Badge tone="slate">{t('shifts.statusClosed')}</Badge>}</div>
                  <div className="text-xs text-ink-500">{dateTime(s.opened_at)}{s.closed_at && ` → ${dateTime(s.closed_at)}`}</div>
                </div>
                {s.status === 'closed' && (
                  <div className="text-end text-sm">
                    <div className="font-semibold">{vol(x.litres)} · {money(x.received)}</div>
                    {Math.abs(x.gap) < 1 ? <Badge tone="green">{t('shifts.balanced')}</Badge> : <Badge tone={x.gap < 0 ? 'red' : 'amber'}>{t('shifts.gap')} {money(x.gap)}</Badge>}
                  </div>
                )}
                <div className="flex gap-2">
                  {s.status === 'open' && (isManager || s.attendant_id === user!.id) && <Button variant="soft" onClick={() => setClosing(s)}><Square size={14} /> {t('shifts.close')}</Button>}
                  <Button variant="ghost" onClick={() => setDetail(s)}>{t('common.details')}</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {opening && <OpenModal d={d} onClose={() => setOpening(false)} />}
      {closing && <CloseModal d={d} shift={closing} onClose={() => setClosing(null)} />}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.attendant_name} · ${dateTime(detail.opened_at)}` : ''}>
        {detail && <Detail shift={detail} />}
      </Modal>
    </>
  );
}

function Row({ l, v, bold, tone }: { l: string; v: string; bold?: boolean; tone?: 'ok' | 'bad' | 'warn' }) {
  const c = tone === 'bad' ? 'text-red-600' : tone === 'warn' ? 'text-amber-600' : tone === 'ok' ? 'text-emerald-600' : '';
  return <div className={`flex justify-between ${bold ? 'font-bold' : ''} ${c}`}><span>{l}</span><span>{v}</span></div>;
}

function Detail({ shift }: { shift: Shift }) {
const { t } = useTranslation();
const { user, station } = useAuth();
const d = useData();
const isManager = user!.role === 'manager';
  const rs = d.readings.filter((r) => r.shift_id === shift.id);
  const x = shiftTotals(shift, d.readings);
  return (
    <div className="space-y-3 text-sm">
      {rs.map((r) => (
        <div key={r.id} className="flex justify-between border-b border-ink-100 pb-2">
          <div><div className="font-semibold">{r.nozzle_name}</div><div className="text-xs text-ink-500">{r.index_start} → {r.index_end ?? '…'}</div></div>
          <div className="text-end"><div>{vol(litres(r))}</div><div className="text-xs text-ink-500">{money(litres(r) * r.price)}</div></div>
        </div>
      ))}
      {shift.status === 'closed' && (
        <div className="space-y-1 rounded-xl bg-ink-50 p-3">
          <Row l={t('shifts.expected')} v={money(x.expected)} />
          <Row l={t('shifts.cash')} v={money(shift.cash)} /><Row l={t('shifts.card')} v={money(shift.card)} /><Row l={t('shifts.coupons')} v={money(shift.coupons)} />
          <Row l={t('shifts.gap')} v={money(x.gap)} bold />
        </div>
      )}
      {shift.note && <p className="text-ink-500">“{shift.note}”</p>}
    </div>
  );
}

function OpenModal({ d, onClose }: { d: ReturnType<typeof useData>; onClose: () => void }) {
  const { t } = useTranslation();
  const { user, station } = useAuth();
  const isManager = user!.role === 'manager';
  const toast = useToast();
  const attendants = d.profiles.filter((p) => p.role === 'attendant' && p.active);
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<z.infer<typeof openSchema>>({
    resolver: zodResolver(openSchema),
    defaultValues: {
      attendant_id: isManager ? '' : user!.id,
      readings: d.nozzles.map((nz) => ({ nozzle_id: nz.id, name: nz.name, index_start: nz.last_index })),
    },
  });
  const { fields } = useFieldArray({ control, name: 'readings' });
  return (
    <Modal open onClose={onClose} title={t('shifts.open')}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
        const who = d.profiles.find((p) => p.id === v.attendant_id) ?? user!;
        if (d.shifts.some((s) => s.status === 'open' && s.attendant_id === who.id)) return toast(t('shifts.alreadyOpen'), 'err');
        const id = uid();
        await save<Shift>('shifts', station!.id, { id, attendant_id: who.id, attendant_name: who.full_name, opened_at: new Date().toISOString(), closed_at: null, status: 'open', cash: 0, card: 0, coupons: 0, note: '' });
        for (const r of v.readings) {
          const nz = d.nozzles.find((x) => x.id === r.nozzle_id)!;
          const fuel = d.fuels.find((f) => f.id === nz.fuel_id);
          await save<Reading>('readings', station!.id, { shift_id: id, nozzle_id: nz.id, nozzle_name: nz.name, fuel_id: nz.fuel_id, tank_id: nz.tank_id, price: fuel?.price ?? 0, index_start: r.index_start, index_end: null });
        }
        toast(t('shifts.opened'));
        onClose();
      })}>
        {isManager && (
          <Field label={t('shifts.attendant')} error={errors.attendant_id}>
            <select className="input" {...register('attendant_id')}><option value="">—</option>{attendants.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}</select>
          </Field>
        )}
        <div className="space-y-2">
          <span className="label">{t('shifts.startIndexes')}</span>
          {fields.map((f, i) => (
            <Field key={f.id} label={f.name} error={errors.readings?.[i]?.index_start}>
              <input className="input" type="number" step="any" inputMode="decimal" {...register(`readings.${i}.index_start`, { valueAsNumber: true })} />
            </Field>
          ))}
        </div>
        <Button className="w-full" disabled={isSubmitting}>{t('shifts.open')}</Button>
      </form>
    </Modal>
  );
}

function CloseModal({ d, shift, onClose }: { d: ReturnType<typeof useData>; shift: Shift; onClose: () => void }) {
  const { t } = useTranslation();
  const { user, station } = useAuth();
  const isManager = user!.role === 'manager';
  const toast = useToast();
  const rs = d.readings.filter((r) => r.shift_id === shift.id);
  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<z.infer<typeof closeSchema>>({
    resolver: zodResolver(closeSchema),
    defaultValues: {
      readings: rs.map((r) => ({ id: r.id, name: r.nozzle_name, index_start: r.index_start, index_end: r.index_start })),
      cash: 0, card: 0, coupons: 0, note: '',
    },
  });
  const { fields } = useFieldArray({ control, name: 'readings' });
  const w = watch();
  const expected = rs.reduce((s, r, i) => s + Math.max(0, (Number(w.readings?.[i]?.index_end) || 0) - r.index_start) * r.price, 0);
  const received = (Number(w.cash) || 0) + (Number(w.card) || 0) + (Number(w.coupons) || 0);
  const gap = received - expected;
  return (
    <Modal open onClose={onClose} title={`${t('shifts.close')} · ${shift.attendant_name}`}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
        for (const r of v.readings) {
          const row = rs.find((x) => x.id === r.id)!;
          await save<Reading>('readings', station!.id, { ...row, index_end: r.index_end });
          const nz = await db.nozzles.get(row.nozzle_id);
          if (nz) await save<Nozzle>('nozzles', station!.id, { ...nz, last_index: r.index_end });
        }
        await save<Shift>('shifts', station!.id, { ...shift, status: 'closed', closed_at: new Date().toISOString(), cash: v.cash, card: v.card, coupons: v.coupons, note: v.note ?? '' });
        toast(t('shifts.closed'));
        onClose();
      })}>
        <span className="label">{t('shifts.endIndexes')}</span>
        {fields.map((f, i) => (
          <Field key={f.id} label={`${f.name}  (${t('shifts.from')} ${f.index_start})`} error={errors.readings?.[i]?.index_end}>
            <input className="input" type="number" step="any" inputMode="decimal" {...register(`readings.${i}.index_end`, { valueAsNumber: true })} />
          </Field>
        ))}
        <div className="grid grid-cols-3 gap-2">
          <Field label={t('shifts.cash')} error={errors.cash}><input className="input" type="number" step="any" inputMode="decimal" {...register('cash', { valueAsNumber: true })} /></Field>
          <Field label={t('shifts.card')} error={errors.card}><input className="input" type="number" step="any" inputMode="decimal" {...register('card', { valueAsNumber: true })} /></Field>
          <Field label={t('shifts.coupons')} error={errors.coupons}><input className="input" type="number" step="any" inputMode="decimal" {...register('coupons', { valueAsNumber: true })} /></Field>
        </div>
        <Field label={t('common.note')}><input className="input" {...register('note')} /></Field>
        <div className="space-y-1 rounded-xl bg-ink-50 p-3 text-sm">
          <Row l={t('shifts.expected')} v={money(expected)} /><Row l={t('shifts.received')} v={money(received)} />
          <Row l={t('shifts.gap')} v={money(gap)} bold tone={Math.abs(gap) < 1 ? 'ok' : gap < 0 ? 'bad' : 'warn'} />
        </div>
        <Button className="w-full" disabled={isSubmitting}>{t('shifts.close')}</Button>
      </form>
    </Modal>
  );
}
