import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { HistoryRange, MonitorDetail } from '@/lib/api';

type Point = MonitorDetail['history']['points'][number];

export function percent(value: number | null) {
  if (value === null) return 'No data';
  if (value > 99.995 && value < 100) return '>99.99%';
  return value.toFixed(2) + '%';
}

const time = (iso: string) => new Date(iso).toLocaleString('en-US', {
  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
});

function describe(point: Point) {
  const interval = time(point.from) + ' – ' + time(point.to);
  return interval + ' · ' + (point.total
    ? percent(point.uptime) + ' uptime · ' + point.passed + '/' + point.total + ' passed'
    : 'No checks');
}

export default function HistoryCharts({ history, range }: {
  history: MonitorDetail['history']; range: HistoryRange;
}) {
  const [slot, setSlot] = useState<number | null>(null);
  const { points } = history;
  const label = { '24h': 'Hourly', '7d': '6-hour', '30d': 'Daily' }[range];
  const active = points[slot ?? points.length - 1];
  return (
    <section className="rounded-2xl border border-black/10 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-anton text-2xl uppercase">Response time</h2>
        <p className="text-xs text-black/60">{label} averages · Local time</p>
      </div>
      {history.responseTimeMs === null ? (
        <p className="py-14 text-center text-sm text-black/60">No response times recorded in this period.</p>
      ) : (
        <div className="mt-6 h-60 min-w-0 text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} accessibilityLayer>
              <defs>
                <linearGradient id="latency" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffe17c" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#ffe17c" stopOpacity={0.08} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#171e1920" />
              <XAxis dataKey="from" axisLine={false} tickLine={false} tickMargin={10} minTickGap={25}
                tickFormatter={iso => range === '24h' ? time(iso).slice(-5) :
                  range === '7d' ? time(iso) : time(iso).split(',')[0]} />
              <YAxis axisLine={false} tickLine={false} width={64} unit=" ms" />
              <Tooltip labelFormatter={(_, payload) => {
                const point = payload[0]?.payload as Point | undefined;
                return point ? time(point.from) + ' – ' + time(point.to) : '';
              }} formatter={value => [value + ' ms', 'Average']} />
              <Area dataKey="responseTimeMs" type="linear" stroke="#171e19" fill="url(#latency)"
                strokeWidth={2} dot={{ r: 2, fill: '#171e19' }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="mt-6 border-t border-black/10 pt-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-anton text-xl uppercase">Uptime history</h2>
          <span className="text-xs text-black/60">Green = Passed / Amber = Mixed / Red = Failed / Gray = No data</span>
        </div>
        <div className="mt-4 flex gap-0.5 sm:gap-1">
          {points.map((point, i) => (
            <button key={i} aria-label={describe(point)} aria-pressed={active === point}
              onFocus={() => setSlot(i)} onMouseEnter={() => setSlot(i)} onClick={() => setSlot(i)}
              className={`h-9 min-w-0 flex-1 rounded-sm transition-transform hover:scale-y-110
                ${active === point ? 'ring-1 ring-black ring-offset-1' : ''}
                ${!point.total ? 'bg-neutral-200' : !point.passed ? 'bg-red-500' :
                  point.passed === point.total ? 'bg-green-500' : 'bg-amber-400'}`} />
          ))}
        </div>
        <p className="mt-3 text-xs text-black/70">{describe(active)}</p>
      </div>
    </section>
  );
}
