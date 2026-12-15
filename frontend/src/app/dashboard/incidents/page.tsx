'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2, ChevronDown, RefreshCw, Search, XCircle } from 'lucide-react';
import { api, type Incident, type IncidentFilters } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const timestamp = (value: string) => new Date(value).toLocaleString();

function duration(incident: Incident, now: number) {
  const end = incident.resolvedAt ? Date.parse(incident.resolvedAt) : now;
  const seconds = Math.max(0, Math.floor((end - Date.parse(incident.startedAt)) / 1000));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return Math.floor(hours / 24) + 'd ' + hours % 24 + 'h';
  if (hours) return hours + 'h ' + minutes % 60 + 'm';
  if (minutes) return minutes + 'm ' + seconds % 60 + 's';
  return seconds + 's';
}

function Timeline({ incident }: { incident: Incident }) {
  const { data, isError, refetch } = useQuery({
    queryKey: ['incident', incident.id, incident.status],
    queryFn: () => api.getIncident(incident.id),
    refetchInterval: incident.status === 'OPEN' ? 30_000 : false,
  });
  if (isError) return <p role="alert">Could not load timeline. <button className="underline" onClick={() => refetch()}>Retry</button></p>;
  if (!data) return <p role="status">Loading timeline…</p>;
  return (
    <div className="mt-4 rounded-xl bg-[#f8f9fa] p-4 text-xs">
      <p className="font-bold">Latest checks during this incident · Local time</p>
      <ol className="mt-3 space-y-3 border-l border-black/15 pl-4">
        <li>Opened · {timestamp(data.incident.startedAt)}</li>
        {[...data.checks].reverse().map((check, index) => (
          <li key={index} className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <time dateTime={check.checkedAt}>{timestamp(check.checkedAt)}</time>
            <strong className={check.isSuccess ? 'text-green-700' : 'text-red-700'}>
              {check.isSuccess ? 'Passed' : 'Failed'}
            </strong>
            <span>{check.statusCode ? 'HTTP ' + check.statusCode : check.errorType}</span>
            {check.responseTimeMs !== null && <span>{check.responseTimeMs} ms</span>}
          </li>
        ))}
        {!data.checks.length && <li>No checks available for this period.</li>}
        <li>{data.incident.resolvedAt ? 'Resolved · ' + timestamp(data.incident.resolvedAt) : 'Ongoing'}</li>
      </ol>
    </div>
  );
}

function IncidentCard({ incident, now }: { incident: Incident; now: number }) {
  const [expanded, setExpanded] = useState(false);
  const open = incident.status === 'OPEN';
  const Icon = open ? XCircle : CheckCircle2;
  return (
    <article className={`rounded-2xl border bg-white p-5 sm:p-6 ${open ? 'border-red-200' : 'border-black/10'}`}>
      <div className="flex items-center flex-wrap gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${open ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          <Icon size={14} /> {incident.status}
        </span>
        <Link className="inline-flex items-center gap-1 break-all font-anton text-lg uppercase hover:underline"
          href={`/dashboard/monitors/${incident.monitorId}`}>
          {incident.monitor.name} <ArrowUpRight size={16} className="shrink-0" />
        </Link>
        <span className="ml-auto text-sm font-bold tabular-nums">{open ? 'Ongoing · ' : ''}{duration(incident, now)}</span>
      </div>
      <p className="my-3 break-words text-sm text-black/75">{incident.cause || 'No cause recorded'}</p>
      {incident.aiSummary && (
        <div className="mb-4 rounded-lg border border-[#ffe17c] bg-[#ffe17c]/15 p-3 text-sm">
          <strong>{incident.summarySource === 'AI' ? 'AI summary' : 'Summary'}</strong>
          <p>{incident.aiSummary}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-black/65">
        <span>Started {timestamp(incident.startedAt)}</span>
        {incident.resolvedAt && <span>Resolved {timestamp(incident.resolvedAt)}</span>}
        <span>Failed checks <strong>{incident.failedChecksCount}</strong></span>
        <button className="flex items-center gap-1 rounded-lg border border-black/10 px-3 py-2 font-bold text-black hover:bg-neutral-100 sm:ml-auto"
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Hide timeline' : 'View timeline'} <ChevronDown size={14} className={expanded ? 'rotate-180' : ''} />
        </button>
      </div>
      {expanded && <Timeline incident={incident} />}
    </article>
  );
}

const initial: IncidentFilters = { page: 1, search: '' };

export default function IncidentsPage() {
  const [filters, setFilters] = useState(initial);
  const [search, setSearch] = useState('');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setFilters(old =>
      old.search === search.trim() ? old : { ...old, page: 1, search: search.trim() }
    ), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isError, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ['incidents', filters],
    queryFn: () => api.getIncidents(filters),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
  const hasFilters = !!(filters.search || filters.monitorId || filters.status);
  return (
    <div className="max-w-7xl space-y-7 font-satoshi text-[#171e19]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-black/10 bg-[#f8f9fa] px-3 py-1 font-anton text-xs uppercase">
            <span className="h-2 w-2 rounded-full bg-[#ffe17c]" /> Incident log
          </div>
          <h1 className="font-anton text-4xl uppercase sm:text-5xl">Incidents</h1>
          <p className="mt-1 text-sm text-black/60">Track outages and recoveries across your monitors. Refreshes every 30 seconds.</p>
        </div>
        <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>
          <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} /> Refresh
        </Button>
      </header>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          ['Total incidents', data && data.counts.OPEN + data.counts.RESOLVED, 'border-black/10'],
          ['Open', data?.counts.OPEN, 'border-red-200 bg-red-50 text-red-700'],
          ['Resolved', data?.counts.RESOLVED, 'border-green-200 bg-green-50 text-green-700'],
        ].map(([label, count, color]) => (
          <div key={label} className={`rounded-2xl border p-3 font-anton sm:p-5 ${color}`}>
            <p className="text-xs uppercase">{label}</p>
            <p className="mt-1 text-3xl">{count ?? '—'}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-auto">
          <Search className="absolute left-4 top-3.5 text-black/50" size={16} />
          <input type="search" aria-label="Search incidents" placeholder="Search by service or cause" maxLength={100}
            value={search} onChange={e => setSearch(e.target.value)}
            className="h-11 w-full rounded-xl border border-black/15 pl-11 pr-3 text-sm" />
        </label>
        <select aria-label="Monitor" value={filters.monitorId ?? ''}
          onChange={e => setFilters({ ...filters, page: 1, monitorId: e.target.value || undefined })}
          className="h-11 w-full rounded-xl border border-black/15 bg-white px-3 text-sm sm:w-52">
          <option value="">All monitors</option>
          {data?.monitors.map(m => <option value={m.id} key={m.id}>{m.name}</option>)}
        </select>
        <div className="flex rounded-xl border border-black/10 bg-[#f8f9fa] p-1">
          {([undefined, 'OPEN', 'RESOLVED'] as const).map(status => (
            <button key={status ?? 'all'} aria-pressed={filters.status === status}
              onClick={() => setFilters({ ...filters, status, page: 1 })}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${filters.status === status ? 'bg-[#171e19] text-[#ffe17c]' : 'hover:bg-white'}`}>
              {status ?? 'ALL'}
            </button>
          ))}
        </div>
      </div>
      {isError && <div role="alert" className="flex items-center gap-3 text-sm">
        {data ? 'Refresh failed. Showing the last available results.' : 'Could not load incidents.'}
        <Button size="sm" onClick={() => refetch()}>Retry</Button>
      </div>}
      {!data && !isError && <p role="status">Loading incidents…</p>}
      {data && <div className="space-y-4" aria-busy={isPlaceholderData}>
        {!data.incidents.length && !isPlaceholderData && (
          <div className="rounded-2xl border border-black/10 bg-[#f8f9fa] p-10 text-center">
            <h2 className="font-anton text-xl uppercase">{hasFilters ? 'No matching incidents' : 'No incidents recorded'}</h2>
            {hasFilters ? <Button className="mt-3" size="sm" onClick={() => {
              setSearch(''); setFilters(initial);
            }}>Clear filters</Button> : <p className="mt-2 text-sm">Incidents appear after three consecutive failed checks.</p>}
          </div>
        )}
        {data.incidents.map(incident => <IncidentCard key={incident.id} incident={incident} now={now} />)}
        {data.pages > 1 && (
          <nav aria-label="Incident pagination" className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Button size="sm" variant="outline" disabled={isPlaceholderData || data.page <= 1}
              onClick={() => setFilters({ ...filters, page: data.page - 1 })}>Previous</Button>
            <span>Page {data.page} of {data.pages} · {data.matched} incidents</span>
            <Button size="sm" variant="outline" disabled={isPlaceholderData || data.page >= data.pages}
              onClick={() => setFilters({ ...filters, page: data.page + 1 })}>Next</Button>
          </nav>
        )}
      </div>}
    </div>
  );
}
