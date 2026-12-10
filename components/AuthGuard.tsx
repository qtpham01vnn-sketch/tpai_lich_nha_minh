'use client';

import React, { useEffect, useState } from 'react';
import { AppShell, type FamilyInfo, type MemberInfo } from './AppShell';
import { LoginScreen } from './LoginScreen';

export function AuthGuard({
  requireAdmin = false,
  children,
}: {
  requireAdmin?: boolean;
  children: (ctx: { member: MemberInfo; family: FamilyInfo; reloadSession: () => void }) => React.ReactNode;
}) {
  const [status, setStatus] = useState<'loading' | 'unauth' | 'auth'>('loading');
  const [member, setMember] = useState<MemberInfo | null>(null);
  const [family, setFamily] = useState<FamilyInfo | null>(null);

  async function load() {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setStatus('unauth');
        return;
      }
      const data = await res.json();
      setMember(data.member);
      setFamily(data.family);
      setStatus('auth');
    } catch {
      setStatus('unauth');
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8EC] p-6 text-xl font-semibold">
        Đang tải...
      </main>
    );
  }

  if (status === 'unauth' || !member || !family) {
    return <LoginScreen onLoggedIn={load} />;
  }

  if (requireAdmin && member.role !== 'admin') {
    return (
      <AppShell member={member} family={family}>
        <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-6 text-center text-xl">
          Mục này dành cho người quản trị gia đình.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell member={member} family={family}>
      {children({ member, family, reloadSession: load })}
    </AppShell>
  );
}
