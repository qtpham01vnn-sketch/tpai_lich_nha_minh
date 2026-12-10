'use client';

import { AuthGuard } from '@/components/AuthGuard';
import { MyLettersTab } from '@/components/cua-toi/MyLettersTab';

export default function ThuTayPage() {
  return (
    <AuthGuard>
      {() => (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-[#9B1C1C]">Thư tay gia đình</h1>
          <MyLettersTab />
        </div>
      )}
    </AuthGuard>
  );
}
