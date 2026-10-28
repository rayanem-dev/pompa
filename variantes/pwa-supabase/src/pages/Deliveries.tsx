import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Plus, Truck, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { remove, save } from '../lib/db';
import { today } from '../lib/calc';
import { dateOnly, vol } from '../lib/format';
import type { Delivery } from '../lib/types';
import { Badge, Button, Empty, Field, Modal, PageHeader, Table } from '../components/ui';
import { useToast } from '../components/Toast';

const num = z.number({ invalid_type_error: 'Nombre requis' }).min(0, 'Doit être positif');
const schema = z.object({
  tank_id: z.string().min(1, 'Choisir une cuve'),
  date: z.string().min(1),
  supplier: z.string().min(1, 'Fournisseur requis'),
  bl_number: z.string().min(1, 'N° de bon requis'),
  volume_invoiced: num.positive('Doit être > 0'),
  volume_received: num,
  unit_cost: num,
});

export default function Deliveries() {
  const { t } = useTranslation();
  const d = useData();
  const [open, setOpen] = useState(false);
  const rows = d.deliveries.sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHeader title={t('nav.deliveries')} subtitle={t('deliv.sub')} actions={<Button onClick={() => setOpen(true)} disabled={!d.tanks.length}><Plus size={16} /> {t('deliv.add')}</Button>} />
      {rows.length === 0 ? <Empty icon={<Truck size={36} />} text={t('deliv.none')} /> : (
        <Table head={[t('common.date'), t('tanks.tank'), t('deliv.supplier'), 'BL', t('deliv.invoiced'), t('deliv.received'), t('shifts.gap'), '']}>
          {rows.map((r) => {
            const gap = r.volume_received - r.volume_invoiced;
            return (
              <tr key={r.id}>
                <td className="td">{dateOnly(r.date)}</td>
                <td className="td">{d.tanks.find((x) => x.id === r.tank_id)?.name}</td>
                <td className="td">{r.supplier}</td>
                <td className="td">{r.bl_number}</td>
                <td className="td">{vol(r.volume_invoiced)}</td>
                <td className="td">{vol(r.volume_received)}</td>
                <td className="td"><Badge tone={gap === 0 ? 'green' : 'red'}>{vol(gap)}</Badge></td>
                <td className="td"><button className="btn-ghost !p-1.5 text-red-500" onClick={() => confirm(t('common.confirmDelete')) && remove('deliveries', r.id)}><Trash2 size={16} /></button></td>
              </tr>
            );
          })}
        </Table>
      )}
      {open && <AddModal onClose={() => setOpen(false)} />}
    </>
  );
}

function AddModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { station } = useAuth();
  const d = useData();
  const toast = useToast();
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema), defaultValues: { date: today(), tank_id: '', supplier: '', bl_number: '', unit_cost: 0 },
  });
  const inv = watch('volume_invoiced');
  const rec = watch('volume_received');
  return (
    <Modal open onClose={onClose} title={t('deliv.add')}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
        await save<Delivery>('deliveries', station!.id, v);
        toast(t('common.saved'));
        onClose();
      })}>
        <Field label={t('tanks.tank')} error={errors.tank_id}>
          <select className="input" {...register('tank_id')}><option value="">—</option>{d.tanks.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('common.date')} error={errors.date}><input className="input" type="date" {...register('date')} /></Field>
          <Field label="N° BL" error={errors.bl_number}><input className="input" {...register('bl_number')} /></Field>
        </div>
        <Field label={t('deliv.supplier')} error={errors.supplier}><input className="input" {...register('supplier')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('deliv.invoiced')} error={errors.volume_invoiced}>
            <input className="input" type="number" step="any" inputMode="decimal" {...register('volume_invoiced', { valueAsNumber: true, onChange: (e) => !rec && setValue('volume_received', Number(e.target.value)) })} />
          </Field>
          <Field label={t('deliv.received')} error={errors.volume_received}><input className="input" type="number" step="any" inputMode="decimal" {...register('volume_received', { valueAsNumber: true })} /></Field>
        </div>
        <Field label={t('deliv.unitCost')} error={errors.unit_cost}><input className="input" type="number" step="any" inputMode="decimal" {...register('unit_cost', { valueAsNumber: true })} /></Field>
        {inv > 0 && rec >= 0 && inv !== rec && <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{t('deliv.gapWarn', { v: vol(rec - inv) })}</p>}
        <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
      </form>
    </Modal>
  );
}
