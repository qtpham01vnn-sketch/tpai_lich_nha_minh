'use client';

import React, { useEffect, useState } from 'react';
import { AppShell, type FamilyInfo, type MemberInfo } from '@/components/AppShell';
import { LoginScreen } from '@/components/LoginScreen';
import { TodayScreen } from '@/components/TodayScreen';

export default function HomePage() {
  const [status, setStatus] = useState<'loading' | 'unauth' | 'auth'>('loading');
  const [member, setMember] = useState<MemberInfo | null>(null);
  const [family, setFamily] = useState<FamilyInfo | null>(null);

  async function checkSession() {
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
      // Nếu mất mạng nhưng trước đó đã có cache Hôm nay thì vẫn cho xem offline
      const cached = typeof window !== 'undefined' && localStorage.getItem('lich_nha_hom_nay_cache_v1');
      if (cached) {
        setMember({ id: 'offline', display_name: 'Gia đình', role: 'member', big_text: true });
        setFamily({ id: 'offline', name: 'Lịch nhà mình', ics_token: '', settings: {} });
        setStatus('auth');
      } else {
        setStatus('unauth');
      }
    }
  }

  useEffect(() => {
    checkSession();
  }, []);

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8EC] p-6 text-xl font-semibold text-[#3B2A1A]">
        Đang mở TPAI Lịch nhà mình...
      </main>
    );
  }

  if (status === 'unauth' || !member || !family) {
    return <LoginScreen onLoggedIn={checkSession} />;
  }

  return (
    <AppShell member={member} family={family}>
      <TodayScreen member={member} />
    </AppShell>
  );
}
