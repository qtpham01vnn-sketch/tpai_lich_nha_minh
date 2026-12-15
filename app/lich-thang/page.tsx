'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Lock,
  Users,
  Trash2,
  Pencil,
  Save,
  CalendarClock,
  Sparkles,
  X,
  Plus,
  Camera,
} from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { VoiceMicButton } from '@/components/VoiceMicButton';
import {
  NOTE_TEXT_COLORS,
  NOTE_FONT_STYLES,
  type NoteFontStyle,
  encodeNoteStyle,
  parseNoteStyle,
  noteStyleClass,
} from '@/lib/note-style';
import { getDayVanNien } from '@/lib/van-nien.mjs';

interface NoteOnDay {
  id: string;
  text: string;
  due_date: string;
  done: boolean;
  visibility: 'rieng' | 'ca_nha';
  member_id: string | null;
  author_color: string;
  author_name: string | null;
}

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
  notes: NoteOnDay[];
}

interface UpcomingItem {
  id: string;
  solar_date: string;
  lunar_label: string;
  is_tien_thuong: boolean;
  kind: string;
  title: string;
  color: string;
  days_left: number;
}

const WEEKDAY_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

const KIND_LABELS: Record<string, string> = {
  gio: 'Giỗ',
  sinh_nhat: 'Sinh nhật',
  le: 'Lễ',
  cung_thang: 'Cúng tháng',
  moc_tang: 'Mốc tang',
  viec_rieng: 'Việc riêng',
  ky_niem: 'Kỷ niệm',
};

function LichThangInner() {
  const nowInit = new Date();
  const [year, setYear] = useState(nowInit.getFullYear());
  const [month, setMonth] = useState(nowInit.getMonth() + 1);
  const [todayIso, setTodayIso] = useState(
    `${nowInit.getFullYear()}-${String(nowInit.getMonth() + 1).padStart(2, '0')}-${String(nowInit.getDate()).padStart(2, '0')}`
  );
  const [days, setDays] = useState<DayCell[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingItem[]>([]);
  const [selectedIso, setSelectedIso] = useState<string>('');
  const [memberId, setMemberId] = useState<string>('');
  const [memberColor, setMemberColor] = useState<string>('#BE185D');
  const [clock, setClock] = useState<string>('');

  const [showCountdownModal, setShowCountdownModal] = useState(false);
  const [countdownTab, setCountdownTab] = useState<'all' | 'nha' | 'le'>('all');

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteColor, setNoteColor] = useState<string>('#3B2A1A');
  const [noteStyle, setNoteStyle] = useState<NoteFontStyle>('normal');
  const [noteVisibility, setNoteVisibility] = useState<'rieng' | 'ca_nha'>('rieng');
  const [saving, setSaving] = useState(false);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingColor, setEditingColor] = useState<string>('#3B2A1A');
  const [editingStyle, setEditingStyle] = useState<NoteFontStyle>('normal');

  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      setClock(
        d.toLocaleTimeString('vi-VN', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  async function loadMonth(keepIso?: string) {
    const res = await fetch(`/api/lich-thang?year=${year}&month=${month}`, { cache: 'no-store' });
    const d = await res.json();
    const list: DayCell[] = d.days || [];
    setDays(list);
    if (d.today_iso) setTodayIso(d.today_iso);
    if (Array.isArray(d.upcoming)) setUpcoming(d.upcoming);
    if (d.member_id) setMemberId(d.member_id);
    if (d.member_color) setMemberColor(d.member_color);

    const targetIso = keepIso || selectedIso || d.today_iso || todayIso;
    const match = list.find((x) => x.iso === targetIso);
    setSelectedIso(match ? match.iso : list[0]?.iso || '');
  }

  useEffect(() => {
    loadMonth();
  }, [year, month]);

  const selected = days.find((d) => d.iso === selectedIso) || null;

  const vanNien = useMemo(() => {
    if (!selected) return null;
    return getDayVanNien(selected.day, month, year);
  }, [selected, month, year]);

  function prevMonth() {
    setSelectedIso('');
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    setSelectedIso('');
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  function jumpToDate(iso: string) {
    const [yStr, mStr] = iso.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    setSelectedIso(iso);
    if (y !== year || m !== month) {
      setYear(y);
      setMonth(m);
    }
    setShowCountdownModal(false);
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    setSaving(true);
    try {
      const encoded = encodeNoteStyle(noteText.trim(), noteColor, noteStyle);
      const res = await fetch('/api/ghi-chu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: encoded,
          due_date: selected.iso,
          visibility: noteVisibility,
        }),
      });
      if (res.ok) {
        setNoteText('');
        setNoteColor('#3B2A1A');
        setNoteStyle('normal');
        setNoteVisibility('rieng');
        setShowNoteForm(false);
        await loadMonth(selected.iso);
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleNote(note: NoteOnDay) {
    await fetch(`/api/ghi-chu/${note.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !note.done }),
    });
    await loadMonth(selected?.iso);
  }

  async function saveEditNote(id: string) {
    if (!editingText.trim()) return;
    const encoded = encodeNoteStyle(editingText.trim(), editingColor, editingStyle);
    await fetch(`/api/ghi-chu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: encoded }),
    });
    setEditingNoteId(null);
    setEditingText('');
    await loadMonth(selected?.iso);
  }

  async function deleteNote(id: string) {
    await fetch(`/api/ghi-chu/${id}`, { method: 'DELETE' });
    await loadMonth(selected?.iso);
  }

  const firstWeekday = days[0]?.weekday ?? 1;
  const leadingBlanks = firstWeekday === 0 ? 6 : firstWeekday - 1;

  const filteredUpcoming = useMemo(() => {
    if (countdownTab === 'all') return upcoming;
    if (countdownTab === 'nha') {
      return upcoming.filter((u) => ['gio', 'sinh_nhat', 'moc_tang', 'ky_niem', 'viec_rieng'].includes(u.kind));
    }
    return upcoming.filter((u) => ['le', 'cung_thang'].includes(u.kind));
  }, [upcoming, countdownTab]);

  const nextOne = upcoming[0] || null;
  const nextTwo = upcoming[1] || null;

  return (
    <div className="space-y-4">
      {/* Bố cục 2 cột giống bảng điều khiển Lịch Vạn Niên */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
        {/* CỘT TRÁI: LỊCH THÁNG */}
        <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-3 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-[#131C2E]">
          {/* Thanh tiêu đề tháng + nút Hôm nay + Đếm ngược */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6D5BE]/70 dark:border-slate-800">
            <h1 className="text-xl sm:text-2xl font-bold text-[#9B1C1C] dark:text-slate-100">
              Tháng {month} / {year}
            </h1>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Tháng trước"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => jumpToDate(todayIso)}
                className="inline-flex h-10 items-center rounded-xl bg-[#9B1C1C] px-3.5 text-sm sm:text-base font-bold text-[#FFF8EC] hover:opacity-90 dark:bg-sky-600 dark:text-white"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Tháng sau"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowCountdownModal(true)}
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-sm font-semibold text-[#9B1C1C] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-400 dark:hover:bg-slate-700"
              >
                <CalendarClock className="h-4 w-4" />
                <span>Đếm ngược</span>
              </button>
            </div>
          </div>

          {/* Hàng Thứ */}
          <div className="grid grid-cols-7 gap-1 pt-3 pb-2 text-center text-xs sm:text-sm font-bold">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
              <div
                key={w}
                className={
                  w === 'CN'
                    ? 'text-[#DC2626] dark:text-red-400'
                    : 'text-[#6B5340] dark:text-slate-400'
                }
              >
                {w}
              </div>
            ))}
          </div>

          {/* Lưới các ngày */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="min-h-[60px] sm:min-h-[104px]" />
            ))}

            {days.map((d) => {
              const isSelected = selected?.iso === d.iso;
              const isToday = d.iso === todayIso;
              const isSunday = d.weekday === 0;
              const isLunarSpecial = d.lunar_day === 1 || d.lunar_day === 15;

              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedIso(d.iso)}
                  className={`min-h-[60px] sm:min-h-[104px] min-w-0 flex flex-col items-stretch justify-start rounded-xl sm:rounded-2xl border p-1 sm:p-1.5 text-left transition ${
                    isToday
                      ? 'border-2 border-[#2563EB] bg-[#EFF6FF] dark:border-sky-400 dark:bg-sky-600/25'
                      : isSelected
                        ? 'border-2 border-[#9B1C1C] bg-[#F7ECDA] dark:border-amber-400 dark:bg-slate-800'
                        : 'border-[#E6D5BE]/80 bg-[#FFF8EC]/60 hover:bg-[#F7ECDA]/60 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-0.5 w-full">
                    <span
                      className={`text-sm sm:text-base font-bold leading-none ${
                        isToday
                          ? 'text-[#1D4ED8] dark:text-sky-300'
                          : isSunday
                            ? 'text-[#DC2626] dark:text-red-400'
                            : 'text-[#3B2A1A] dark:text-slate-100'
                      }`}
                    >
                      {d.day}
                    </span>
                    <span
                      className={`text-[10px] sm:text-xs font-medium leading-none ${
                        isLunarSpecial
                          ? 'text-[#D97706] dark:text-amber-400 font-bold'
                          : 'text-[#6B5340] dark:text-slate-400'
                      }`}
                    >
                      {d.lunar_short}
                    </span>
                  </div>

                  {/* Mobile: chấm màu */}
                  <div className="mt-1.5 flex flex-wrap gap-1 sm:hidden">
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
                    {d.notes.slice(0, 3).map((n) => (
                      <span
                        key={n.id}
                        className="h-2 w-2 rounded-[2px]"
                        style={{ backgroundColor: parseNoteStyle(n.text).color }}
                      />
                    ))}
                  </div>

                  {/* Tablet / Desktop: hiện tên dịp và ghi chú */}
                  <div className="hidden sm:flex flex-col gap-1 mt-1.5 w-full min-w-0">
                    {d.occurrences.map((occ) => {
                      const dotColor =
                        occ.visibility === 'rieng' && occ.owner_member_id === memberId
                          ? memberColor
                          : occ.color || '#9B1C1C';
                      return (
                        <div
                          key={occ.id}
                          className="rounded px-1 py-0.5 text-[11px] font-semibold leading-snug break-words whitespace-normal bg-white/90 border border-[#E6D5BE]/60 dark:bg-slate-800/90 dark:border-slate-700"
                          style={{ color: dotColor }}
                        >
                          • {occ.title}
                        </div>
                      );
                    })}

                    {d.notes.map((n) => {
                      const parsed = parseNoteStyle(n.text);
                      return (
                        <div
                          key={n.id}
                          className={`rounded px-1 py-0.5 text-[11px] leading-snug break-words whitespace-normal bg-[#FFFDF8] border border-[#E6D5BE] dark:bg-slate-800 dark:border-slate-700 ${
                            n.done ? 'line-through opacity-60' : ''
                          } ${
                            parsed.fontStyle === 'bold' || parsed.fontStyle === 'large'
                              ? 'font-bold'
                              : parsed.fontStyle === 'italic'
                                ? 'italic'
                                : 'font-medium'
                          }`}
                          style={{ color: parsed.color }}
                        >
                          {parsed.text}
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Chú thích */}
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E6D5BE] dark:border-slate-800 pt-2.5 text-xs sm:text-sm text-[#6B5340] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
              <span>Hôm nay</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: memberColor }} />
              <span>Riêng của tôi</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#9B1C1C]" />
              <span>Giỗ</span>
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

        {/* CỘT PHẢI: CHI TIẾT NGÀY + VẠN NIÊN + ĐẾM NGƯỢC + GHI CHÚ */}
        {selected && vanNien && (
          <section className="space-y-3.5 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5 shadow-sm lg:sticky lg:top-24 dark:border-slate-800 dark:bg-[#131C2E]">
            {/* Header ngày lớn + đồng hồ + badge âm lịch */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E6D5BE]/70 dark:border-slate-800">
              <div>
                <div className="text-5xl font-extrabold leading-none tracking-tight text-[#1D4ED8] dark:text-sky-400">
                  {selected.day}
                </div>
                <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#3B2A1A] dark:text-slate-200">
                  {WEEKDAY_VI[selected.weekday]}, {String(selected.day).padStart(2, '0')}/
                  {String(month).padStart(2, '0')}/{year}
                </p>
              </div>

              <div className="text-right space-y-1.5">
                <div className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-[#3B2A1A] dark:text-slate-100">
                  {clock || '00:00:00'}
                </div>
                <div className="inline-flex items-center rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300">
                  {String(selected.lunar_day).padStart(2, '0')}/
                  {String(selected.lunar_month).padStart(2, '0')} ÂL
                  {selected.lunar_leap ? ' nhuận' : ''} ({vanNien.yearCanChi})
                </div>
              </div>
            </div>

            {/* Bảng thông tin Can Chi, Tiết khí, Hoàng Đạo, Giờ Hoàng Đạo */}
            <div className="rounded-2xl border border-[#E6D5BE]/80 bg-[#FFF8EC]/70 p-3 space-y-2 text-sm dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex justify-between gap-2">
                <span className="text-[#6B5340] dark:text-slate-400">Can Chi</span>
                <span className="font-semibold text-right text-[#3B2A1A] dark:text-slate-100">
                  Ngày {vanNien.dayCanChi} · Tháng {vanNien.monthCanChi}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B5340] dark:text-slate-400">Tiết khí</span>
                <span className="font-semibold text-right text-[#3B2A1A] dark:text-slate-100">
                  {vanNien.tietKhi}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B5340] dark:text-slate-400">Ngày tốt / xấu</span>
                <span
                  className={`font-bold text-right ${
                    vanNien.isHoangDao
                      ? 'text-[#166534] dark:text-emerald-400'
                      : 'text-[#DC2626] dark:text-red-400'
                  }`}
                >
                  {vanNien.hoangDaoLabel} · Trực {vanNien.truc.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B5340] dark:text-slate-400 shrink-0">Giờ Hoàng Đạo</span>
                <span className="font-semibold text-right text-[#3B2A1A] dark:text-slate-200">
                  {vanNien.hoangDaoHours.join(' · ')}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B5340] dark:text-slate-400">Mệnh ngày</span>
                <span className="font-semibold text-right text-[#3B2A1A] dark:text-slate-200">
                  {vanNien.napAm.name} ({vanNien.napAm.element})
                </span>
              </div>
              <div className="pt-1.5 border-t border-[#E6D5BE]/60 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-[#6B5340] dark:text-slate-400">
                  Nên: {vanNien.truc.goodFor}
                </span>
                <Link
                  href={`/xem-ngay?date=${selected.iso}`}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#9B1C1C]/10 px-2.5 py-1 text-xs font-bold text-[#9B1C1C] hover:bg-[#9B1C1C]/20 dark:bg-sky-500/20 dark:text-sky-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Xem hợp tuổi</span>
                </Link>
              </div>
            </div>

            <Link
              href={`/ky-niem?ngay=${selected.iso}${
                selected.occurrences[0]?.title
                  ? `&ten=${encodeURIComponent(selected.occurrences[0].title)}`
                  : ''
              }`}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[#9B1C1C]/40 bg-[#FFF8EC] px-3 py-2 text-xs sm:text-sm font-bold text-[#9B1C1C] hover:bg-[#F7ECDA] dark:border-sky-500/40 dark:bg-slate-800/80 dark:text-sky-300 dark:hover:bg-slate-800"
            >
              <Camera className="h-4 w-4" />
              <span>Ảnh kỷ niệm ngày này</span>
            </Link>

            {/* Thẻ "Sắp tới" đếm ngược nổi bật */}
            {nextOne && (
              <button
                type="button"
                onClick={() => setShowCountdownModal(true)}
                className="w-full text-left rounded-2xl border border-red-300 bg-red-50/90 p-3 transition hover:bg-red-100/80 dark:border-red-500/40 dark:bg-red-950/40 dark:hover:bg-red-950/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#9B1C1C] dark:text-red-300 truncate">
                    Sắp tới: {nextOne.title} ({nextOne.solar_date.slice(8, 10)}/{nextOne.solar_date.slice(5, 7)})
                  </span>
                  <span className="shrink-0 rounded-full bg-[#9B1C1C] px-2.5 py-0.5 text-xs font-bold text-white dark:bg-red-500">
                    {nextOne.days_left === 0 ? 'Hôm nay' : `Còn ${nextOne.days_left} ngày`}
                  </span>
                </div>
                {nextTwo && (
                  <p className="mt-1 text-xs text-[#6B5340] dark:text-slate-400 truncate">
                    Tiếp theo: {nextTwo.title} ({nextTwo.solar_date.slice(8, 10)}/{nextTwo.solar_date.slice(5, 7)}) · còn{' '}
                    {nextTwo.days_left} ngày
                  </p>
                )}
              </button>
            )}

            {/* Dịp trong ngày */}
            {selected.occurrences.length > 0 && (
              <div className="space-y-2">
                {selected.occurrences.map((occ) => (
                  <Link
                    key={occ.id}
                    href={`/dip/${occ.id}`}
                    className="block rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800/80 dark:hover:bg-slate-800"
                  >
                    <p className="text-base font-bold text-[#9B1C1C] dark:text-sky-400">{occ.title}</p>
                    <p className="text-xs text-[#6B5340] dark:text-slate-400">{occ.lunar_label}</p>
                  </Link>
                ))}
              </div>
            )}

            {/* Ghi chú / Ngày giỗ trong ngày */}
            <div className="space-y-2.5 border-t border-[#E6D5BE] dark:border-slate-800 pt-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#3B2A1A] dark:text-slate-100">
                  Ghi chú ngày này ({selected.notes.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNoteForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#9B1C1C] px-3 py-1.5 text-xs sm:text-sm font-bold text-white hover:opacity-90 dark:bg-sky-600"
                >
                  <Plus className="h-4 w-4" />
                  <span>{showNoteForm ? 'Đóng' : 'Ghi chú'}</span>
                </button>
              </div>

              {selected.notes.length === 0 && !showNoteForm && (
                <p className="text-sm text-[#6B5340] dark:text-slate-400">
                  Chưa có ghi chú ngày này. Bấm &quot;+ Ghi chú&quot; để thêm.
                </p>
              )}

              {selected.notes.map((n) => {
                const isOwner = n.member_id === memberId;
                const isEditing = editingNoteId === n.id;
                const parsed = parseNoteStyle(n.text);

                return (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 space-y-2 dark:border-slate-700 dark:bg-slate-800/70"
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="min-h-[46px] w-full rounded-xl border border-[#E6D5BE] bg-white px-3 text-base text-[#3B2A1A] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            {NOTE_TEXT_COLORS.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                title={c.label}
                                onClick={() => setEditingColor(c.id)}
                                className={`h-7 w-7 rounded-full border-2 ${
                                  editingColor === c.id ? 'border-[#3B2A1A] dark:border-white scale-110' : 'border-white'
                                }`}
                                style={{ backgroundColor: c.id }}
                              />
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {NOTE_FONT_STYLES.map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => setEditingStyle(st.id)}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                                  editingStyle === st.id
                                    ? 'border-[#9B1C1C] bg-[#9B1C1C] text-white'
                                    : 'border-[#E6D5BE] bg-white dark:border-slate-600 dark:bg-slate-900'
                                }`}
                              >
                                {st.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => saveEditNote(n.id)}
                            className="touch-btn inline-flex items-center gap-1 rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white"
                          >
                            <Save className="h-4 w-4" />
                            <span>Lưu</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="touch-btn rounded-xl border border-[#E6D5BE] bg-white px-4 py-2 text-sm font-semibold dark:border-slate-600 dark:bg-slate-900"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleNote(n)}
                          className="touch-btn flex flex-1 items-start gap-2.5 text-left min-w-0"
                        >
                          {n.done ? (
                            <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0 text-[#166534] dark:text-emerald-400" />
                          ) : (
                            <Circle className="h-5 w-5 mt-0.5 shrink-0 text-[#9B1C1C] dark:text-sky-400" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-base break-words ${noteStyleClass(parsed.fontStyle)} ${
                                n.done ? 'line-through opacity-60' : ''
                              }`}
                              style={{ color: parsed.color }}
                            >
                              {parsed.text}
                            </p>
                            <p className="text-xs text-[#6B5340] dark:text-slate-400 inline-flex items-center gap-1">
                              {n.visibility === 'rieng' ? (
                                <>
                                  <Lock className="h-3 w-3" /> Chỉ mình tôi
                                </>
                              ) : (
                                <>
                                  <Users className="h-3 w-3" /> Cả nhà thấy ({n.author_name || 'Nhà mình'})
                                </>
                              )}
                            </p>
                          </div>
                        </button>

                        {isOwner && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(n.id);
                                setEditingText(parsed.text);
                                setEditingColor(parsed.color);
                                setEditingStyle(parsed.fontStyle);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-white px-2 py-1 text-xs font-semibold text-[#3B2A1A] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteNote(n.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-white px-2 py-1 text-xs font-semibold text-[#9B1C1C] dark:border-slate-600 dark:bg-slate-900 dark:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Xóa</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Form thêm ghi chú */}
              {showNoteForm && (
                <form onSubmit={handleSaveNote} className="space-y-3 pt-2 border-t border-[#E6D5BE]/70 dark:border-slate-800">
                  <div className="flex gap-2 min-w-0">
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Ghi chú ngày này..."
                      aria-label="Ghi chú ngày này"
                      style={{ color: noteColor }}
                      className={`min-h-[48px] min-w-0 flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base focus:border-[#9B1C1C] focus:outline-none dark:border-slate-700 dark:bg-slate-900 ${noteStyleClass(noteStyle)}`}
                    />
                    <VoiceMicButton
                      onResult={(spoken) =>
                        setNoteText((prev) => (prev ? `${prev} ${spoken}` : spoken))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#6B5340] dark:text-slate-400 mr-1">Màu chữ:</span>
                      {NOTE_TEXT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          onClick={() => setNoteColor(c.id)}
                          className={`h-6 w-6 rounded-full border-2 transition ${
                            noteColor === c.id ? 'border-[#3B2A1A] dark:border-white scale-110' : 'border-white'
                          }`}
                          style={{ backgroundColor: c.id }}
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#6B5340] dark:text-slate-400 mr-1">Kiểu chữ:</span>
                      {NOTE_FONT_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setNoteStyle(st.id)}
                          className={`rounded-xl border px-2.5 py-1 text-xs font-semibold ${
                            noteStyle === st.id
                              ? 'border-[#9B1C1C] bg-[#9B1C1C] text-[#FFF8EC]'
                              : 'border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setNoteVisibility('rieng')}
                        className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-semibold ${
                          noteVisibility === 'rieng'
                            ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C] dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'border-[#E6D5BE] bg-[#FFF8EC] dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Chỉ mình tôi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNoteVisibility('ca_nha')}
                        className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-semibold ${
                          noteVisibility === 'ca_nha'
                            ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C] dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'border-[#E6D5BE] bg-[#FFF8EC] dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Cả nhà thấy</span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={saving || !noteText.trim()}
                      className="w-full sm:w-auto rounded-2xl bg-[#9B1C1C] px-5 py-2 text-base font-bold text-[#FFF8EC] disabled:opacity-50 dark:bg-sky-600"
                    >
                      {saving ? 'Đang lưu...' : 'Lưu ghi chú'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        )}
      </div>

      {/* MODAL DANH SÁCH NGÀY LỄ & SỰ KIỆN ĐẾM NGƯỢC */}
      {showCountdownModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowCountdownModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] shadow-2xl dark:border-slate-700 dark:bg-[#131C2E]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E6D5BE] p-4 sm:p-5 dark:border-slate-800">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#9B1C1C] dark:text-slate-100">
                  Sự kiện & Đếm ngược tự động
                </h2>
                <p className="text-xs sm:text-sm text-[#6B5340] dark:text-slate-400">
                  Bấm vào một dịp để nhảy tới ngày đó trên lịch
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCountdownModal(false)}
                className="rounded-xl p-2 text-[#6B5340] hover:bg-[#F7ECDA] dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex gap-2 px-4 pt-3 sm:px-5">
              {[
                { id: 'all', label: `Tất cả (${upcoming.length})` },
                { id: 'nha', label: 'Việc nhà / Giỗ / SN' },
                { id: 'le', label: 'Cúng tháng / Lễ' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCountdownTab(t.id as 'all' | 'nha' | 'le')}
                  className={`rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                    countdownTab === t.id
                      ? 'bg-[#9B1C1C] text-white dark:bg-sky-600'
                      : 'bg-[#FFF8EC] text-[#3B2A1A] border border-[#E6D5BE] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2">
              {filteredUpcoming.length === 0 ? (
                <p className="text-center py-8 text-sm text-[#6B5340] dark:text-slate-400">
                  Không có sự kiện nào trong mục này.
                </p>
              ) : (
                filteredUpcoming.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => jumpToDate(u.solar_date)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC]/80 p-3 text-left transition hover:bg-[#F7ECDA] dark:border-slate-800 dark:bg-slate-900/70 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0 flex-1 flex items-center gap-3">
                      <span className="shrink-0 rounded-lg bg-[#9B1C1C]/10 px-2 py-1 text-[11px] font-bold text-[#9B1C1C] dark:bg-sky-500/20 dark:text-sky-300">
                        {KIND_LABELS[u.kind] || 'Dịp'}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm sm:text-base text-[#3B2A1A] dark:text-slate-100 truncate">
                          {u.title}
                        </p>
                        <p className="text-xs text-[#6B5340] dark:text-slate-400">
                          {u.solar_date.split('-').reverse().join('/')} · {u.lunar_label}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        u.days_left === 0
                          ? 'bg-[#9B1C1C] text-white'
                          : u.days_left <= 3
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {u.days_left === 0 ? 'Hôm nay' : `Còn ${u.days_left} ngày`}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LichThangPage() {
  return <AuthGuard>{() => <LichThangInner />}</AuthGuard>;
}
