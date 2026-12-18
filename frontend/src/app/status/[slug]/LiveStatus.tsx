'use client';

import { useQuery } from '@tanstack/react-query';
import { api, type StatusReport } from '@/lib/api';
import StatusReportView from '@/components/StatusReportView';

export default function LiveStatus({ slug, initial }: { slug: string; initial: StatusReport | null }) {
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ['public-status', slug],
    queryFn: () => api.getPublicStatus(slug),
    initialData: initial ?? undefined,
    refetchInterval: 30_000,
    retry: false,
    gcTime: 0,
  });
  if (error) return (
    <p role="alert">This status page is unavailable. Retrying in 30 seconds.{' '}
      <button className="underline" disabled={isFetching} onClick={() => refetch()}>Try again</button>
    </p>
  );
  if (!data) return <p role="status">Loading service status…</p>;
  return <StatusReportView report={data} />;
}
