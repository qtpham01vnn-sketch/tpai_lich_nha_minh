'use client';

import { AuthGuard } from '@/components/AuthGuard';
import { MyContactsTab } from '@/components/cua-toi/MyContactsTab';

export default function NguoiQuenPage() {
  return (
    <AuthGuard>
      {() => (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-[#9B1C1C]">Bạn bè, người quen</h1>
          <MyContactsTab />
        </div>
      )}
    </AuthGuard>
  );
}
