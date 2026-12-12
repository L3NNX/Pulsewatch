'use client';

import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, Eye, Globe, Save } from 'lucide-react';
import { api, type StatusSettings } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import StatusReportView from '@/components/StatusReportView';

const empty: StatusSettings = { title: '', description: '', slug: '', isPublic: false, monitorIds: [] };
const field = 'block mt-2 w-full rounded-xl border border-black/15 p-3 text-sm font-normal focus:border-black focus:outline-none';

export default function StatusPagesPage() {
  const account = useQuery({ queryKey: ['currentUser'], queryFn: api.getMe });
  const user = account.data?.user;
  if (!user) return null;
  return user.email === 'demo@pulsewatch.dev' ? <DemoStatusPage /> : <StatusEditor key={user.id} />;
}

function DemoStatusPage() {
  const report = useQuery({
    queryKey: ['public-status', 'demo'],
    queryFn: () => api.getPublicStatus('demo'),
    refetchInterval: 30_000,
  });
  const [copyMessage, setCopyMessage] = useState('');

  async function copyDemoLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/status/demo');
      setCopyMessage('Link copied.');
    } catch {
      setCopyMessage('Open the page to copy its address.');
    }
  }

  return (
    <div className="max-w-4xl space-y-7 font-satoshi text-[#171e19]">
      <div className="flex flex-wrap items-center gap-3 border-b border-black/10 pb-5">
        <h2 className="mr-auto font-anton text-2xl uppercase">Status page</h2>
        <Button variant="outline" size="sm" onClick={copyDemoLink}><Copy size={15} /> Copy link</Button>
        <a href="/status/demo" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border-2 border-[#171e19] bg-[#ffe17c] px-4 py-2 font-anton uppercase">
          Open public page <ExternalLink size={16} />
        </a>
      </div>
      {copyMessage && <p role="status" className="text-sm">{copyMessage}</p>}
      <p className="rounded-xl bg-[#ffe17c]/30 p-4 text-sm">
        This shared demo is read-only. Sign in with your own account to choose services and publish a page.
      </p>
      {report.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          {report.data ? 'Showing the last available report. Refresh failed.' : 'The public demo report is unavailable.'}
          <Button size="sm" isLoading={report.isFetching} onClick={() => report.refetch()}>Retry</Button>
        </div>
      )}
      {report.data ? <StatusReportView report={report.data} /> :
        report.isPending && <p role="status">Loading service status?</p>}
    </div>
  );
}

function StatusEditor() {
  const client = useQueryClient();
  const settings = useQuery({ queryKey: ['status-page'], queryFn: api.getStatusPage });
  const services = useQuery({ queryKey: ['monitors'], queryFn: api.getMonitors });
  const [draft, setDraft] = useState<StatusSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const saved = settings.data?.page;
  const form = draft ?? saved ?? empty;
  const preview = useQuery({
    queryKey: ['status-preview', saved?.slug],
    queryFn: api.previewStatusPage,
    enabled: showPreview && !!saved,
    staleTime: 0,
  });

  function edit(changes: Partial<StatusSettings>) {
    setDraft({ ...form, ...changes });
    setError('');
    setMessage('');
    setShowPreview(false);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!form.title.trim()) return setError('Enter a title.');
    if (form.isPublic && !form.monitorIds.length) return setError('Select at least one service to publish.');
    setSaving(true);
    try {
      const result = await api.saveStatusPage(form);
      await client.cancelQueries({ queryKey: ['status-page'] });
      client.setQueryData(['status-page'], result);
      client.removeQueries({ queryKey: ['status-preview'], type: 'inactive' });
      setDraft(null);
      setMessage(result.page.isPublic ? 'Public page saved.' : 'Page saved privately.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save page.');
    } finally {
      setSaving(false);
    }
  }

  async function copyLink() {
    if (!saved?.isPublic) return;
    try {
      await navigator.clipboard.writeText(window.location.origin + '/status/' + saved.slug);
      setMessage('Public link copied.');
    } catch {
      setError('Could not copy the link. Open the page and copy its address.');
    }
  }

  const failure = settings.error ?? services.error;
  const expired = failure && 'status' in failure && failure.status === 401;
  if (expired) return (
    <p role="alert">Your session expired. <a className="underline" href="/login?callbackUrl=/dashboard/status-pages">Sign in again</a></p>
  );
  if (failure && (!settings.data || !services.data)) return (
    <div role="alert" className="flex flex-wrap items-center gap-3">
      Could not load {settings.error ? 'your status page settings' : 'the monitor list'}.
      <Button isLoading={settings.isFetching || services.isFetching} onClick={() => {
        if (settings.isError) settings.refetch();
        if (services.isError) services.refetch();
      }}>Retry</Button>
    </div>
  );
  if (!settings.data || !services.data) return <p role="status">Loading your status page?</p>;

  return (
    <div className="max-w-4xl space-y-7 font-satoshi text-[#171e19]">
      <header className="border-b border-black/10 pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-[#f8f9fa] px-3 py-1 font-anton uppercase text-xs">
          <span className={`h-2 w-2 rounded-full ${saved?.isPublic ? 'bg-green-500' : 'bg-neutral-400'}`} />
          {saved?.isPublic ? 'Published' : saved ? 'Private' : 'Not published'}
        </div>
        <h1 className="mt-2 font-anton text-4xl sm:text-5xl uppercase">Status page</h1>
        <p className="mt-2 text-sm text-black/60">Share service health and recent incidents with your customers.</p>
      </header>

      {saved && <div className="rounded-2xl border border-black/10 bg-[#f8f9fa] p-5 flex gap-3 flex-wrap items-center">
        <Globe className="h-5 w-5" />
        <code className="text-sm flex-1 break-all">/status/{saved.slug}</code>
        <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)} aria-expanded={showPreview}>
          <Eye size={15} />{showPreview ? 'Close preview' : 'Preview saved page'}
        </Button>
        {saved.isPublic && <>
          <Button variant="outline" size="sm" onClick={copyLink}><Copy size={15} /> Copy link</Button>
          <a target="_blank" rel="noopener noreferrer" href={'/status/' + saved.slug} className="flex gap-1 items-center text-sm font-bold">
            Open <ExternalLink size={15} />
          </a>
        </>}
      </div>}
      {showPreview && <div className="p-5 rounded-2xl border border-black/15">
        {preview.isError ? 'Could not load preview.' : preview.isFetching || !preview.data
          ? 'Loading preview?' : <StatusReportView report={preview.data} />}
      </div>}
      {failure && <p role="alert">Refresh failed. Showing the last saved data.</p>}

      <form onSubmit={save}>
        <fieldset disabled={saving} className="min-w-0 space-y-6 rounded-2xl border border-black/10 p-5 sm:p-8 text-sm">
          <div className="grid sm:grid-cols-2 gap-5">
            <label className="font-bold">Page title
              <input className={field} placeholder="Acme Status" required maxLength={100}
                value={form.title} onChange={e => edit({ title: e.target.value })} />
            </label>
            <label className="font-bold">URL slug
              <input className={field} placeholder="acme" required maxLength={64}
                pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use lowercase letters, numbers and single hyphens."
                value={form.slug} onChange={e => edit({ slug: e.target.value.toLowerCase() })} />
              <span className="block mt-1 text-xs text-black/60 font-normal break-all">/status/{form.slug || 'your-slug'}</span>
            </label>
          </div>
          <label className="block font-bold">Description (optional)
            <textarea className={field} rows={2} maxLength={300} value={form.description}
              onChange={e => edit({ description: e.target.value })} />
          </label>
          <fieldset className="min-w-0">
            <legend className="font-anton text-xl uppercase">Services to display</legend>
            <p className="mt-1 mb-4 text-black/60">Visitors can see selected names, uptime and incident times. Keep private information out of names and descriptions.</p>
            {!services.data.monitors.length && <a className="underline" href="/dashboard">Add a monitor to publish your page.</a>}
            <div className="grid sm:grid-cols-2 gap-3">
              {services.data.monitors.map(m => (
                <label key={m.id} className="flex items-center gap-3 p-4 border border-black/10 rounded-xl cursor-pointer has-[:checked]:bg-[#ffe17c]/20">
                  <input type="checkbox" className="h-4 w-4 shrink-0 accent-[#171e19]" checked={form.monitorIds.includes(m.id)}
                    onChange={e => edit({ monitorIds: e.target.checked
                      ? [...form.monitorIds, m.id] : form.monitorIds.filter(id => id !== m.id) })} />
                  <span className="break-all font-bold">{m.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-3 pt-5 border-t border-black/10 cursor-pointer">
            <input type="checkbox" className="h-5 w-5 accent-[#171e19]" checked={form.isPublic}
              onChange={e => edit({ isPublic: e.target.checked })} />
            <span><strong>Public page</strong><span className="block text-black/60 text-xs">Anyone with the link can view it. Changes take effect when you save.</span></span>
          </label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {message && <p role="status" className="text-green-700">{message}</p>}
          <div className="flex justify-end gap-3">
            {draft && <Button type="button" variant="ghost" onClick={() => {
              setDraft(null); setError(''); setMessage('');
            }}>Discard</Button>}
            <Button type="submit" isLoading={saving} disabled={!draft}><Save size={16} />
              {form.isPublic ? saved?.isPublic ? 'Save changes' : 'Publish page' : saved?.isPublic ? 'Unpublish page' : 'Save privately'}
            </Button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
