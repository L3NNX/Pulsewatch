export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
  };
}

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Monitor {
  id: string;
  userId: string;
  name: string;
  url: string;
  method: 'GET' | 'HEAD';
  intervalSeconds: number;
  timeoutMs: number;
  expectedStatusMin: number;
  expectedStatusMax: number;
  isActive: boolean;
  status: 'PENDING' | 'UP' | 'DOWN' | 'PAUSED';
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  lastCheckedAt: string | null;
  lastStatusChangeAt: string | null;
  createdAt: string;
  updatedAt: string;
  uptime24h?: number;
  avgResponseTimeMs?: number;
  checksCount24h?: number;
}

export type HistoryRange = '24h' | '7d' | '30d';

interface Metrics {
  total: number;
  passed: number;
  uptime: number | null;
  responseTimeMs: number | null;
}

export interface MonitorDetail extends Monitor {
  history: Metrics & { points: (Metrics & { from: string; to: string })[] };
  checks: {
    id: string;
    checkedAt: string;
    isSuccess: boolean;
    statusCode: number | null;
    responseTimeMs: number | null;
    errorType: string | null;
    errorMessage: string | null;
  }[];
  incidents: {
    id: string;
    status: 'OPEN' | 'RESOLVED';
    startedAt: string;
    resolvedAt: string | null;
    cause: string | null;
  }[];
}

export interface Incident {
  id: string;
  monitorId: string;
  monitor: { name: string };
  status: 'OPEN' | 'RESOLVED';
  cause: string | null;
  startedAt: string;
  resolvedAt: string | null;
  failedChecksCount: number;
  aiSummary: string | null;
  summarySource: 'AI' | 'TEMPLATE' | null;
}

export interface IncidentFilters {
  status?: Incident['status'];
  monitorId?: string;
  search: string;
  page: number;
}

export interface StatusSettings {
  title: string;
  slug: string;
  description: string;
  isPublic: boolean;
  monitorIds: string[];
}

export interface StatusReport {
  title: string;
  description: string | null;
  updatedAt: string;
  dates: string[];
  monitors: {
    name: string;
    status: Monitor['status'];
    uptime: number | null;
    days: (number | null)[];
  }[];
  incidents: { name: string; startedAt: string; resolvedAt: string | null }[];
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: options.credentials ?? 'include',
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const errorData = data as ApiErrorResponse | null;
    const message = errorData?.error?.message || `Request failed with status ${res.status}`;
    const err = new Error(message) as Error & { status: number; code?: string; details?: any[] };
    err.status = res.status;
    err.code = errorData?.error?.code;
    err.details = errorData?.error?.details;
    throw err;
  }

  return data as T;
}

export const api = {
  // Auth
  register: (payload: { email: string; password: string; name: string }) =>
    request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
    }),

  getMe: () =>
    request<{ user: User | null }>('/auth/me'),

  updateProfile: (name: string) =>
    request<{ user: User }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/auth/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getIncidents: ({ page, status, monitorId, search }: IncidentFilters) => {
    const query = new URLSearchParams({ page: String(page) });
    if (status) query.set('status', status);
    if (monitorId) query.set('monitorId', monitorId);
    if (search) query.set('search', search);
    return request<{
      incidents: Incident[];
      monitors: Pick<Monitor, 'id' | 'name'>[];
      counts: Record<Incident['status'], number>;
      matched: number;
      page: number;
      pages: number;
    }>(`/incidents?${query}`);
  },
  getIncident: (id: string) => request<{
    incident: Incident;
    checks: Omit<MonitorDetail['checks'][number], 'id' | 'errorMessage'>[];
  }>(`/incidents/${encodeURIComponent(id)}`),

  getStatusPage: () => request<{ page: StatusSettings | null }>('/status-page'),
  saveStatusPage: (page: StatusSettings) =>
    request<{ page: StatusSettings }>('/status-page', { method: 'PUT', body: JSON.stringify(page) }),
  previewStatusPage: () => request<StatusReport>('/status-page?preview=true'),
  getPublicStatus: (slug: string) =>
    request<StatusReport>('/public/status/' + encodeURIComponent(slug), { credentials: 'omit', cache: 'no-store' }),

  // Monitors
  getMonitors: () =>
    request<{ monitors: Monitor[] }>('/monitors'),

  getMonitor: (id: string, range: HistoryRange = '24h') =>
    request<{ monitor: MonitorDetail }>(`/monitors/${encodeURIComponent(id)}?range=${range}`),

  createMonitor: (payload: {
    name: string;
    url: string;
    method?: 'GET' | 'HEAD';
    intervalSeconds?: number;
    timeoutMs?: number;
    expectedStatusMin?: number;
    expectedStatusMax?: number;
  }) =>
    request<{ monitor: Monitor }>('/monitors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMonitor: (
    id: string,
    payload: Partial<{
      name: string;
      url: string;
      method: 'GET' | 'HEAD';
      intervalSeconds: number;
      timeoutMs: number;
      expectedStatusMin: number;
      expectedStatusMax: number;
      isActive: boolean;
    }>
  ) =>
    request<{ monitor: Monitor }>(`/monitors/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteMonitor: (id: string) =>
    request<{ success: boolean; message: string }>(`/monitors/${id}`, {
      method: 'DELETE',
    }),

  pauseMonitor: (id: string) =>
    request<{ monitor: Monitor }>(`/monitors/${id}/pause`, {
      method: 'POST',
    }),

  resumeMonitor: (id: string) =>
    request<{ monitor: Monitor }>(`/monitors/${id}/resume`, {
      method: 'POST',
    }),

  checkMonitor: (id: string) =>
    request<{ result: any }>(`/monitors/${id}/check`, {
      method: 'POST',
    }),
};
