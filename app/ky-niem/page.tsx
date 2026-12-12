'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthGuard } from '@/components/AuthGuard';
import { MemoryAlbumSection } from '@/components/MemoryAlbumSection';

function KyNiemInner({
  memberId,
  isAdmin,
}: {
  memberId: string;
  isAdmin: boolean;
}) {
  const sp = useSearchParams();
  const ngay = sp.get('ngay') || undefined;
  const ten = sp.get('ten') || undefined;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h1 className="text-2xl font-extrabold text-[#3B2A1A]">Kho Ảnh kỷ niệm & Ghép Video</h1>
        <p className="mt-1 text-base text-[#6B5340]">
          Chọn ngày, ghi chú ngắn và tải ảnh lên để lưu giữ kỷ niệm gia đình. Sang năm đúng ngày đó app sẽ tự nhắc lại, và cả nhà có thể ghép thành video có nhạc bất cứ lúc nào.
        </p>
      </div>

      <MemoryAlbumSection
        title="Album ảnh gia đình"
        allowDateEdit
        takenOn={ngay}
        defaultCaption={ten || 'Kỷ niệm Nhà mình'}
        currentMemberId={memberId}
        isAdmin={isAdmin}
      />
    </div>
  );
}

export default function KyNiemPage() {
  return (
    <AuthGuard>
      {({ member }) => (
        <Suspense fallback={<div className="p-6 text-center text-xl">Đang mở kho ảnh...</div>}>
          <KyNiemInner memberId={member.id} isAdmin={member.role === 'admin'} />
        </Suspense>
      )}
    </AuthGuard>
  );
}
