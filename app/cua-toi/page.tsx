'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CalendarHeart, Users, StickyNote, Mail, Settings, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { AuthGuard } from '@/components/AuthGuard';
import { MyEventsTab } from '@/components/cua-toi/MyEventsTab';
import { MyContactsTab } from '@/components/cua-toi/MyContactsTab';
import { MyNotesTab } from '@/components/cua-toi/MyNotesTab';
import { MyLettersTab } from '@/components/cua-toi/MyLettersTab';
import { MySettingsTab } from '@/components/cua-toi/MySettingsTab';

type TabKey = 'ngay-rieng' | 'nguoi-quen' | 'ghi-chu' | 'thu-tay' | 'cai-dat';

const TABS: Array<{ key: TabKey; label: string; icon: any }> = [
  { key: 'ngay-rieng', label: 'Ngày riêng', icon: CalendarHeart },
  { key: 'nguoi-quen', label: 'Người quen', icon: Users },
  { key: 'ghi-chu', label: 'Ghi chú', icon: StickyNote },
  { key: 'thu-tay', label: 'Thư tay', icon: Mail },
  { key: 'cai-dat', label: 'Cài đặt của tôi', icon: Settings },
];

function CuaToiInner({
  member,
  reloadSession,
}: {
  member: any;
  reloadSession: () => void;
}) {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'ngay-rieng';
  const [tab, setTab] = useState<TabKey>(
    TABS.some((t) => t.key === initialTab) ? initialTab : 'ngay-rieng'
  );

  useEffect(() => {
    const q = searchParams.get('tab') as TabKey | null;
    if (q && TABS.some((t) => t.key === q)) {
      setTab(q);
    }
  }, [searchParams]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#9B1C1C]">Không gian riêng của {member.display_name}</h1>
        <p className="text-base text-[#6B5340]">
          Mọi mục riêng ở đây chỉ mình bạn thấy.
        </p>
      </div>

      {/* 5 thẻ chọn nhanh */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`touch-btn inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-base font-semibold transition ${
                active
                  ? 'border-[#9B1C1C] bg-[#9B1C1C] text-[#FFF8EC]'
                  : 'border-[#E6D5BE] bg-[#FFFDF8] text-[#3B2A1A] hover:bg-[#F7ECDA]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'ngay-rieng' && <MyEventsTab />}
      {tab === 'nguoi-quen' && <MyContactsTab />}
      {tab === 'ghi-chu' && <MyNotesTab memberId={member.id} isBig={member.big_text} />}
      {tab === 'thu-tay' && <MyLettersTab />}
      {tab === 'cai-dat' && <MySettingsTab member={member} reloadSession={reloadSession} />}

      <div className="pt-2">
        <Link
          href="/huong-dan"
          className="touch-btn flex items-center justify-between rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-3 text-lg font-semibold text-[#9B1C1C] hover:bg-[#F7ECDA]"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            <span>Hướng dẫn sử dụng</span>
          </span>
          <span className="text-base underline">Mở đọc</span>
        </Link>
      </div>
    </div>
  );
}

export default function CuaToiPage() {
  return (
    <AuthGuard>
      {({ member, reloadSession }) => (
        <Suspense fallback={<div className="p-6 text-center text-xl">Đang tải...</div>}>
          <CuaToiInner member={member} reloadSession={reloadSession} />
        </Suspense>
      )}
    </AuthGuard>
  );
}
