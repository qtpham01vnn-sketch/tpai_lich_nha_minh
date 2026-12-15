'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MinusCircle,
  XCircle,
  ArrowLeft,
  Star,
  Compass,
  Users,
  ArrowRightLeft,
} from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { canChiYear, lunarToSolar, solarToLunar } from '@/lib/amlich.mjs';
import { evaluateDayForAge, PURPOSES } from '@/lib/van-nien.mjs';

interface FamilyMemberOption {
  id: string;
  display_name: string;
  birth_year: number | null;
}

const STORAGE_MEMBER_YEARS_KEY = 'tpai_member_birth_years_v1';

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
  const [purposeId, setPurposeId] = useState<string>('chung');

  const [members, setMembers] = useState<FamilyMemberOption[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [savedYears, setSavedYears] = useState<Record<string, number>>({});

  // Đổi ngày Âm -> Dương
  const nowLunar = useMemo(() => {
    const d = new Date();
    return solarToLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
  }, []);
  const [lunarDayInput, setLunarDayInput] = useState<number>(nowLunar.day);
  const [lunarMonthInput, setLunarMonthInput] = useState<number>(nowLunar.month);
  const [lunarYearInput, setLunarYearInput] = useState<number>(nowLunar.year);
  const [lunarLeapInput, setLunarLeapInput] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MEMBER_YEARS_KEY);
      if (raw) setSavedYears(JSON.parse(raw));
    } catch {}

    fetch('/api/xem-ngay/members', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.members) setMembers(d.members);
      })
      .catch(() => {});
  }, []);

  const [y, m, d] = useMemo(() => {
    const parts = dateIso.split('-').map(Number);
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) return parts;
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  }, [dateIso]);

  const validBirthYear = birthYear >= 1900 && birthYear <= 2100 ? birthYear : 1975;

  const result = useMemo(
    () => evaluateDayForAge(d, m, y, validBirthYear, purposeId),
    [d, m, y, validBirthYear, purposeId]
  );

  const convertedSolar = useMemo(() => {
    if (
      lunarDayInput < 1 ||
      lunarDayInput > 30 ||
      lunarMonthInput < 1 ||
      lunarMonthInput > 12 ||
      lunarYearInput < 1900 ||
      lunarYearInput > 2100
    ) {
      return null;
    }
    return lunarToSolar(lunarDayInput, lunarMonthInput, lunarYearInput, lunarLeapInput);
  }, [lunarDayInput, lunarMonthInput, lunarYearInput, lunarLeapInput]);

  // Tìm các ngày tốt nhất trong tháng đang xem cho tuổi và mục đích đã chọn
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
      const ev = evaluateDayForAge(day, m, y, validBirthYear, purposeId);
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
  }, [y, m, validBirthYear, purposeId]);

  const style = LEVEL_STYLES[result.level] || LEVEL_STYLES.neutral;

  function handleBirthChange(val: string) {
    setBirthInput(val);
    const num = Number(val);
    if (Number.isInteger(num) && num >= 1900 && num <= 2100) {
      setBirthYear(num);
      if (selectedMemberId) {
        const next = { ...savedYears, [selectedMemberId]: num };
        setSavedYears(next);
        try {
          localStorage.setItem(STORAGE_MEMBER_YEARS_KEY, JSON.stringify(next));
        } catch {}
      }
    }
  }

  function selectFamilyMember(mem: FamilyMemberOption) {
    setSelectedMemberId(mem.id);
    const yr = savedYears[mem.id] || mem.birth_year;
    if (yr) {
      setBirthYear(yr);
      setBirthInput(String(yr));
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
            Chọn ngày, chọn tuổi và việc dự định để xem độ hợp, Hoàng Đạo, 12 Trực, giờ và hướng tốt.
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

      {/* Bộ chọn Ngày, Năm sinh & Mục đích việc */}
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

          <div className="pt-2 border-t border-[#E6D5BE]/70 dark:border-slate-800 space-y-2">
            <span className="block text-xs font-bold text-[#6B5340] dark:text-slate-400">
              Việc dự định làm:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PURPOSES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPurposeId(p.id)}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition ${
                    purposeId === p.id
                      ? 'border-[#9B1C1C] bg-[#9B1C1C] text-white dark:border-sky-500 dark:bg-sky-600'
                      : 'border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
          <label className="block text-sm font-bold text-[#6B5340] dark:text-slate-300">
            2. Chọn người nhà hoặc nhập năm sinh
          </label>

          {members.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5340] dark:text-slate-400 mr-1">
                <Users className="h-3.5 w-3.5" /> Nhà mình:
              </span>
              {members.map((mem) => {
                const knownYear = savedYears[mem.id] || mem.birth_year;
                const active = selectedMemberId === mem.id;
                return (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => selectFamilyMember(mem)}
                    className={`rounded-xl px-2.5 py-1 text-xs font-bold border transition ${
                      active
                        ? 'border-[#9B1C1C] bg-[#9B1C1C] text-white dark:border-sky-500 dark:bg-sky-600'
                        : 'border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {mem.display_name}
                    {knownYear ? ` (${knownYear})` : ''}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={1920}
              max={2030}
              value={birthInput}
              onChange={(e) => handleBirthChange(e.target.value)}
              placeholder="Ví dụ: 1975"
              className="min-h-[46px] w-32 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-lg font-bold text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="flex flex-wrap gap-1.5">
              {[1960, 1970, 1975, 1980, 1985, 1990].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    setSelectedMemberId('');
                    setBirthYear(yr);
                    setBirthInput(String(yr));
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold border ${
                    validBirthYear === yr && !selectedMemberId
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
          {selectedMemberId && (
            <p className="text-xs text-[#6B5340] dark:text-slate-400">
              Gõ năm sinh để tự động lưu cho thành viên đang chọn trên máy này.
            </p>
          )}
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
            {result.reasons.map((r: { text: string; tone: string }, i: number) => (
              <div key={i} className="flex items-start gap-2 text-sm sm:text-base">
                {r.tone === 'good' ? (
                  <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0 text-[#166534] dark:text-emerald-400" />
                ) : r.tone === 'bad' ? (
                  <XCircle className="h-5 w-5 mt-0.5 shrink-0 text-[#DC2626] dark:text-red-400" />
                ) : (
                  <MinusCircle className="h-5 w-5 mt-0.5 shrink-0 text-[#A16207] dark:text-amber-400" />
                )}
                <span
                  className={
                    r.tone === 'bad'
                      ? 'font-medium text-[#9B1C1C] dark:text-red-300'
                      : 'text-[#3B2A1A] dark:text-slate-200'
                  }
                >
                  {r.text}
                </span>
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

        {/* Thông tin Vạn Niên, Hướng xuất hành & Giờ Hoàng Đạo */}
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
              <div className="flex justify-between items-center pt-1 border-t border-[#E6D5BE]/60 dark:border-slate-800">
                <span className="text-[#6B5340] dark:text-slate-400 inline-flex items-center gap-1">
                  <Compass className="h-4 w-4 text-[#9B1C1C] dark:text-sky-400" />
                  Hướng xuất hành
                </span>
                <span className="font-bold text-right">
                  Hỷ thần: {result.dayInfo.huongXuatHanh.hyThan} · Tài thần:{' '}
                  {result.dayInfo.huongXuatHanh.taiThan}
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

      {/* Gợi ý những ngày tốt nhất trong tháng */}
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
        <h3 className="text-lg font-bold text-[#9B1C1C] dark:text-sky-400 flex items-center gap-2">
          <Star className="h-5 w-5" />
          <span>
            Ngày tốt hợp tuổi {result.ageCanChi} trong tháng {m}/{y}
          </span>
        </h3>
        {bestDaysInMonth.length === 0 ? (
          <p className="text-sm text-[#6B5340] dark:text-slate-400">
            Tháng này ít ngày đạt mức 7 điểm trở lên cho mục đích đang chọn, Thầy có thể đổi sang Xem chung hoặc chọn Giờ Hoàng Đạo.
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

      {/* Công cụ Đổi ngày Âm -> Dương nhanh */}
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 space-y-3 dark:border-slate-800 dark:bg-[#131C2E]">
        <h3 className="text-lg font-bold text-[#9B1C1C] dark:text-sky-400 flex items-center gap-2">
          <ArrowRightLeft className="h-5 w-5" />
          <span>Tra nhanh: Đổi ngày Âm lịch sang Dương lịch</span>
        </h3>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-bold text-[#6B5340] dark:text-slate-400 mb-1">
              Ngày âm
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={lunarDayInput}
              onChange={(e) => setLunarDayInput(Number(e.target.value))}
              className="h-11 w-20 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 font-bold dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#6B5340] dark:text-slate-400 mb-1">
              Tháng âm
            </label>
            <input
              type="number"
              min={1}
              max={12}
              value={lunarMonthInput}
              onChange={(e) => setLunarMonthInput(Number(e.target.value))}
              className="h-11 w-20 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 font-bold dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#6B5340] dark:text-slate-400 mb-1">
              Năm âm
            </label>
            <input
              type="number"
              min={1900}
              max={2100}
              value={lunarYearInput}
              onChange={(e) => setLunarYearInput(Number(e.target.value))}
              className="h-11 w-28 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 font-bold dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <label className="inline-flex items-center gap-2 h-11 px-2 text-sm font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={lunarLeapInput}
              onChange={(e) => setLunarLeapInput(e.target.checked)}
              className="h-4 w-4 accent-[#9B1C1C]"
            />
            <span>Tháng nhuận</span>
          </label>

          <div className="flex-1 min-w-[220px] flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-2 dark:border-slate-700 dark:bg-slate-900">
            {convertedSolar ? (
              <>
                <div>
                  <span className="text-xs text-[#6B5340] dark:text-slate-400 block">
                    Dương lịch tương ứng ({canChiYear(lunarYearInput)})
                  </span>
                  <span className="text-lg font-extrabold text-[#9B1C1C] dark:text-sky-400">
                    {String(convertedSolar.day).padStart(2, '0')}/
                    {String(convertedSolar.month).padStart(2, '0')}/{convertedSolar.year}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDateIso(
                      `${convertedSolar.year}-${String(convertedSolar.month).padStart(2, '0')}-${String(
                        convertedSolar.day
                      ).padStart(2, '0')}`
                    )
                  }
                  className="rounded-xl bg-[#9B1C1C] px-3 py-1.5 text-xs font-bold text-white dark:bg-sky-600"
                >
                  Xem ngày này
                </button>
              </>
            ) : (
              <span className="text-sm font-semibold text-[#DC2626] dark:text-red-400">
                Ngày âm lịch này không tồn tại (tháng thiếu hoặc không nhuận).
              </span>
            )}
          </div>
        </div>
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
