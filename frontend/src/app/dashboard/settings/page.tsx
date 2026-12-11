'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { User as UserIcon, Save, Lock } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

type Feedback = { saving?: boolean; success?: string; error?: string };

function FormMessage({ error, success }: Feedback) {
  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;
  if (success) return <p role="status" className="text-sm text-green-700">{success}</p>;
  return null;
}

export default function SettingsPage() {
  const { data: userData } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => api.getMe(),
    retry: false,
  });

  const user = userData?.user;

  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const [profile, setProfile] = useState<Feedback>({});
  const [password, setPassword] = useState<Feedback>({});
  if (!user) return null;

  const name = draft ?? user.name;
  const demo = user.email === 'demo@pulsewatch.dev';

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setProfile({ error: 'Enter at least two characters.' });
      return;
    }
    setProfile({ saving: true });
    try {
      const updated = await api.updateProfile(name.trim());
      await queryClient.cancelQueries({ queryKey: ['currentUser'] });
      queryClient.setQueryData(['currentUser'], updated);
      setDraft(null);
      setProfile({ success: 'Profile saved.' });
    } catch (err) {
      setProfile({ error: err instanceof Error ? err.message : 'Could not save profile.' });
    }
  }

  async function handlePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    const current = String(values.get('currentPassword'));
    const next = String(values.get('newPassword'));
    if (next !== values.get('confirmPassword')) {
      setPassword({ error: 'New passwords do not match.' });
      return;
    }
    if (new TextEncoder().encode(next).length > 72) {
      setPassword({ error: 'New password must be at most 72 bytes.' });
      return;
    }
    setPassword({ saving: true });
    try {
      const result = await api.changePassword(current, next);
      form.reset();
      setPassword({ success: result.message });
    } catch (err) {
      setPassword({ error: err instanceof Error ? err.message : 'Could not change password.' });
    }
  }

  return (
    <div className="space-y-10 max-w-4xl">
      {/* Header */}
      <div className="pb-6 border-b border-[#171e19]/10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f8f9fa] border border-[#171e19]/10 font-anton text-xs uppercase text-[#171e19] mb-2">
          <span className="h-2 w-2 rounded-full bg-[#ffe17c]" />
          PROFILE &amp; SECURITY
        </div>
        <h1 className="font-anton text-4xl sm:text-5xl uppercase tracking-normal text-[#171e19]">
          ACCOUNT SETTINGS
        </h1>
        <p className="font-satoshi text-sm text-[#171e19]/60 mt-1">
          Update your display name and password.
        </p>
      </div>

      {demo && (
        <p className="rounded-xl bg-[#ffe17c]/30 p-4 text-sm" role="status">
          Settings are read-only for the shared demo account.
        </p>
      )}

      {/* Section 1: Profile Info */}
      <section className="rounded-2xl border border-[#171e19]/10 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#171e19]/5">
          <div className="h-10 w-10 rounded-xl bg-[#171e19] text-[#ffe17c] flex items-center justify-center font-anton text-base">
            <UserIcon className="h-5 w-5 text-[#ffe17c]" />
          </div>
          <div>
            <h2 className="font-anton text-xl uppercase text-[#171e19]">Profile Details</h2>
            <p className="font-satoshi text-xs text-[#171e19]/50">Your identity within the incident console.</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="displayName" className="block font-satoshi text-xs font-bold uppercase tracking-wider text-[#171e19]/70 mb-2">
                Operator Display Name
              </label>
              <div className="relative">
                <input
                  id="displayName" autoComplete="name" required maxLength={50} disabled={demo || profile.saving}
                  type="text"
                  value={name}
                  onChange={(e) => { setDraft(e.target.value); setProfile({}); }}
                  className="w-full rounded-xl border border-[#171e19]/15 bg-white px-4 py-3 text-sm font-satoshi text-[#171e19] focus:outline-none focus:border-[#171e19]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block font-satoshi text-xs font-bold uppercase tracking-wider text-[#171e19]/70 mb-2">
                Sign-in Email (Read Only)
              </label>
              <div className="relative">
                <input
                  id="email" type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-[#171e19]/10 bg-[#f8f9fa] px-4 py-3 text-sm font-satoshi text-[#171e19]/50 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          <FormMessage {...profile} />
          <div className="pt-2 flex justify-end">
            <Button type="submit" isLoading={profile.saving} disabled={demo || name.trim() === user.name} variant="primary" size="md" className="gap-2">
              <Save className="h-4 w-4" />
              SAVE PROFILE
            </Button>
          </div>
        </form>
      </section>

      {/* Section 2: Password / Security */}
      <section className="rounded-2xl border border-[#171e19]/10 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#171e19]/5">
          <div className="h-10 w-10 rounded-xl bg-[#171e19] text-[#ffe17c] flex items-center justify-center font-anton text-base">
            <Lock className="h-5 w-5 text-[#ffe17c]" />
          </div>
          <div>
            <h2 className="font-anton text-xl uppercase text-[#171e19]">Security &amp; Password</h2>
            <p className="font-satoshi text-xs text-[#171e19]/50">Keep your account guarded with a strong password.</p>
          </div>
        </div>

        <form onSubmit={handlePassword} onChange={() => setPassword({})} className="space-y-4">
          <div>
            <label htmlFor="currentPassword" className="block font-satoshi text-xs font-bold uppercase tracking-wider text-[#171e19]/70 mb-2">
              Current Password
            </label>
            <input
              type="password"
              placeholder="••••••••••••"
              id="currentPassword" name="currentPassword" autoComplete="current-password"
              required disabled={demo || password.saving}
              className="w-full rounded-xl border border-[#171e19]/15 bg-white px-4 py-3 text-sm font-satoshi text-[#171e19] focus:outline-none focus:border-[#171e19]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="newPassword" className="block font-satoshi text-xs font-bold uppercase tracking-wider text-[#171e19]/70 mb-2">
                New Password
              </label>
              <input
                type="password"
                placeholder="At least 8 characters"
                id="newPassword" name="newPassword" autoComplete="new-password"
                required minLength={8} disabled={demo || password.saving}
                className="w-full rounded-xl border border-[#171e19]/15 bg-white px-4 py-3 text-sm font-satoshi text-[#171e19] focus:outline-none focus:border-[#171e19]"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block font-satoshi text-xs font-bold uppercase tracking-wider text-[#171e19]/70 mb-2">
                Confirm New Password
              </label>
              <input
                type="password"
                placeholder="Repeat new password"
                id="confirmPassword" name="confirmPassword" autoComplete="new-password"
                required minLength={8} disabled={demo || password.saving}
                className="w-full rounded-xl border border-[#171e19]/15 bg-white px-4 py-3 text-sm font-satoshi text-[#171e19] focus:outline-none focus:border-[#171e19]"
              />
            </div>
          </div>

          <FormMessage {...password} />
          <div className="pt-2 flex justify-end">
            <Button type="submit" disabled={demo} isLoading={password.saving} variant="secondary" size="md">
              UPDATE PASSWORD
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
