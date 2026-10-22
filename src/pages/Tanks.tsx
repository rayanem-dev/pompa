import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Ruler, Droplets } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { save } from '../lib/db';
import { lastDip, tankTheoretical, today } from '../lib/calc';
import { dateOnly, vol } from '../lib/format';
import type { Dip, Tank } from '../lib/types';
import { Badge, Button, Empty, Field, Modal, PageHeader, Progress, Table } from '../components/ui';
import { useToast } from '../components/Toast';

const schema = z.object({
  date: z.string().min(1),
  volume_measured: z.number({ invalid_type_error: 'Nombre requis' }).min(0),
  note: z.string().max(200).optional(),
});

export default function Tanks() {
  const { t } = useTranslation();
  const d = useData();
  const [dipTank, setDipTank] = useState<Tank | null>(null);
  const rows = d.dips.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  return (
    <>
      <PageHeader title={t('nav.tanks')} subtitle={t('tanks.sub')} />
      {d.tanks.length === 0 ? <Empty icon={<Droplets size={36} />} text={t('tanks.none')} /> : (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {d.tanks.map((tk) => {
            const theo = tankTheoretical(tk, d.deliveries, d.readings, d.shifts);
            const ld = lastDip(tk.id, d.dips);
            const gap = ld ? ld.volume_measured - ld.volume_theoretical : null;
            const color = d.fuels.find((f) => f.id === tk.fuel_id)?.color;
            return (
              <div key={tk.id} className="card space-y-3">
                <div className="flex items-start justify-between">
                  <div><div className="font-bold text-ink-900">{tk.name}</div><div className="text-xs text-ink-500">{d.fuels.find((f) => f.id === tk.fuel_id)?.name}</div></div>
                  {theo <= tk.min_level && <Badge tone="red">{t('tanks.low')}</Badge>}
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-sm"><span className="text-ink-500">{t('tanks.theoretical')}</span><span className="font-bold">{vol(theo)}</span></div>
                  <Progress value={theo} max={tk.capacity} color={color} warn={theo <= tk.min_level} />
                  <div className="mt-1 text-end text-xs text-ink-400">{vol(tk.capacity)}</div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-500">{t('tanks.lastDip')}</span>
                  {ld ? <span>{vol(ld.volume_measured)} {gap !== null && <Badge tone={Math.abs(gap) > tk.capacity * 0.005 ? 'red' : 'green'}>{gap > 0 ? '+' : ''}{vol(gap)}</Badge>}</span> : <span className="text-ink-400">—</span>}
                </div>
                <Button variant="soft" className="w-full" onClick={() => setDipTank(tk)}><Ruler size={16} /> {t('tanks.dip')}</Button>
              </div>
            );
          })}
        </div>
      )}

      {rows.length > 0 && (
        <>
          <h2 className="mb-2 font-bold text-ink-900">{t('tanks.history')}</h2>
          <Table head={[t('common.date'), t('tanks.tank'), t('tanks.measured'), t('tanks.theoretical'), t('shifts.gap')]}>
            {rows.map((r) => {
              const g = r.volume_measured - r.volume_theoretical;
              return (
                <tr key={r.id}>
                  <td className="td">{dateOnly(r.date)}</td>
                  <td className="td">{d.tanks.find((x) => x.id === r.tank_id)?.name}</td>
                  <td className="td">{vol(r.volume_measured)}</td>
                  <td className="td">{vol(r.volume_theoretical)}</td>
                  <td className="td"><Badge tone={Math.abs(g) < 1 ? 'green' : g < 0 ? 'red' : 'amber'}>{vol(g)}</Badge></td>
                </tr>
              );
            })}
          </Table>
        </>
      )}
      {dipTank && <DipModal tank={dipTank} onClose={() => setDipTank(null)} />}
    </>
  );
}

function DipModal({ tank, onClose }: { tank: Tank; onClose: () => void }) {
  const { t } = useTranslation();
  const { station } = useAuth();
  const d = useData();
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema), defaultValues: { date: today(), note: '' },
  });
  return (
    <Modal open onClose={onClose} title={`${t('tanks.dip')} · ${tank.name}`}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
        if (v.volume_measured > tank.capacity) return toast(t('tanks.overCapacity'), 'err');
        const theo = tankTheoretical(tank, d.deliveries, d.readings, d.shifts);
        await save<Dip>('dips', station!.id, { tank_id: tank.id, date: v.date, volume_measured: v.volume_measured, volume_theoretical: theo, note: v.note ?? '' });
        toast(t('common.saved'));
        onClose();
      })}>
        <Field label={t('common.date')} error={errors.date}><input className="input" type="date" {...register('date')} /></Field>
        <Field label={t('tanks.measured')} error={errors.volume_measured} hint={`${t('tanks.theoretical')} : ${vol(tankTheoretical(tank, d.deliveries, d.readings, d.shifts))}`}>
          <input className="input" type="number" step="any" inputMode="decimal" {...register('volume_measured', { valueAsNumber: true })} />
        </Field>
        <Field label={t('common.note')}><input className="input" {...register('note')} /></Field>
        <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
      </form>
    </Modal>
  );
}
