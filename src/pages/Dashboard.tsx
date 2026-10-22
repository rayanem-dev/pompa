import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Droplets, Banknote, AlertTriangle, Scale, Package } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../lib/hooks';
import { litres, shiftTotals, tankTheoretical, daysAgo, toDay, today } from '../lib/calc';
import { money, vol } from '../lib/format';
import { PageHeader, Stat, Progress, Badge, Empty } from '../components/ui';

export default function Dashboard() {
  const { t } = useTranslation();
  const d = useData();

  const k = useMemo(() => {
    const closed = d.shifts.filter((s) => s.status === 'closed');
    const todays = closed.filter((s) => toDay(s.closed_at ?? '') === today());
    const tot = todays.map((s) => shiftTotals(s, d.readings));
    const stockSales = d.moves.filter((m) => m.type === 'out_sale' && m.date === today()).reduce((s, m) => s + m.qty * m.unit_price, 0);
    const days = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i));
    const chart = days.map((day) => {
      const row: Record<string, number | string> = { day: day.slice(5) };
      for (const f of d.fuels) row[f.name] = 0;
      for (const s of closed.filter((s) => toDay(s.closed_at ?? '') === day))
        for (const r of d.readings.filter((r) => r.shift_id === s.id)) {
          const f = d.fuels.find((x) => x.id === r.fuel_id);
          if (f) row[f.name] = (row[f.name] as number) + litres(r);
        }
      return row;
    });
    return {
      litres: tot.reduce((s, x) => s + x.litres, 0),
      revenue: tot.reduce((s, x) => s + x.received, 0) + stockSales,
      gap: tot.reduce((s, x) => s + x.gap, 0),
      open: d.shifts.filter((s) => s.status === 'open').length,
      chart,
    };
  }, [d.shifts, d.readings, d.moves, d.fuels]);

  const tanks = d.tanks.map((tk) => ({ tk, vol: tankTheoretical(tk, d.deliveries, d.readings, d.shifts) }));
  const lowStock = d.products.filter((p) => p.qty <= p.min_qty);
  const lowTanks = tanks.filter((x) => x.vol <= x.tk.min_level);
  const recent = d.shifts.filter((s) => s.status === 'closed').sort((a, b) => (b.closed_at ?? '').localeCompare(a.closed_at ?? '')).slice(0, 5);

  return (
    <>
      <PageHeader title={t('nav.dashboard')} subtitle={t('dash.today')} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('dash.litres')} value={vol(k.litres)} icon={<Droplets size={20} />} />
        <Stat label={t('dash.revenue')} value={money(k.revenue)} icon={<Banknote size={20} />} tone="green" />
        <Stat label={t('dash.gap')} value={money(k.gap)} icon={<Scale size={20} />} tone={k.gap < 0 ? 'red' : 'blue'} />
        <Stat label={t('dash.openShifts')} value={k.open} icon={<AlertTriangle size={20} />} tone="amber" />
      </div>

      {(lowTanks.length > 0 || lowStock.length > 0) && (
        <div className="mb-4 space-y-2">
          {lowTanks.map(({ tk }) => <div key={tk.id} className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700"><AlertTriangle size={16} /> {t('dash.lowTank', { name: tk.name })}</div>)}
          {lowStock.length > 0 && <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-800"><Package size={16} /> {t('dash.lowStock', { n: lowStock.length })}</div>}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <h2 className="mb-3 font-bold text-ink-900">{t('dash.week')}</h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer>
              <BarChart data={k.chart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} width={44} />
                <Tooltip />
                {d.fuels.map((f) => <Bar key={f.id} dataKey={f.name} stackId="a" fill={f.color} radius={[2, 2, 0, 0]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card lg:col-span-2">
          <h2 className="mb-3 font-bold text-ink-900">{t('dash.tanks')}</h2>
          {tanks.length === 0 ? <Empty text={t('tanks.none')} /> : (
            <div className="space-y-4">
              {tanks.map(({ tk, vol: v }) => (
                <div key={tk.id}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{tk.name}</span><span className="text-ink-500">{vol(v)} / {vol(tk.capacity)}</span></div>
                  <Progress value={v} max={tk.capacity} color={d.fuels.find((f) => f.id === tk.fuel_id)?.color} warn={v <= tk.min_level} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="mb-3 font-bold text-ink-900">{t('dash.recent')}</h2>
        {recent.length === 0 ? <p className="text-sm text-ink-500">{t('shifts.none')}</p> : (
          <div className="divide-y divide-ink-100">
            {recent.map((s) => {
              const x = shiftTotals(s, d.readings);
              return (
                <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div><div className="font-semibold">{s.attendant_name}</div><div className="text-xs text-ink-500">{vol(x.litres)} · {money(x.received)}</div></div>
                  {Math.abs(x.gap) < 1 ? <Badge tone="green">{t('shifts.balanced')}</Badge> : <Badge tone={x.gap < 0 ? 'red' : 'amber'}>{money(x.gap)}</Badge>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
