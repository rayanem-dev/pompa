import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Printer } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { amount, daysAgo, litres, shiftTotals, today, toDay } from '../lib/calc';
import { downloadCsv, money, vol } from '../lib/format';
import { Badge, Button, PageHeader, Stat, Table } from '../components/ui';

export default function Reports() {
  const { t } = useTranslation();
  const { station } = useAuth();
  const d = useData();
  const [from, setFrom] = useState(daysAgo(6));
  const [to, setTo] = useState(today());

  const r = useMemo(() => {
    const shifts = d.shifts.filter((s) => s.status === 'closed' && toDay(s.closed_at ?? '') >= from && toDay(s.closed_at ?? '') <= to);
    const ids = new Set(shifts.map((s) => s.id));
    const rs = d.readings.filter((x) => ids.has(x.shift_id));

    const byAtt = new Map<string, { name: string; shifts: number; litres: number; expected: number; received: number }>();
    for (const s of shifts) {
      const x = shiftTotals(s, d.readings);
      const cur = byAtt.get(s.attendant_id) ?? { name: s.attendant_name, shifts: 0, litres: 0, expected: 0, received: 0 };
      cur.shifts++; cur.litres += x.litres; cur.expected += x.expected; cur.received += x.received;
      byAtt.set(s.attendant_id, cur);
    }
    const byFuel = d.fuels.map((f) => {
      const rr = rs.filter((x) => x.fuel_id === f.id);
      return { name: f.name, litres: rr.reduce((s, x) => s + litres(x), 0), amount: rr.reduce((s, x) => s + amount(x), 0) };
    });
    const delivered = d.deliveries.filter((x) => x.date >= from && x.date <= to);
    const stockSales = d.moves.filter((m) => m.type === 'out_sale' && m.date >= from && m.date <= to);
    const stockRevenue = stockSales.reduce((s, m) => s + m.qty * m.unit_price, 0);
    const stockProfit = stockSales.reduce((s, m) => s + m.qty * (m.unit_price - (d.products.find((p) => p.id === m.product_id)?.buy_price ?? 0)), 0);
    const att = [...byAtt.values()];
    return {
      att, byFuel, stockRevenue, stockProfit,
      litres: att.reduce((s, a) => s + a.litres, 0),
      expected: att.reduce((s, a) => s + a.expected, 0),
      received: att.reduce((s, a) => s + a.received, 0),
      delivered: delivered.reduce((s, x) => s + x.volume_received, 0),
      deliveryGap: delivered.reduce((s, x) => s + (x.volume_received - x.volume_invoiced), 0),
    };
  }, [d, from, to]);

  const exportCsv = () => downloadCsv(`pompa_${from}_${to}.csv`, [
    [t('reports.attendant'), t('reports.shifts'), t('dash.litres'), t('shifts.expected'), t('shifts.received'), t('shifts.gap')],
    ...r.att.map((a) => [a.name, a.shifts, a.litres, a.expected, a.received, a.received - a.expected]),
    [],
    [t('reports.fuel'), t('dash.litres'), t('reports.amount')],
    ...r.byFuel.map((f) => [f.name, f.litres, f.amount]),
  ]);

  return (
    <>
      <PageHeader title={t('nav.reports')} subtitle={station?.name} actions={<>
        <Button variant="soft" onClick={exportCsv}><Download size={16} /> CSV</Button>
        <Button variant="soft" onClick={() => window.print()}><Printer size={16} /> PDF</Button>
      </>} />
      <div className="no-print mb-4 flex flex-wrap items-end gap-3">
        <label><span className="label">{t('reports.from')}</span><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label><span className="label">{t('reports.to')}</span><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        {[[t('reports.week'), 6], [t('reports.month'), 29]].map(([l, n]) => <Button key={String(l)} variant="ghost" onClick={() => { setFrom(daysAgo(n as number)); setTo(today()); }}>{l}</Button>)}
      </div>
      <p className="mb-3 hidden text-sm print:block">{from} → {to}</p>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('dash.litres')} value={vol(r.litres)} />
        <Stat label={t('shifts.received')} value={money(r.received)} tone="green" />
        <Stat label={t('shifts.gap')} value={money(r.received - r.expected)} tone={r.received - r.expected < 0 ? 'red' : 'blue'} />
        <Stat label={t('reports.delivered')} value={vol(r.delivered)} tone="blue" hint={r.deliveryGap !== 0 ? `${t('shifts.gap')} ${vol(r.deliveryGap)}` : undefined} />
      </div>

      <h2 className="mb-2 font-bold text-ink-900">{t('reports.byAttendant')}</h2>
      <div className="mb-5"><Table head={[t('reports.attendant'), t('reports.shifts'), t('dash.litres'), t('shifts.expected'), t('shifts.received'), t('shifts.gap')]}>
        {r.att.length === 0 && <tr><td className="td text-ink-400" colSpan={6}>{t('shifts.none')}</td></tr>}
        {r.att.map((a) => {
          const g = a.received - a.expected;
          return <tr key={a.name}><td className="td font-semibold">{a.name}</td><td className="td">{a.shifts}</td><td className="td">{vol(a.litres)}</td><td className="td">{money(a.expected)}</td><td className="td">{money(a.received)}</td><td className="td"><Badge tone={Math.abs(g) < 1 ? 'green' : g < 0 ? 'red' : 'amber'}>{money(g)}</Badge></td></tr>;
        })}
      </Table></div>

      <h2 className="mb-2 font-bold text-ink-900">{t('reports.byFuel')}</h2>
      <div className="mb-5"><Table head={[t('reports.fuel'), t('dash.litres'), t('reports.amount')]}>
        {r.byFuel.map((f) => <tr key={f.name}><td className="td font-semibold">{f.name}</td><td className="td">{vol(f.litres)}</td><td className="td">{money(f.amount)}</td></tr>)}
      </Table></div>

      <h2 className="mb-2 font-bold text-ink-900">{t('reports.counter')}</h2>
      <div className="grid grid-cols-2 gap-3"><Stat label={t('dash.revenue')} value={money(r.stockRevenue)} /><Stat label={t('reports.profit')} value={money(r.stockProfit)} tone="green" /></div>
    </>
  );
}
