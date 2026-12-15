'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Star,
} from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { canChiYear, solarToLunar } from '@/lib/amlich.mjs';
import { evaluateDayForAge } from '@/lib/van-nien.mjs';

function todayIsoLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysIso(iso: string, offset: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

const LEVEL_STYLES: Record<string, { badge: string; box: string }> = {
  great: {
    badge: 'bg-emerald-600 text-white',
    box: 'border-emerald-400/60 bg-emerald-50/80 dark:border-emerald-500/40 dark:bg-emerald-950/30',
  },
  good: {
    badge: 'bg-sky-600 text-white',
    box: 'border-sky-400/60 bg-sky-50/80 dark:border-sky-500/40 dark:bg-sky-950/30',
  },
  neutral: {
    badge: 'bg-amber-600 text-white',
    box: 'border-amber-400/50 bg-amber-50/70 dark:border-amber-500/40 dark:bg-amber-950/20',
  },
  caution: {
    badge: 'bg-orange-600 text-white',
    box: 'border-orange-400/60 bg-orange-50/80 dark:border-orange-500/40 dark:bg-orange-950/30',
  },
  bad: {
    badge: 'bg-red-600 text-white',
    box: 'border-red-400/60 bg-red-50/80 dark:border-red-500/40 dark:bg-red-950/30',
  },
};

function XemNgayInner() {
  const searchParams = useSearchParams();
  const initialDate = searchParams.get('date') || todayIsoLocal();

  const [dateIso, setDateIso] = useState<string>(initialDate);
  const [birthYear, setBirthYear] = useState<number>(1975);
  const [birthInput, setBirthInput] = useState<string>('1975');

  const [y, m, d] = useMemo(() => {
    const parts = dateIso.split('-').map(Number);
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) return parts;
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  }, [dateIso]);

  const validBirthYear = birthYear >= 1900 && birthYear <= 2100 ? birthYear : 1975;

  const result = useMemo(
    () => evaluateDayForAge(d, m, y, validBirthYear),
    [d, m, y, validBirthYear]
  );

  // Tìm các ngày tốt nhất trong tháng đang xem cho tuổi này
  const bestDaysInMonth = useMemo(() => {
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const list: Array<{
      iso: string;
      day: number;
      lunarText: string;
      score: number;
      verdict: string;
      isHoangDao: boolean;
      trucName: string;
      dayCanChi: string;
    }> = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const ev = evaluateDayForAge(day, m, y, validBirthYear);
      const l = solarToLunar(day, m, y);
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      list.push({
        iso,
        day,
        lunarText: `${l.day}/${l.month} ÂL`,
        score: ev.score,
        verdict: ev.verdict,
        isHoangDao: ev.dayInfo.isHoangDao,
        trucName: ev.dayInfo.truc.name,
        dayCanChi: ev.dayInfo.dayCanChi,
      });
    }
    return list
      .filter((x) => x.score >= 7)
      .sort((a, b) => b.score - a.score || (b.isHoangDao ? 1 : 0) - (a.isHoangDao ? 1 : 0))
      .slice(0, 8);
  }, [y, m, validBirthYear]);

  const style = LEVEL_STYLES[result.level] || LEVEL_STYLES.neutral;

  function handleBirthChange(val: string) {
    setBirthInput(val);
    const num = Number(val);
    if (Number.isInteger(num) && num >= 1900 && num <= 2100) {
      setBirthYear(num);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5 dark:border-slate-800 dark:bg-[#131C2E]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#9B1C1C] dark:text-sky-400 flex items-center gap-2">
            <Sparkles className="h-6 w-6" />
            <span>Xem Ngày Tốt Xấu & Hợp Tuổi</span>
          </h1>
          <p className="text-sm text-[#6B5340] dark:text-slate-400 mt-0.5">
            Chọn ngày bất kỳ và năm sinh để xem độ hợp tuổi, Hoàng Đạo, 12 Trực và giờ tốt.
          </p>
        </div>
        <Link
          href="/lich-thang"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-sm font-semibold text-[#3B2A1A] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Về Lịch tháng</span>
        </Link>
      </div>

      {/* Bộ chọn Ngày & Năm sinh */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
          <label className="block text-sm font-bold text-[#6B5340] dark:text-slate-300">
            1. Chọn ngày cần xem (Dương lịch)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateIso}
              onChange={(e) => setDateIso(e.target.value)}
              className="min-h-[46px] flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base font-bold text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => setDateIso(todayIsoLocal())}
              className="min-h-[46px] rounded-2xl bg-[#9B1C1C] px-3.5 text-sm font-bold text-white dark:bg-sky-600"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setDateIso(addDaysIso(todayIsoLocal(), 1))}
              className="min-h-[46px] rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 text-sm font-semibold text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Ngày mai
            </button>
          </div>
          <p className="text-sm font-semibold text-[#9B1C1C] dark:text-amber-300">
            Âm lịch: {result.dayInfo.lunar.day}/{result.dayInfo.lunar.month}/
            {result.dayInfo.lunar.year}
            {result.dayInfo.lunar.leap ? ' (nhuận)' : ''} · Năm {result.dayInfo.yearCanChi}
          </p>
        </div>

        <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
          <label className="block text-sm font-bold text-[#6B5340] dark:text-slate-300">
            2. Nhập năm sinh người xem (Dương lịch)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1920}
              max={2030}
              value={birthInput}
              onChange={(e) => handleBirthChange(e.target.value)}
              placeholder="Ví dụ: 1975"
              className="min-h-[46px] w-36 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-lg font-bold text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="flex flex-wrap gap-1.5">
              {[1960, 1970, 1975, 1980, 1985, 1990].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    setBirthYear(yr);
                    setBirthInput(String(yr));
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold border ${
                    validBirthYear === yr
                      ? 'border-[#9B1C1C] bg-[#9B1C1C] text-white dark:border-sky-500 dark:bg-sky-600'
                      : 'border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {yr} ({canChiYear(yr)})
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm font-semibold text-[#3B2A1A] dark:text-sky-300">
            Tuổi {result.ageCanChi} · Mệnh {result.ageNapAm.name} ({result.ageNapAm.element})
          </p>
        </div>
      </div>

      {/* Kết quả chi tiết */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5 items-start">
        <div className={`rounded-3xl border-2 p-5 space-y-4 ${style.box}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#6B5340] dark:text-slate-400">
                Kết quả đánh giá ngày {String(d).padStart(2, '0')}/{String(m).padStart(2, '0')}/{y}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#3B2A1A] dark:text-white mt-1">
                {result.verdict}
              </h2>
            </div>
            <div className={`rounded-2xl px-4 py-2 text-center ${style.badge}`}>
              <div className="text-2xl font-extrabold leading-none">{result.score}/10</div>
              <div className="text-[11px] font-semibold opacity-90 mt-0.5">Điểm hợp tuổi</div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10">
            {result.reasons.map((r, i) => (
              <div key={i} className="flex items-start gap-2 text-sm sm:text-base text-[#3B2A1A] dark:text-slate-200">
                <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0 text-[#166534] dark:text-emerald-400" />
                <span>{r}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white/80 dark:bg-slate-900/70 p-3.5 space-y-1.5 text-sm">
            <p className="font-semibold text-[#166534] dark:text-emerald-400">
              Việc nên làm: {result.dayInfo.truc.goodFor}
            </p>
            <p className="font-semibold text-[#9B1C1C] dark:text-red-400 flex items-start gap-1.5">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>Nên tránh: {result.dayInfo.truc.avoid}</span>
            </p>
          </div>
        </div>

        {/* Thông tin Vạn Niên & Giờ Hoàng Đạo chi tiết */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
            <h3 className="text-lg font-bold text-[#9B1C1C] dark:text-sky-400 flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <span>Thông tin Lịch Vạn Niên</span>
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B5340] dark:text-slate-400">Can Chi ngày</span>
                <span className="font-bold">{result.dayInfo.dayCanChi}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5340] dark:text-slate-400">Can Chi tháng</span>
                <span className="font-bold">{result.dayInfo.monthCanChi}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5340] dark:text-slate-400">Tiết khí</span>
                <span className="font-bold">{result.dayInfo.tietKhi}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5340] dark:text-slate-400">Mệnh ngày</span>
                <span className="font-bold">
                  {result.dayInfo.napAm.name} ({result.dayInfo.napAm.element})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5340] dark:text-slate-400">Trạng thái</span>
                <span
                  className={`font-bold ${
                    result.dayInfo.isHoangDao
                      ? 'text-[#166534] dark:text-emerald-400'
                      : 'text-[#DC2626] dark:text-red-400'
                  }`}
                >
                  {result.dayInfo.hoangDaoLabel} · Trực {result.dayInfo.truc.name}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E6D5BE]/70 dark:border-slate-800">
              <h4 className="text-sm font-bold text-[#3B2A1A] dark:text-slate-200 flex items-center gap-1.5 mb-2">
                <Clock className="h-4 w-4 text-[#9B1C1C] dark:text-sky-400" />
                <span>6 Giờ Hoàng Đạo trong ngày</span>
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {result.dayInfo.hoangDaoHoursFull.map((h: { chi: string; time: string }) => (
                  <div
                    key={h.chi}
                    className="rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-1.5 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-800/80"
                  >
                    <span className="font-bold text-[#9B1C1C] dark:text-sky-300">Giờ {h.chi}</span>
                    <span className="block text-[11px] text-[#6B5340] dark:text-slate-400">
                      {h.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gợi ý những ngày tốt nhất trong tháng cho tuổi đã chọn */}
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
        <h3 className="text-lg font-bold text-[#9B1C1C] dark:text-sky-400 flex items-center gap-2">
          <Star className="h-5 w-5" />
          <span>
            Ngày tốt hợp tuổi {result.ageCanChi} trong tháng {m}/{y}
          </span>
        </h3>
        {bestDaysInMonth.length === 0 ? (
          <p className="text-sm text-[#6B5340] dark:text-slate-400">
            Tháng này ít ngày đạt mức 7 điểm trở lên, Thầy có thể chọn ngày 6 điểm và dùng Giờ Hoàng Đạo.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {bestDaysInMonth.map((item) => (
              <button
                key={item.iso}
                type="button"
                onClick={() => setDateIso(item.iso)}
                className={`rounded-2xl border p-3 text-left transition ${
                  item.iso === dateIso
                    ? 'border-2 border-[#9B1C1C] bg-[#F7ECDA] dark:border-sky-400 dark:bg-sky-950/50'
                    : 'border-[#E6D5BE] bg-[#FFF8EC]/70 hover:bg-[#F7ECDA] dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-extrabold text-[#3B2A1A] dark:text-white">
                    {String(item.day).padStart(2, '0')}/{String(m).padStart(2, '0')}
                  </span>
                  <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {item.score}/10
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#9B1C1C] dark:text-amber-300 mt-0.5">
                  {item.lunarText} · {item.dayCanChi}
                </p>
                <p className="text-[11px] text-[#6B5340] dark:text-slate-400 mt-0.5">
                  {item.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo'} · Trực {item.trucName}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function XemNgayPage() {
  return (
    <AuthGuard>
      {() => (
        <Suspense fallback={<div className="p-6 text-center">Đang tải...</div>}>
          <XemNgayInner />
        </Suspense>
      )}
    </AuthGuard>
  );
}
