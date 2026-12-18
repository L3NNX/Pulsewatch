import { Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { StatusReport } from '@/lib/api';
import { StatusBadge } from './ui/StatusBadge';

function overall(services: StatusReport['monitors']) {
  const active = services.filter(m => m.status !== 'PAUSED');
  const down = active.filter(m => m.status === 'DOWN').length;
  if (!services.length) return 'No services listed';
  if (!active.length) return 'Monitoring paused';
  if (down === active.length) return 'Major outage';
  if (down) return 'Partial outage';
  if (active.some(m => m.status === 'PENDING')) return 'Checks pending';
  return active.length === services.length ? 'All systems operational' : 'Active services operational';
}

const timestamp = (iso: string) => iso.slice(0, 16).replace('T', ' ') + ' UTC';
const percent = (n: number | null) =>
  n === null ? 'No data' : n < 100 && n > 99.995 ? '>99.99%' : n.toFixed(2) + '%';

export default function StatusReportView({ report }: { report: StatusReport }) {
  const { monitors, incidents, dates } = report;
  const summary = overall(monitors);
  const outage = monitors.some(m => m.status === 'DOWN');
  const healthy = summary.endsWith('operational');
  const Icon = outage ? AlertTriangle : healthy ? CheckCircle2 : Activity;

  return (
    <div className="space-y-9 font-satoshi text-[#171e19] [overflow-wrap:anywhere]">
      <header>
        <h1 className="font-anton uppercase text-4xl sm:text-5xl">{report.title}</h1>
        {report.description && <p className="mt-3 max-w-2xl text-[#171e19]/70 whitespace-pre-line">{report.description}</p>}
      </header>
      <div role="status" className="flex items-center gap-4 rounded-2xl border border-black/10 bg-[#f8f9fa] p-5 sm:p-7">
        <Icon className={`h-9 w-9 shrink-0 ${outage ? 'text-red-600' : healthy ? 'text-green-600' : 'text-neutral-500'}`} />
        <div>
          <h2 className="font-anton text-2xl sm:text-3xl uppercase">{summary}</h2>
          <p className="text-xs mt-1 text-black/60">Updated {timestamp(report.updatedAt)}</p>
        </div>
      </div>
      <section>
        <h2 className="font-anton text-2xl uppercase mb-4">Service availability · 30 days</h2>
        <div className="rounded-2xl border border-black/10 divide-y divide-black/10">
          {!monitors.length && <p className="p-6">There are no services to display.</p>}
          {monitors.map((m, i) => (
            <article key={i} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-bold text-lg">{m.name}</h3>
                <StatusBadge status={m.status} label={m.status === 'PENDING' ? 'Pending' : undefined} />
              </div>
              <div className="flex gap-1 mt-4 mb-2">
                {m.days.map((n, d) => {
                  const label = dates[d] + ' · ' + percent(n);
                  return <span key={d} title={label} role="img" aria-label={label}
                    className={`flex-1 h-7 rounded-sm ${n === null ? 'bg-neutral-200' : n === 100 ? 'bg-green-500' : n === 0 ? 'bg-red-500' : 'bg-amber-400'}`} />;
                })}
              </div>
              <div className="flex justify-between text-xs text-black/60">
                <span>{dates[0]}</span><strong className="text-[#171e19]">{percent(m.uptime)}{m.uptime !== null && ' uptime'}</strong><span>Today</span>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-3 text-xs text-black/60">Each bar represents one UTC day. Green means all checks passed, amber means some failed, red means all failed, and gray means no checks.</p>
      </section>
      <section>
        <h2 className="font-anton text-2xl uppercase mb-4">Recent incidents</h2>
        <div className="rounded-2xl bg-[#f8f9fa] border border-black/10 divide-y divide-black/10 text-sm">
          {!incidents.length && <p className="p-6">No incidents reported in the past 30 days.</p>}
          {incidents.map((incident, i) => (
            <article key={i} className="p-5">
              <div className="flex flex-wrap gap-2 justify-between font-bold">
                <h3>{incident.name}</h3>
                <span className={incident.resolvedAt ? 'text-green-700' : 'text-red-700'}>
                  {incident.resolvedAt ? 'Resolved' : 'Ongoing'}
                </span>
              </div>
              <p className="mt-1 text-black/60">Started {timestamp(incident.startedAt)}
                {incident.resolvedAt && ' · Resolved ' + timestamp(incident.resolvedAt)}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
