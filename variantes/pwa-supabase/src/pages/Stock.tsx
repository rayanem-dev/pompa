import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Plus, Package, ArrowDownToLine, ArrowUpFromLine, Pencil, Trash2, Search } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { remove, save } from '../lib/db';
import { today } from '../lib/calc';
import { money } from '../lib/format';
import type { Product, StockMove } from '../lib/types';
import { Badge, Button, Empty, Field, Modal, PageHeader, Table } from '../components/ui';
import { useToast } from '../components/Toast';

const num = z.number({ invalid_type_error: 'Nombre requis' }).min(0, 'Doit être positif');
const productSchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  category: z.enum(['huile', 'filtre', 'consommable', 'autre']),
  unit: z.string().min(1, 'Unité requise'),
  qty: num, min_qty: num, buy_price: num, sell_price: num,
});
const moveSchema = z.object({
  type: z.enum(['in', 'out_sale', 'out_internal']),
  qty: num.positive('Doit être > 0'),
  unit_price: num,
  note: z.string().max(200).optional(),
});

export default function Stock() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const d = useData();
  const isManager = user!.role === 'manager';
  const [edit, setEdit] = useState<Product | 'new' | null>(null);
  const [move, setMove] = useState<Product | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const rows = d.products.filter((p) => (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  const value = d.products.reduce((s, p) => s + p.qty * p.buy_price, 0);

  return (
    <>
      <PageHeader title={t('nav.stock')} subtitle={`${t('stock.value')} : ${money(value)}`} actions={isManager && <Button onClick={() => setEdit('new')}><Plus size={16} /> {t('stock.add')}</Button>} />
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute start-3 top-3.5 text-ink-400" />
          <input className="input !ps-9" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">{t('stock.all')}</option>
          {['huile', 'filtre', 'consommable', 'autre'].map((c) => <option key={c} value={c}>{t(`stock.cat.${c}`)}</option>)}
        </select>
      </div>
      {rows.length === 0 ? <Empty icon={<Package size={36} />} text={t('stock.none')} /> : (
        <Table head={[t('stock.product'), t('stock.category'), t('stock.qty'), t('stock.sellPrice'), '']}>
          {rows.map((p) => (
            <tr key={p.id}>
              <td className="td font-semibold">{p.name}</td>
              <td className="td"><Badge>{t(`stock.cat.${p.category}`)}</Badge></td>
              <td className="td"><span className={p.qty <= p.min_qty ? 'font-bold text-red-600' : ''}>{p.qty} {p.unit}</span> {p.qty <= p.min_qty && <Badge tone="red">{t('stock.low')}</Badge>}</td>
              <td className="td">{money(p.sell_price)}</td>
              <td className="td">
                <div className="flex justify-end gap-1">
                  <Button variant="soft" className="!px-3 !py-1.5" onClick={() => setMove(p)}>{t('stock.move')}</Button>
                  {isManager && <button className="btn-ghost !p-1.5" onClick={() => setEdit(p)}><Pencil size={16} /></button>}
                  {isManager && <button className="btn-ghost !p-1.5 text-red-500" onClick={() => confirm(t('common.confirmDelete')) && remove('products', p.id)}><Trash2 size={16} /></button>}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
      {edit && <ProductModal product={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
      {move && <MoveModal product={move} onClose={() => setMove(null)} />}
    </>
  );
}

function ProductModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { station } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: product ?? { name: '', category: 'huile', unit: 'pièce', qty: 0, min_qty: 5, buy_price: 0, sell_price: 0 },
  });
  const f = (k: keyof z.infer<typeof productSchema>) => register(k, { valueAsNumber: true });
  return (
    <Modal open onClose={onClose} title={product ? t('common.edit') : t('stock.add')}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => { await save<Product>('products', station!.id, { ...product, ...v }); toast(t('common.saved')); onClose(); })}>
        <Field label={t('stock.product')} error={errors.name}><input className="input" {...register('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('stock.category')}><select className="input" {...register('category')}>{['huile', 'filtre', 'consommable', 'autre'].map((c) => <option key={c} value={c}>{t(`stock.cat.${c}`)}</option>)}</select></Field>
          <Field label={t('stock.unit')} error={errors.unit}><input className="input" {...register('unit')} /></Field>
          <Field label={t('stock.qty')} error={errors.qty}><input className="input" type="number" step="any" {...f('qty')} /></Field>
          <Field label={t('stock.minQty')} error={errors.min_qty}><input className="input" type="number" step="any" {...f('min_qty')} /></Field>
          <Field label={t('stock.buyPrice')} error={errors.buy_price}><input className="input" type="number" step="any" {...f('buy_price')} /></Field>
          <Field label={t('stock.sellPrice')} error={errors.sell_price}><input className="input" type="number" step="any" {...f('sell_price')} /></Field>
        </div>
        <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
      </form>
    </Modal>
  );
}

function MoveModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { t } = useTranslation();
  const { station } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<z.infer<typeof moveSchema>>({
    resolver: zodResolver(moveSchema), defaultValues: { type: 'out_sale', qty: 1, unit_price: product.sell_price, note: '' },
  });
  const type = watch('type');
  const types = [['in', ArrowDownToLine, 'stock.in'], ['out_sale', ArrowUpFromLine, 'stock.sale'], ['out_internal', ArrowUpFromLine, 'stock.internal']] as const;
  return (
    <Modal open onClose={onClose} title={product.name}>
      <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
        if (v.type !== 'in' && v.qty > product.qty) return toast(t('stock.insufficient'), 'err');
        await save<StockMove>('stock_moves', station!.id, { product_id: product.id, type: v.type, qty: v.qty, unit_price: v.type === 'in' ? 0 : v.unit_price, date: today(), note: v.note ?? '' });
        await save<Product>('products', station!.id, { ...product, qty: product.qty + (v.type === 'in' ? v.qty : -v.qty) });
        toast(t('common.saved'));
        onClose();
      })}>
        <div className="grid grid-cols-3 gap-2">
          {types.map(([k, Icon, label]) => (
            <button type="button" key={k} onClick={() => { setValue('type', k); setValue('unit_price', k === 'out_sale' ? product.sell_price : 0); }}
              className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-semibold ${type === k ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600'}`}>
              <Icon size={18} /> {t(label)}
            </button>
          ))}
        </div>
        <Field label={`${t('stock.qty')} (${product.unit})`} error={errors.qty} hint={`${t('stock.current')} : ${product.qty}`}><input className="input" type="number" step="any" inputMode="decimal" {...register('qty', { valueAsNumber: true })} /></Field>
        {type === 'out_sale' && <Field label={t('stock.sellPrice')} error={errors.unit_price}><input className="input" type="number" step="any" inputMode="decimal" {...register('unit_price', { valueAsNumber: true })} /></Field>}
        <Field label={t('common.note')}><input className="input" {...register('note')} /></Field>
        <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
      </form>
    </Modal>
  );
}
