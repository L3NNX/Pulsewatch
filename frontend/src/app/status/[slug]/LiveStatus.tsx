'use client';

import { useQuery } from '@tanstack/react-query';
import { api, type StatusReport } from '@/lib/api';
import StatusReportView from '@/components/StatusReportView';

export default function LiveStatus({ slug, initial }: { slug: string; initial: StatusReport }) {
  const { data, error } = useQuery({
    queryKey: ['public-status', slug],
    queryFn: () => api.getPublicStatus(slug),
    initialData: initial,
    refetchInterval: 30_000,
    retry: false,
    gcTime: 0,
  });
  if (error) return <p role="alert">This status page is unavailable. Retrying in 30 seconds.</p>;
  return <StatusReportView report={data} />;
}
