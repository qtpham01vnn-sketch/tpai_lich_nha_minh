'use client';

import { LogOut } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { MyNotesTab } from '@/components/cua-toi/MyNotesTab';

export default function GhiChuPage() {
  return (
    <AuthGuard>
      {({ member }) => (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-[#9B1C1C]">Ghi chú việc vặt</h1>
          <MyNotesTab memberId={member.id} isBig={member.big_text} />
          <div className="pt-4 flex justify-center">
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.href = '/';
              }}
              className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-5 py-2.5 text-lg font-semibold text-[#9B1C1C]"
            >
              <LogOut className="h-5 w-5" />
              <span>Đổi người dùng</span>
            </button>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
