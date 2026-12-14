'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, ArrowLeft, Clock, Edit, Pause, Play, Trash2, Zap } from 'lucide-react';
import { formatDistanceStrict } from 'date-fns';
import { api, type HistoryRange } from '@/lib/api';
import { formatTimeAgo } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EditMonitorModal } from '@/components/monitors/EditMonitorModal';
import HistoryCharts, { percent } from '@/components/monitors/HistoryCharts';

const timestamp = (value: string) => new Date(value).toLocaleString();
const actions = {
  pause: api.pauseMonitor,
  resume: api.resumeMonitor,
  check: api.checkMonitor,
  delete: api.deleteMonitor,
};

export default function MonitorPage() {
  const { id } = useParams<{ id: string }>();
  const [range, setRange] = useState<HistoryRange>('24h');
  const [modal, setModal] = useState<'edit' | 'delete' | null>(null);
  const router = useRouter();
  const client = useQueryClient();
  const detail = useQuery({
    queryKey: ['monitor', id, range],
    queryFn: () => api.getMonitor(id, range),
    refetchInterval: modal ? false : 30_000,
    refetchOnWindowFocus: !modal,
    retry: false,
  });

  function refresh() {
    setModal(null);
    return Promise.all([
      client.invalidateQueries({ queryKey: ['monitors'] }),
      client.invalidateQueries({ queryKey: ['monitor', id] }),
    ]);
  }

  const action = useMutation({
    mutationFn: async (key: keyof typeof actions) => { await actions[key](id); },
    onSuccess: async (_, key) => {
      if (key === 'delete') {
        client.invalidateQueries({ queryKey: ['monitors'] });
        router.replace('/dashboard');
      } else {
        await refresh();
      }
    },
    onError: () => setModal(null),
  });

  const back = <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold hover:underline">
    <ArrowLeft size={16} /> All monitors
  </Link>;
  const monitor = detail.data?.monitor;
  if (!monitor?.history) return (
    <div className="space-y-6">
      {back}
      {detail.isPending ? <p role="status">Loading monitor history…</p> :
        <div role="alert" className="flex items-center gap-4">
          {detail.error?.message || 'Monitor history is unavailable.'}
          <Button onClick={() => detail.refetch()} isLoading={detail.isFetching}>Retry</Button>
        </div>}
    </div>
  );

  const { history, incidents, checks } = monitor;
  const busy = action.isPending;
  return (
    <div className="max-w-7xl space-y-6 font-satoshi text-[#171e19]">
      {back}
      <header className="flex flex-wrap items-center justify-between gap-5 border-b border-black/10 pb-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="break-all font-anton text-4xl uppercase sm:text-5xl">{monitor.name}</h1>
            <StatusBadge status={monitor.status} />
          </div>
          <p className="mt-3 break-all font-mono text-xs">{monitor.method} {monitor.url}</p>
          <p className="mt-2 text-sm text-black/60">
            Every {monitor.intervalSeconds}s · Timeout {monitor.timeoutMs / 1000}s · Expected HTTP {monitor.expectedStatusMin}–{monitor.expectedStatusMax}
            {' · '}Last check: {formatTimeAgo(monitor.lastCheckedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={!monitor.isActive || busy} isLoading={busy && action.variables === 'check'}
            onClick={() => action.mutate('check')}><Zap size={15} /> Check now</Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => action.mutate(monitor.isActive ? 'pause' : 'resume')}>
            {monitor.isActive ? <><Pause size={15} /> Pause</> : <><Play size={15} /> Resume</>}
          </Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setModal('edit')}><Edit size={15} /> Edit</Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setModal('delete')}><Trash2 size={15} /> Delete</Button>
        </div>
      </header>
      {action.error && <p role="alert" className="text-red-700">{action.error.message}</p>}
      {detail.isError && <p role="alert">Refresh failed. Showing the last available results.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-anton text-2xl uppercase">Performance</h2>
        <div role="group" aria-label="History range" className="flex rounded-xl border border-black/10 bg-[#f8f9fa] p-1">
          {(['24h', '7d', '30d'] as const).map(value => (
            <button key={value} aria-pressed={range === value} onClick={() => setRange(value)}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase ${range === value ? 'bg-[#171e19] text-[#ffe17c]' : 'hover:bg-white'}`}>
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Uptime" value={percent(history.uptime)} icon={Activity} />
        <StatCard title="Avg. response" value={history.responseTimeMs === null ? 'No data' : history.responseTimeMs + ' ms'} icon={Clock} />
        <StatCard title="Total checks" value={history.total.toLocaleString()} subtitle={history.passed + ' passed · ' + (history.total - history.passed) + ' failed'} icon={Zap} />
      </div>
      <HistoryCharts key={range} history={history} range={range} />
      <section className="overflow-hidden rounded-2xl border border-black/10">
        <h2 className="p-5 font-anton text-2xl uppercase">Incident history</h2>
        {!incidents.length && <p className="px-5 pb-5 text-sm text-black/60">No incidents in this period.</p>}
        {incidents.map(incident => (
          <article key={incident.id} className="border-t border-black/10 p-5 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <strong className={incident.resolvedAt ? 'text-green-700' : 'text-red-700'}>
                {incident.resolvedAt ? 'Resolved' : 'Ongoing'}
              </strong>
              <span>{timestamp(incident.startedAt)}{incident.resolvedAt && ' – ' + timestamp(incident.resolvedAt)}</span>
              <span>{formatDistanceStrict(new Date(incident.startedAt), incident.resolvedAt ? new Date(incident.resolvedAt) : new Date())}</span>
            </div>
            <p className="mt-2 break-words text-black/60">{incident.cause || 'Check failed'}</p>
          </article>
        ))}
      </section>
      <section className="overflow-hidden rounded-2xl border border-black/10">
        <h2 className="p-5 font-anton text-2xl uppercase">Recent checks</h2>
        {!checks.length ? <p className="px-5 pb-5 text-sm text-black/60">No checks in this period.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8f9fa] text-xs uppercase text-black/60">
                <tr>{['Time', 'Result', 'HTTP', 'Response', 'Error'].map(title => <th key={title} className="px-5 py-3">{title}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {checks.map(check => (
                  <tr key={check.id}>
                    <td className="whitespace-nowrap px-5 py-3">{timestamp(check.checkedAt)}</td>
                    <td className={`px-5 font-bold ${check.isSuccess ? 'text-green-700' : 'text-red-700'}`}>{check.isSuccess ? 'Passed' : 'Failed'}</td>
                    <td className="px-5">{check.statusCode ?? '—'}</td>
                    <td className="whitespace-nowrap px-5">{check.responseTimeMs === null ? '—' : check.responseTimeMs + ' ms'}</td>
                    <td className="max-w-sm break-words px-5 py-3 text-xs">{check.errorMessage || check.errorType || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {modal === 'edit' && <EditMonitorModal isOpen monitor={monitor} onClose={() => setModal(null)} onSuccess={refresh} />}
      <ConfirmDialog isOpen={modal === 'delete'} title="Delete monitor?" variant="danger"
        description={`Deleting ${monitor.name} permanently removes its checks and incidents.`}
        confirmLabel="Delete monitor" isLoading={busy} onClose={() => setModal(null)} onConfirm={() => action.mutate('delete')} />
    </div>
  );
}
