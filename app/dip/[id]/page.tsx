'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Utensils,
  CheckCircle2,
  Circle,
  Plus,
  CheckCheck,
  RotateCcw,
} from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';

interface OccDetail {
  id: string;
  solar_date: string;
  lunar_label: string;
  status: string;
  kind: string;
  title: string;
  location: string | null;
  person_name: string | null;
  burial_place: string | null;
  favorite_dishes: string | null;
  days_left: number;
}

interface ChecklistItem {
  id: string;
  text: string;
  note: string | null;
  done: boolean;
  done_by_name: string | null;
}

function DipDetailInner({ isBig }: { isBig: boolean }) {
  const params = useParams<{ id: string }>();
  const [occ, setOcc] = useState<OccDetail | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [newTask, setNewTask] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await fetch(`/api/occurrences/${params.id}`, { cache: 'no-store' });
    if (!res.ok) {
      setError('Không tìm thấy dịp này.');
      return;
    }
    const data = await res.json();
    setOcc(data.occurrence);
    setItems(data.checklist);
  }

  useEffect(() => {
    if (params.id) load();
  }, [params.id]);

  async function toggleItem(item: ChecklistItem) {
    const nextDone = !item.done;
    const updated = items
      .map((i) => (i.id === item.id ? { ...i, done: nextDone } : i))
      .sort((a, b) => Number(a.done) - Number(b.done));
    setItems(updated);

    await fetch(`/api/checklist/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: nextDone }),
    });
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;
    const res = await fetch(`/api/occurrences/${params.id}/checklist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newTask.trim() }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setItems([...items, data.item]);
      setNewTask('');
    }
  }

  async function toggleOccStatus() {
    if (!occ) return;
    const nextStatus = occ.status === 'xong' ? 'sap_toi' : 'xong';
    setOcc({ ...occ, status: nextStatus });
    await fetch(`/api/occurrences/${occ.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-[#9B1C1C] bg-[#FEE2E2] p-6 text-xl text-[#9B1C1C]">
        {error}
      </div>
    );
  }

  if (!occ) {
    return <div className="p-6 text-center text-xl">Đang mở thẻ dịp...</div>;
  }

  const daysText =
    occ.days_left === 0
      ? 'Hôm nay'
      : occ.days_left === 1
        ? 'Ngày mai'
        : occ.days_left > 1
          ? `Còn ${occ.days_left} ngày`
          : `Đã qua ${Math.abs(occ.days_left)} ngày`;

  return (
    <div className="space-y-5">
      <Link
        href="/"
        className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-2 text-lg font-semibold text-[#3B2A1A]"
      >
        <ArrowLeft className="h-5 w-5" />
        <span>Quay lại Hôm nay</span>
      </Link>

      <section className="rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm">
        <span className="inline-block rounded-full bg-[#9B1C1C] px-3 py-1 text-base font-bold text-[#FFF8EC]">
          {daysText}
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-[#3B2A1A]">{occ.title}</h1>
        <p className="mt-1 text-xl font-semibold text-[#9B1C1C]">
          {occ.solar_date.split('-').reverse().join('/')} · {occ.lunar_label}
        </p>

        <div className="mt-4 space-y-2 border-t border-[#E6D5BE] pt-3 text-lg">
          {(occ.location || occ.burial_place) && (
            <p className="flex items-start gap-2">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#C2410C]" />
              <span>
                <strong>Nơi làm / An táng:</strong> {occ.location || occ.burial_place}
              </span>
            </p>
          )}
          {occ.favorite_dishes && (
            <p className="flex items-start gap-2">
              <Utensils className="mt-1 h-5 w-5 shrink-0 text-[#A16207]" />
              <span>
                <strong>Món người mất thích:</strong> {occ.favorite_dishes}
              </span>
            </p>
          )}
        </div>

        {(() => {
          const isRitual = ['gio', 'moc_tang', 'cung_thang', 'le'].includes(occ.kind);
          return (
            <button
              type="button"
              onClick={toggleOccStatus}
              className={`touch-btn mt-5 w-full min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xl font-bold transition ${
                occ.status === 'xong'
                  ? 'border-2 border-[#166534] bg-[#DCFCE7] text-[#166534]'
                  : 'bg-[#166534] text-[#FFF8EC] hover:bg-[#14532D]'
              }`}
            >
              {occ.status === 'xong' ? (
                <>
                  <RotateCcw className="h-6 w-6" />
                  <span>{isRitual ? 'Đã cúng xong (bấm để mở lại)' : 'Đã xong (bấm để mở lại)'}</span>
                </>
              ) : (
                <>
                  <CheckCheck className="h-6 w-6" />
                  <span>{isRitual ? 'Đánh dấu đã cúng xong' : 'Đánh dấu đã xong'}</span>
                </>
              )}
            </button>
          );
        })()}
      </section>

      <section className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm">
        <h2 className="text-2xl font-bold text-[#3B2A1A] mb-3">Danh sách việc cần chuẩn bị</h2>

        <form onSubmit={addItem} className="mb-4 flex gap-2 min-w-0">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Thêm việc mới..."
            aria-label="Thêm việc mới"
            className="min-h-[50px] min-w-0 flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-lg focus:border-[#9B1C1C] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newTask.trim()}
            className="touch-btn shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-[#9B1C1C] px-4 py-2 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
          >
            <Plus className="h-5 w-5" />
            <span>Thêm</span>
          </button>
        </form>

        {items.length === 0 ? (
          <p className="text-lg text-[#6B5340]">Chưa có việc nào trong danh sách.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item)}
                className={`touch-btn w-full min-h-[56px] flex items-start gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-3 text-left transition ${
                  item.done ? 'opacity-65' : 'hover:bg-[#F7ECDA]'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} mt-0.5 shrink-0 text-[#166534]`} />
                ) : (
                  <Circle className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} mt-0.5 shrink-0 text-[#9B1C1C]`} />
                )}
                <div>
                  <p className={`text-xl font-medium ${item.done ? 'line-through text-[#6B5340]' : 'text-[#3B2A1A]'}`}>
                    {item.text}
                  </p>
                  {item.note && <p className="text-base text-[#6B5340]">Ghi chú: {item.note}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function DipDetailPage() {
  return <AuthGuard>{({ member }) => <DipDetailInner isBig={member.big_text} />}</AuthGuard>;
}
