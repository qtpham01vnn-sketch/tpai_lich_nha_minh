'use client';

import { AuthGuard } from '@/components/AuthGuard';
import { FamilyEventsTab } from '@/components/quan-ly/FamilyEventsTab';

export default function SuKienPage() {
  return (
    <AuthGuard requireAdmin>
      {() => (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-[#9B1C1C]">Sự kiện chung</h1>
          <FamilyEventsTab />
        </div>
      )}
    </AuthGuard>
  );
}
