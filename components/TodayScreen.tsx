'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Volume2,
  MailOpen,
  Heart,
  Sparkles,
  CalendarHeart,
  CheckCircle2,
  Circle,
  Plus,
  CloudSun,
  ChevronRight,
  WifiOff,
} from 'lucide-react';
import type { MemberInfo } from './AppShell';
import { parseNoteStyle, noteStyleClass } from '@/lib/note-style';
import { VoiceMicButton } from './VoiceMicButton';
import { getDayVanNien } from '@/lib/van-nien.mjs';

interface HomNayData {
  today: {
    solar_date: string;
    weekday: string;
    solar_display: string;
    lunar_day: number;
    lunar_month: number;
    lunar_year: number;
    lunar_leap: boolean;
    can_chi_year: string;
  };
  weather: string | null;
  letter: {
    id: string;
    title: string | null;
    content: string;
    opened_at: string | null;
    from_name: string;
  } | null;
  unread_letters_count?: number;
  unread_posts_count?: number;
  greeting: {
    id: string;
    kind: string;
    content: string;
    source: string | null;
  } | null;
  counters: {
    couple: { years: number; days: number } | null;
    days_to_tet: number | null;
    next_tet_can_chi: string;
  };
  upcoming: Array<{
    id: string;
    solar_date: string;
    lunar_label: string;
    is_tien_thuong: boolean;
    status: string;
    kind: string;
    title: string;
    location: string | null;
    pending_tasks: number;
    total_tasks: number;
    days_left: number;
  }>;
  quick_notes: Array<{
    id: string;
    text: string;
    due_date: string | null;
    done: boolean;
  }>;
  memories_last_year?: Array<{
    id: string;
    taken_on: string;
    caption: string | null;
    url: string;
  }>;
}

const CACHE_KEY = 'lich_nha_hom_nay_cache_v1';

export function TodayScreen({ member }: { member: MemberInfo }) {
  const [data, setData] = useState<HomNayData | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [hasViVoice, setHasViVoice] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [showGuideBanner, setShowGuideBanner] = useState(false);

  const isBig = member.big_text;

  useEffect(() => {
    if (!member.id || member.id === 'offline') return;
    try {
      const key = `lich_nha_seen_guide_${member.id}`;
      if (!localStorage.getItem(key)) {
        setShowGuideBanner(true);
      }
    } catch {}
  }, [member.id]);

  function dismissGuideBanner() {
    setShowGuideBanner(false);
    try {
      localStorage.setItem(`lich_nha_seen_guide_${member.id}`, '1');
    } catch {}
  }

  async function loadToday() {
    try {
      const res = await fetch('/api/hom-nay', { cache: 'no-store' });
      if (!res.ok) throw new Error('fetch failed');
      const json: HomNayData = await res.json();
      setData(json);
      setOfflineMode(false);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(json));
      } catch {}

      if (json.letter && !json.letter.opened_at) {
        fetch(`/api/thu-tay/${json.letter.id}/open`, { method: 'POST' }).catch(() => {});
      }
    } catch {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          setData(JSON.parse(cached));
          setOfflineMode(true);
        }
      } catch {}
    }
  }

  useEffect(() => {
    loadToday();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const checkVoices = () => {
      const voices = synth.getVoices();
      const found = voices.some((v) => v.lang.toLowerCase().startsWith('vi'));
      setHasViVoice(found);
    };
    checkVoices();
    const timer = window.setTimeout(checkVoices, 500);
    synth.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      window.clearTimeout(timer);
      synth.removeEventListener?.('voiceschanged', checkVoices);
    };
  }, []);

  function speakText(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'vi-VN';
    const viVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) utter.voice = viVoice;
    utter.rate = 0.92;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  }

  async function toggleNote(id: string, currentDone: boolean) {
    if (!data) return;
    setData({
      ...data,
      quick_notes: data.quick_notes.map((n) => (n.id === id ? { ...n, done: !currentDone } : n)),
    });
    await fetch(`/api/ghi-chu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !currentDone }),
    }).catch(() => {});
  }

  async function addQuickNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newNote.trim() || !data) return;
    setSavingNote(true);
    try {
      const res = await fetch('/api/ghi-chu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newNote.trim(), due_date: data.today.solar_date }),
      });
      const json = await res.json();
      if (res.ok && json.note) {
        setData({
          ...data,
          quick_notes: [json.note, ...data.quick_notes],
        });
        setNewNote('');
      }
    } finally {
      setSavingNote(false);
    }
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-6 text-center text-xl">
        Đang mở lịch hôm nay...
      </div>
    );
  }

  const messageToRead = data.letter
    ? `Thư của ${data.letter.from_name}. ${data.letter.content}`
    : data.greeting
      ? data.greeting.content
      : `Hôm nay là ${data.today.weekday}, ngày ${data.today.solar_display}, tức ngày ${data.today.lunar_day} tháng ${data.today.lunar_month} âm lịch.`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xl font-bold text-[#9B1C1C]">Hôm nay của {member.display_name}</p>
        <Link
          href="/nha-minh"
          className="text-base font-semibold text-[#6B5340] underline underline-offset-4 hover:text-[#9B1C1C]"
        >
          Xem chung cả nhà
        </Link>
      </div>

      {(data.unread_posts_count ?? 0) > 0 && (
        <Link
          href="/nha-minh"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#C2410C] bg-[#FFFDF8] px-4 py-3 text-[#9B1C1C] font-bold text-base sm:text-lg"
        >
          <span>Có {data.unread_posts_count} lời nhắn mới ở Nhà mình</span>
          <span className="underline shrink-0">Xem ngay</span>
        </Link>
      )}

      {offlineMode && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#A16207] bg-[#FEF3C7] px-4 py-3 text-base font-medium text-[#78350F]">
          <WifiOff className="h-5 w-5 shrink-0" />
          <span>Đang mất mạng, mình đang xem bản lưu gần nhất.</span>
        </div>
      )}

      {showGuideBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D5BE] bg-[#F7ECDA] px-4 py-3">
          <p className="text-base sm:text-lg font-semibold text-[#3B2A1A]">
            Lần đầu dùng app? Đọc hướng dẫn 5 phút
          </p>
          <div className="flex items-center gap-2">
            <Link
              href="/huong-dan"
              onClick={dismissGuideBanner}
              className="touch-btn inline-flex items-center rounded-xl bg-[#9B1C1C] px-4 py-2 text-base font-bold text-[#FFF8EC]"
            >
              Đọc
            </Link>
            <button
              type="button"
              onClick={dismissGuideBanner}
              className="touch-btn inline-flex items-center rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-3.5 py-2 text-base font-semibold text-[#6B5340]"
            >
              Để sau
            </button>
          </div>
        </div>
      )}

      {/* Báo có thư chưa đọc */}
      {(data.unread_letters_count ?? 0) > 0 && (
        <Link
          href="/cua-toi?tab=thu-tay"
          className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#C2410C] bg-[#FEF3C7] px-4 py-3 text-[#9B1C1C] font-bold text-lg"
        >
          <span className="inline-flex items-center gap-2">
            <MailOpen className="h-5 w-5 shrink-0" />
            <span>Bạn có {data.unread_letters_count} thư chưa đọc</span>
          </span>
          <span className="underline">Mở hộp thư</span>
        </Link>
      )}

      {/* 1. Lời chúc buổi sáng hoặc Thư tay hẹn ngày */}
      {data.letter ? (
        <section
          aria-label="Thư tay gia đình"
          className="rounded-3xl border-2 border-[#C2410C] bg-[#FFFDF8] p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 text-[#9B1C1C] font-bold text-lg">
            <MailOpen className="h-6 w-6" />
            <span>Thư riêng từ {data.letter.from_name}</span>
          </div>
          {data.letter.title && (
            <h2 className="mt-2 text-2xl font-bold text-[#3B2A1A]">{data.letter.title}</h2>
          )}
          <p className="mt-2 whitespace-pre-line text-xl leading-relaxed text-[#3B2A1A]">
            {data.letter.content}
          </p>
          {hasViVoice && (
            <button
              type="button"
              onClick={() => speakText(messageToRead)}
              className="touch-btn mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-lg font-semibold text-[#FFF8EC]"
            >
              <Volume2 className="h-6 w-6" />
              <span>{speaking ? 'Đang đọc...' : 'Đọc cho tôi nghe'}</span>
            </button>
          )}
        </section>
      ) : (
        data.greeting && (
          <section
            aria-label="Lời chúc buổi sáng"
            className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm"
          >
            <p className="text-xl md:text-2xl font-medium leading-relaxed text-[#3B2A1A]">
              “{data.greeting.content}”
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              {data.greeting.source && (
                <span className="text-sm text-[#6B5340]">Nguồn: {data.greeting.source}</span>
              )}
              {hasViVoice && (
                <button
                  type="button"
                  onClick={() => speakText(messageToRead)}
                  className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-2 text-base font-semibold text-[#9B1C1C] hover:bg-[#F7ECDA]"
                >
                  <Volume2 className="h-5 w-5" />
                  <span>{speaking ? 'Đang đọc...' : 'Đọc cho tôi nghe'}</span>
                </button>
              )}
            </div>
          </section>
        )
      )}

      {/* 2. Ngày dương, ngày âm, năm Can Chi, Vạn Niên, thời tiết */}
      <section
        aria-label="Ngày hôm nay"
        className="rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm dark:border-slate-800 dark:bg-[#131C2E]"
      >
        <p className="text-lg font-semibold text-[#6B5340] dark:text-slate-400">{data.today.weekday}</p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#3B2A1A] dark:text-white">
            {data.today.solar_display}
          </h1>
          <div className="rounded-2xl bg-[#F7ECDA] px-4 py-2 text-right dark:bg-amber-500/15 dark:border dark:border-amber-500/30">
            <p className="text-2xl md:text-3xl font-bold text-[#9B1C1C] dark:text-amber-300">
              {data.today.lunar_day}/{data.today.lunar_month}
              {data.today.lunar_leap ? ' nhuận' : ''} âm
            </p>
            <p className="text-base font-medium text-[#6B5340] dark:text-slate-300">
              Năm {data.today.can_chi_year}
            </p>
          </div>
        </div>

        {(() => {
          const [yy, mm, dd] = data.today.solar_date.split('-').map(Number);
          if (!yy || !mm || !dd) return null;
          const vn = getDayVanNien(dd, mm, yy);
          return (
            <div className="mt-4 rounded-2xl border border-[#E6D5BE]/80 bg-[#FFF8EC]/80 p-3.5 space-y-1.5 text-sm sm:text-base dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#3B2A1A] dark:text-slate-200">
                  Ngày {vn.dayCanChi} · Tháng {vn.monthCanChi} · Tiết {vn.tietKhi}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs sm:text-sm font-bold ${
                    vn.isHoangDao
                      ? 'bg-emerald-600/15 text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-red-600/15 text-[#9B1C1C] dark:bg-red-500/20 dark:text-red-300'
                  }`}
                >
                  {vn.hoangDaoLabel} · Trực {vn.truc.name}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs sm:text-sm text-[#6B5340] dark:text-slate-400">
                  Giờ Hoàng Đạo: <strong className="text-[#3B2A1A] dark:text-slate-200">{vn.hoangDaoHours.join(' · ')}</strong>
                </span>
                <Link
                  href={`/xem-ngay?date=${data.today.solar_date}`}
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#9B1C1C] underline underline-offset-4 hover:opacity-80 dark:text-sky-400"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Xem hợp tuổi</span>
                </Link>
              </div>
            </div>
          );
        })()}

        {data.weather && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6D5BE] dark:border-slate-800 pt-3 text-base text-[#3B2A1A] dark:text-slate-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <CloudSun className="h-5 w-5 text-[#C2410C]" />
              {data.weather}
            </span>
            <span className="text-xs text-[#6B5340] dark:text-slate-400">Nguồn: Open-Meteo</span>
          </div>
        )}
      </section>

      {/* 3. Dòng đếm ngày yêu thương và Tết */}
      {(data.counters.couple || data.counters.days_to_tet !== null) && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.counters.couple && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-3">
              <Heart className="h-6 w-6 shrink-0 text-[#9B1C1C]" />
              <span className="text-lg font-semibold text-[#3B2A1A]">
                Ba Mẹ đã bên nhau {data.counters.couple.years} năm {data.counters.couple.days} ngày
              </span>
            </div>
          )}
          {data.counters.days_to_tet !== null && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-3">
              <Sparkles className="h-6 w-6 shrink-0 text-[#A16207]" />
              <span className="text-lg font-semibold text-[#3B2A1A]">
                {data.counters.days_to_tet === 0
                  ? `Hôm nay là Mùng 1 Tết ${data.counters.next_tet_can_chi}!`
                  : `Còn ${data.counters.days_to_tet} ngày nữa là Tết ${data.counters.next_tet_can_chi}`}
              </span>
            </div>
          )}
        </section>
      )}

      {/* 4. Thẻ màu các dịp trong 3 ngày tới */}
      <section aria-label="Dịp sắp tới trong 3 ngày">
        <h2 className="mb-3 flex items-center gap-2 text-2xl font-bold text-[#3B2A1A]">
          <CalendarHeart className="h-6 w-6 text-[#9B1C1C]" />
          <span>Dịp trong 3 ngày tới</span>
        </h2>

        {data.upcoming.length === 0 ? (
          <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 text-lg text-[#6B5340]">
            3 ngày tới không có giỗ chạp hay sinh nhật nào. Cả nhà thong thả nghỉ ngơi nhé.
          </div>
        ) : (
          <div className="space-y-3">
            {data.upcoming.map((occ) => {
              const isDone = occ.status === 'xong';
              let badgeColor = 'bg-[#A16207] text-[#FFF8EC]';
              let borderColor = 'border-[#A16207]';
              let dayText = `Còn ${occ.days_left} ngày`;

              if (isDone) {
                badgeColor = 'bg-[#166534] text-[#FFF8EC]';
                borderColor = 'border-[#166534]';
                dayText = 'Đã xong';
              } else if (occ.days_left === 0) {
                badgeColor = 'bg-[#9B1C1C] text-[#FFF8EC]';
                borderColor = 'border-[#9B1C1C]';
                dayText = 'HÔM NAY';
              } else if (occ.days_left === 1) {
                badgeColor = 'bg-[#C2410C] text-[#FFF8EC]';
                borderColor = 'border-[#C2410C]';
                dayText = 'Ngày mai';
              }

              return (
                <Link
                  key={occ.id}
                  href={`/dip/${occ.id}`}
                  className={`block rounded-3xl border-2 ${borderColor} bg-[#FFFDF8] p-4 transition hover:bg-[#F7ECDA]`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${badgeColor}`}
                      >
                        {dayText}
                      </span>
                      <h3 className="mt-2 text-2xl font-bold text-[#3B2A1A]">{occ.title}</h3>
                      <p className="mt-1 text-lg text-[#6B5340]">
                        {occ.solar_date.split('-').reverse().join('/')} · {occ.lunar_label}
                      </p>
                      {occ.total_tasks > 0 && (
                        <p className="mt-1 text-base font-medium text-[#3B2A1A]">
                          {occ.pending_tasks > 0
                            ? `Còn ${occ.pending_tasks} việc cần chuẩn bị`
                            : 'Đã chuẩn bị đủ các việc'}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base font-semibold text-[#3B2A1A]">
                      <span>Xem</span>
                      <ChevronRight className="h-5 w-5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Việc vặt hôm nay */}
      <section aria-label="Việc vặt hôm nay">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#3B2A1A]">Việc vặt hôm nay</h2>
          <Link
            href="/cua-toi?tab=ghi-chu"
            className="text-base font-semibold text-[#9B1C1C] underline underline-offset-4"
          >
            Xem tất cả
          </Link>
        </div>

        <form onSubmit={addQuickNote} className="mb-3 flex gap-2 min-w-0">
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Thêm việc vặt..."
            aria-label="Thêm việc vặt hôm nay"
            className="min-h-[52px] min-w-0 flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFFDF8] px-3.5 py-2 text-lg text-[#3B2A1A] placeholder:text-[#6B5340]/70 focus:border-[#9B1C1C] focus:outline-none"
          />
          <VoiceMicButton
            onResult={(spoken) =>
              setNewNote((prev) => (prev ? `${prev} ${spoken}` : spoken))
            }
          />
          <button
            type="submit"
            disabled={savingNote || !newNote.trim()}
            className="touch-btn shrink-0 inline-flex items-center gap-1 rounded-2xl bg-[#9B1C1C] px-4 py-3 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
          >
            <Plus className="h-5 w-5" />
            <span>Thêm</span>
          </button>
        </form>

        <div className="space-y-2">
          {data.quick_notes.map((note) => {
            const isOverdue = Boolean(note.due_date && note.due_date < data.today.solar_date && !note.done);
            const parsed = parseNoteStyle(note.text);
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => toggleNote(note.id, note.done)}
                className={`touch-btn w-full min-h-[56px] flex items-center gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-3 text-left transition ${
                  note.done ? 'opacity-65' : 'hover:bg-[#F7ECDA]'
                }`}
              >
                {note.done ? (
                  <CheckCircle2
                    className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} shrink-0 text-[#166534]`}
                  />
                ) : (
                  <Circle
                    className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} shrink-0 text-[#9B1C1C]`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <span
                    style={note.done ? undefined : { color: parsed.color }}
                    className={`block break-words text-xl ${noteStyleClass(parsed.fontStyle)} ${
                      note.done ? 'line-through text-[#6B5340]' : ''
                    }`}
                  >
                    {parsed.text}
                  </span>
                  {isOverdue && (
                    <span className="inline-block mt-0.5 text-sm font-bold text-[#9B1C1C]">
                      Quá hạn ({note.due_date!.split('-').reverse().join('/')})
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {data.memories_last_year && data.memories_last_year.length > 0 && (
        <section className="space-y-3 rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[#9B1C1C]">
            <Sparkles className="h-6 w-6" />
            <span>Kỷ niệm ngày này năm trước</span>
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {data.memories_last_year.map((m) => (
              <div key={m.id} className="overflow-hidden rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC]">
                <img src={m.url} alt={m.caption || 'Kỷ niệm'} className="h-32 w-full object-cover" />
                <div className="p-2">
                  <p className="text-xs font-bold text-[#9B1C1C]">
                    {m.taken_on.split('-').reverse().join('/')}
                  </p>
                  {m.caption && <p className="line-clamp-2 text-sm text-[#3B2A1A]">{m.caption}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
