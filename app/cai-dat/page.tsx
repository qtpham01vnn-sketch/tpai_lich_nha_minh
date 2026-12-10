'use client';

import { AuthGuard } from '@/components/AuthGuard';
import { FamilySettingsTab } from '@/components/quan-ly/FamilySettingsTab';

export default function CaiDatPage() {
  return (
    <AuthGuard requireAdmin>
      {({ reloadSession }) => (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-[#9B1C1C]">Cài đặt gia đình</h1>
          <FamilySettingsTab reloadSession={reloadSession} />
        </div>
      )}
    </AuthGuard>
  );
}
