'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertOctagon,
  PauseCircle,
  PlayCircle,
  Trash2,
  Edit,
  ExternalLink,
  Zap,
} from 'lucide-react';
import { api, Monitor } from '@/lib/api';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { CreateMonitorModal } from '@/components/monitors/CreateMonitorModal';
import { EditMonitorModal } from '@/components/monitors/EditMonitorModal';
import { formatTimeAgo } from '@/lib/utils';

export default function MonitorsPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UP' | 'DOWN' | 'PAUSED'>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState<Monitor | null>(null);
  const [deletingMonitor, setDeletingMonitor] = useState<Monitor | null>(null);
  const [probingId, setProbingId] = useState<string | null>(null);

  // Fetch monitors with 15s polling
  const {
    data: monitorsData,
    isLoading: isMonitorsLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['monitors'],
    queryFn: () => api.getMonitors(),
    refetchInterval: 15 * 1000,
    refetchIntervalInBackground: false,
  });

  const monitors = monitorsData?.monitors || [];

  // Mutations
  const pauseMutation = useMutation({
    mutationFn: (id: string) => api.pauseMonitor(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['monitors'] }),
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => api.resumeMonitor(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['monitors'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteMonitor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monitors'] });
      setDeletingMonitor(null);
    },
  });

  const handleManualCheck = async (id: string) => {
    setProbingId(id);
    try {
      await api.checkMonitor(id);
      await queryClient.invalidateQueries({ queryKey: ['monitors'] });
    } catch (err) {
      console.error('Manual probe error:', err);
    } finally {
      setTimeout(() => setProbingId(null), 1000);
    }
  };

  const filteredMonitors = monitors.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.url.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const resultCount = filteredMonitors.length;
  const pageCount = Math.max(1, Math.ceil(resultCount / pageSize));
  // A deletion or a status change during polling can remove the last page.
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;
  const visibleMonitors = filteredMonitors.slice(start, start + pageSize);

  const totalMonitors = monitors.length;
  const operationalCount = monitors.filter((m) => m.status === 'UP').length;
  const downCount = monitors.filter((m) => m.status === 'DOWN').length;
  const pausedCount = monitors.filter((m) => m.status === 'PAUSED').length;

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header & Main Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 pb-6 border-b border-[#171e19]/10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f8f9fa] border border-[#171e19]/10 font-anton text-xs uppercase text-[#171e19] mb-2">
            <span className="h-2 w-2 rounded-full bg-[#ffe17c]" />
            COMMAND CENTER
          </div>
          <h1 className="font-anton text-4xl sm:text-5xl uppercase tracking-normal text-[#171e19] flex items-center gap-4">
            MONITORS
            {isRefetching && (
              <span className="text-xs font-satoshi font-semibold text-[#171e19]/60 flex items-center gap-1.5 normal-case tracking-normal">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#ffe17c]" />
                Refreshing...
              </span>
            )}
          </h1>
          <p className="font-satoshi text-sm text-[#171e19]/60 mt-1">
            Live probes scheduled at 60s intervals. 3-strike flap-proofing active.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="md"
            onClick={() => refetch()}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
            Sync
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsCreateModalOpen(true)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            ADD MONITOR
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="TOTAL ENDPOINTS"
          value={totalMonitors}
          subtitle="/ 10 FREE LIMIT"
          icon={Activity}
        />
        <StatCard
          title="OPERATIONAL"
          value={operationalCount}
          subtitle={totalMonitors > 0 ? `${Math.round((operationalCount / totalMonitors) * 100)}% HEALTHY` : '—'}
          icon={CheckCircle2}
          variant={operationalCount > 0 ? 'success' : 'default'}
        />
        <StatCard
          title="ACTIVE OUTAGES"
          value={downCount}
          subtitle={downCount > 0 ? 'ATTENTION REQUIRED' : 'ALL NOMINAL'}
          icon={AlertOctagon}
          variant={downCount > 0 ? 'danger' : 'default'}
        />
        <StatCard
          title="PAUSED"
          value={pausedCount}
          subtitle="MANUALLY SUSPENDED"
          icon={PauseCircle}
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#171e19]/40" />
          <input
            type="text"
            placeholder="Search by name or URL..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-[#171e19]/15 bg-white pl-11 pr-4 py-3 text-sm font-satoshi text-[#171e19] placeholder:text-[#171e19]/40 focus:outline-none focus:border-[#171e19] shadow-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#f8f9fa] border border-[#171e19]/10">
          {(['ALL', 'UP', 'DOWN', 'PAUSED'] as const).map((status) => (
            <button
              key={status}
              onClick={() => { setStatusFilter(status); setPage(1); }}
              className={`px-4 py-2 text-xs font-satoshi font-bold rounded-lg transition-all duration-200 ${
                statusFilter === status
                  ? 'bg-[#171e19] text-[#ffe17c] shadow-xs'
                  : 'text-[#171e19]/70 hover:text-[#171e19] hover:bg-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Monitors Table */}
      <div className="rounded-2xl border border-[#171e19]/10 bg-white shadow-sm overflow-hidden">
        {isMonitorsLoading ? (
          <div className="p-8 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : filteredMonitors.length === 0 ? (
          <div className="p-16 text-center">
            <EmptyState
              icon={Activity}
              title={monitors.length === 0 ? 'NO MONITORS CONFIGURED YET' : 'NO MATCHING MONITORS'}
              description={
                monitors.length === 0
                  ? 'Deploy your first HTTP/HTTPS health probe to start automated monitoring.'
                  : 'Try clearing your search query or adjust status filters.'
              }
              actionLabel={monitors.length === 0 ? '+ DEPLOY FIRST MONITOR' : undefined}
              onAction={monitors.length === 0 ? () => setIsCreateModalOpen(true) : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#171e19]/10 bg-[#f8f9fa] text-[#171e19]/60 font-anton uppercase tracking-wider text-xs">
                  <th className="py-4 px-6">SERVICE</th>
                  <th className="py-4 px-6">STATUS</th>
                  <th className="py-4 px-6">24H UPTIME</th>
                  <th className="py-4 px-6">RESPONSE</th>
                  <th className="py-4 px-6">LAST PROBE</th>
                  <th className="py-4 px-6 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171e19]/5 font-satoshi">
                {visibleMonitors.map((m) => (
                  <tr key={m.id} className="group hover:bg-[#f8f9fa]/70 transition-colors">
                    <td className="py-5 px-6">
                      <div className="flex flex-col">
                        <Link href={`/dashboard/monitors/${m.id}`} className="inline-flex w-fit items-center gap-1 font-anton text-base uppercase text-[#171e19] leading-tight hover:underline">
                          {m.name} <ChevronRight size={15} aria-hidden="true" />
                        </Link>
                        <a
                          href={m.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#171e19]/50 hover:text-[#171e19] transition-colors"
                        >
                          <span className="px-1.5 py-0.5 rounded bg-[#f8f9fa] border border-[#171e19]/10 text-[10px] font-bold text-[#171e19]">
                            {m.method}
                          </span>
                          <span className="truncate max-w-[200px] font-mono text-xs">{m.url}</span>
                          <ExternalLink className="h-3 w-3 opacity-50" />
                        </a>
                      </div>
                    </td>
                    <td className="py-5 px-6"><StatusBadge status={m.status} /></td>
                    <td className="py-5 px-6">
                      <div className="space-y-1.5">
                        {m.checksCount24h === 0 ? <span className="text-xs text-black/60">No data</span> : <>
                        <span className={`font-anton text-base tabular-nums ${
                          (m.uptime24h ?? 100) >= 99 ? 'text-green-600'
                            : (m.uptime24h ?? 100) >= 95 ? 'text-[#171e19]'
                            : 'text-red-500 font-bold'
                        }`}>
                          {(m.uptime24h ?? 100).toFixed(1)}%
                        </span>
                        <div className="h-1.5 w-24 bg-[#f8f9fa] rounded-full border border-[#171e19]/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              (m.uptime24h ?? 100) >= 99 ? 'bg-[#27c93f]'
                                : (m.uptime24h ?? 100) >= 95 ? 'bg-[#ffe17c]'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${m.uptime24h ?? 100}%` }}
                          />
                        </div>
                        </>}
                      </div>
                    </td>
                    <td className="py-5 px-6 tabular-nums">
                      {m.avgResponseTimeMs ? (
                        <span className={`font-anton text-base ${
                          m.avgResponseTimeMs < 200 ? 'text-green-600'
                            : m.avgResponseTimeMs < 800 ? 'text-[#171e19]'
                            : 'text-red-500'
                        }`}>
                          {m.avgResponseTimeMs}ms
                        </span>
                      ) : (
                        <span className="text-[#171e19]/30">—</span>
                      )}
                    </td>
                    <td className="py-5 px-6 text-[#171e19]/50 text-xs font-medium">
                      {m.lastCheckedAt ? formatTimeAgo(m.lastCheckedAt) : 'Pending'}
                    </td>
                    <td className="py-5 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => handleManualCheck(m.id)} disabled={probingId === m.id}
                          className="p-2 rounded-lg border border-[#171e19]/10 bg-white text-[#171e19] hover:bg-[#ffe17c] transition-colors disabled:opacity-40" title="Probe now">
                          <Zap className={`h-3.5 w-3.5 ${probingId === m.id ? 'animate-bounce' : ''}`} />
                        </button>
                        {m.status === 'PAUSED' ? (
                          <button onClick={() => resumeMutation.mutate(m.id)} disabled={resumeMutation.isPending}
                            className="p-2 rounded-lg border border-[#171e19]/10 bg-white text-[#171e19] hover:bg-[#27c93f] hover:text-white transition-colors" title="Resume">
                            <PlayCircle className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button onClick={() => pauseMutation.mutate(m.id)} disabled={pauseMutation.isPending}
                            className="p-2 rounded-lg border border-[#171e19]/10 bg-white text-[#171e19]/70 hover:bg-neutral-100 transition-colors" title="Pause">
                            <PauseCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button onClick={() => setEditingMonitor(m)}
                          className="p-2 rounded-lg border border-[#171e19]/10 bg-white text-[#171e19]/70 hover:bg-neutral-100 transition-colors" title="Edit">
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setDeletingMonitor(m)}
                          className="p-2 rounded-lg border border-[#171e19]/10 bg-white text-[#171e19]/70 hover:text-white hover:bg-red-500 hover:border-red-500 transition-colors" title="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {resultCount > 0 && (
          <nav aria-label="Monitor pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 bg-[#f8f9fa] px-4 py-3 text-xs font-satoshi text-[#171e19] sm:px-6">
            <span aria-live="polite" aria-atomic="true" className="tabular-nums">
              {start + 1}&ndash;{start + visibleMonitors.length} of {resultCount} {resultCount === 1 ? 'monitor' : 'monitors'}
            </span>
            <label className="flex items-center gap-2 sm:ml-auto">
              Rows per page
              <select
                value={pageSize}
                onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}
                className="h-9 rounded-lg border border-black/15 bg-white px-2 font-bold"
              >
                {[3, 5, 10].map(size => <option key={size}>{size}</option>)}
              </select>
            </label>
            {pageCount > 1 && (
              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" aria-label="Previous page"
                  disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                  <ChevronLeft size={16} />
                </Button>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map(number => (
                  <Button key={number} size="sm" className="w-9" aria-label={`Page ${number}`}
                    aria-current={currentPage === number ? 'page' : undefined}
                    variant={currentPage === number ? 'primary' : 'ghost'}
                    onClick={() => setPage(number)}>
                    {number}
                  </Button>
                ))}
                <Button size="sm" variant="outline" aria-label="Next page"
                  disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>
                  <ChevronRight size={16} />
                </Button>
              </div>
            )}
          </nav>
        )}
      </div>

      {/* Modals */}
      <CreateMonitorModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          setPage(1);
          queryClient.invalidateQueries({ queryKey: ['monitors'] });
        }}
      />
      {editingMonitor && (
        <EditMonitorModal
          isOpen={!!editingMonitor}
          monitor={editingMonitor}
          onClose={() => setEditingMonitor(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['monitors'] });
            setEditingMonitor(null);
          }}
        />
      )}
      {deletingMonitor && (
        <ConfirmDialog
          isOpen={!!deletingMonitor}
          title="DELETE MONITORED ENDPOINT"
          description={`Are you sure you want to permanently delete "${deletingMonitor.name}"? All historical check logs and incident records will be erased.`}
          confirmLabel="DELETE NOW"
          variant="danger"
          onClose={() => setDeletingMonitor(null)}
          onConfirm={() => deleteMutation.mutate(deletingMonitor.id)}
          isLoading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}
