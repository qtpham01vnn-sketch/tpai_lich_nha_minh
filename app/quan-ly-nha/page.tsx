'use client';

import React, { useState } from 'react';
import { CalendarDays, Settings } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { FamilyEventsTab } from '@/components/quan-ly/FamilyEventsTab';
import { FamilySettingsTab } from '@/components/quan-ly/FamilySettingsTab';

export default function QuanLyNhaPage() {
  const [tab, setTab] = useState<'su-kien' | 'cai-dat'>('su-kien');

  return (
    <AuthGuard requireAdmin>
      {({ reloadSession }) => (
        <div className="space-y-5">
          <h1 className="text-2xl font-bold text-[#9B1C1C]">Quản lý nhà</h1>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('su-kien')}
              className={`touch-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-lg font-semibold ${
                tab === 'su-kien'
                  ? 'border-[#9B1C1C] bg-[#9B1C1C] text-[#FFF8EC]'
                  : 'border-[#E6D5BE] bg-[#FFFDF8] text-[#3B2A1A]'
              }`}
            >
              <CalendarDays className="h-5 w-5" />
              <span>Sự kiện chung</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('cai-dat')}
              className={`touch-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-lg font-semibold ${
                tab === 'cai-dat'
                  ? 'border-[#9B1C1C] bg-[#9B1C1C] text-[#FFF8EC]'
                  : 'border-[#E6D5BE] bg-[#FFFDF8] text-[#3B2A1A]'
              }`}
            >
              <Settings className="h-5 w-5" />
              <span>Cài đặt gia đình</span>
            </button>
          </div>

          {tab === 'su-kien' ? (
            <FamilyEventsTab />
          ) : (
            <FamilySettingsTab reloadSession={reloadSession} />
          )}
        </div>
      )}
    </AuthGuard>
  );
}
