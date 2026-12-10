'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';

interface DayCell {
  day: number;
  iso: string;
  weekday: number;
  lunar_day: number;
  lunar_month: number;
  lunar_leap: boolean;
  lunar_short: string;
  occurrences: Array<{
    id: string;
    title: string;
    kind: string;
    color: string;
    lunar_label: string;
    is_tien_thuong: boolean;
    visibility?: 'rieng' | 'ca_nha';
    owner_member_id?: string | null;
  }>;
}

function LichThangInner() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [days, setDays] = useState<DayCell[]>([]);
  const [selected, setSelected] = useState<DayCell | null>(null);
  const [memberId, setMemberId] = useState<string>('');
  const [memberColor, setMemberColor] = useState<string>('#BE185D');

  useEffect(() => {
    fetch(`/api/lich-thang?year=${year}&month=${month}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setDays(d.days || []);
        if (d.member_id) setMemberId(d.member_id);
        if (d.member_color) setMemberColor(d.member_color);
        const todayIso = now.toISOString().slice(0, 10);
        const match = (d.days || []).find((x: DayCell) => x.iso === todayIso);
        setSelected(match || d.days?.[0] || null);
      });
  }, [year, month]);

  function prevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  // Canh thứ 2 đầu tuần: weekday 1 -> offset 0, ..., 0 (CN) -> offset 6
  const firstWeekday = days[0]?.weekday ?? 1;
  const leadingBlanks = firstWeekday === 0 ? 6 : firstWeekday - 1;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-3 sm:p-4">
        <button
          type="button"
          onClick={prevMonth}
          className="touch-btn shrink-0 inline-flex items-center gap-1 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base sm:text-lg font-semibold"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Trước</span>
        </button>
        <h1 className="text-xl sm:text-2xl font-bold text-center text-[#9B1C1C]">
          Tháng {month}/{year}
        </h1>
        <button
          type="button"
          onClick={nextMonth}
          className="touch-btn shrink-0 inline-flex items-center gap-1 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base sm:text-lg font-semibold"
        >
          <span>Sau</span>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-2 sm:p-4">
        <div className="grid grid-cols-7 gap-1 text-center text-sm font-bold text-[#6B5340] pb-2">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} className="min-h-[58px]" />
          ))}

          {days.map((d) => {
            const isSelected = selected?.iso === d.iso;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelected(d)}
                className={`min-h-[58px] sm:min-h-[68px] min-w-0 flex flex-col items-center justify-between rounded-xl sm:rounded-2xl border p-1 transition ${
                  isSelected
                    ? 'border-2 border-[#9B1C1C] bg-[#F7ECDA]'
                    : 'border-[#E6D5BE] bg-[#FFF8EC]/60 hover:bg-[#F7ECDA]/60'
                }`}
              >
                <span className="text-base sm:text-lg font-bold text-[#3B2A1A]">{d.day}</span>
                <span
                  className={`text-[11px] sm:text-xs font-medium leading-tight ${
                    d.lunar_day === 1 || d.lunar_day === 15 ? 'text-[#9B1C1C] font-bold' : 'text-[#6B5340]'
                  }`}
                >
                  {d.lunar_short}
                </span>
                <div className="flex flex-wrap justify-center gap-1 min-h-[8px]">
                  {d.occurrences.slice(0, 3).map((occ) => {
                    const dotColor =
                      occ.visibility === 'rieng' && occ.owner_member_id === memberId
                        ? memberColor
                        : occ.color || '#9B1C1C';
                    return (
                      <span
                        key={occ.id}
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E6D5BE] pt-2.5 text-xs sm:text-sm text-[#6B5340]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: memberColor }} />
            <span>Ngày riêng của tôi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#9B1C1C]" />
            <span>Ngày giỗ</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C2410C]" />
            <span>Sinh nhật</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#A16207]" />
            <span>Cúng / Lễ</span>
          </span>
        </div>
      </div>

      {selected && (
        <section className="rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-5">
          <h2 className="text-xl font-bold text-[#3B2A1A]">
            Ngày {selected.day}/{month}/{year} (Âm: {selected.lunar_day}/{selected.lunar_month}
            {selected.lunar_leap ? ' nhuận' : ''})
          </h2>

          {selected.occurrences.length === 0 ? (
            <p className="mt-2 text-lg text-[#6B5340]">Ngày này không có sự kiện nào.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {selected.occurrences.map((occ) => (
                <Link
                  key={occ.id}
                  href={`/dip/${occ.id}`}
                  className="block rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-4 hover:bg-[#F7ECDA]"
                >
                  <p className="text-xl font-bold text-[#9B1C1C]">{occ.title}</p>
                  <p className="text-base text-[#6B5340]">{occ.lunar_label}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function LichThangPage() {
  return <AuthGuard>{() => <LichThangInner />}</AuthGuard>;
}
