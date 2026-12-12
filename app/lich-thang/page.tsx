'use client';

import React, { useEffect, useState } from 'react';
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

function LichThangInner() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [days, setDays] = useState<DayCell[]>([]);
  const [selectedIso, setSelectedIso] = useState<string>('');
  const [memberId, setMemberId] = useState<string>('');
  const [memberColor, setMemberColor] = useState<string>('#BE185D');

  const [noteText, setNoteText] = useState('');
  const [noteColor, setNoteColor] = useState<string>('#3B2A1A');
  const [noteStyle, setNoteStyle] = useState<NoteFontStyle>('normal');
  const [noteVisibility, setNoteVisibility] = useState<'rieng' | 'ca_nha'>('rieng');
  const [saving, setSaving] = useState(false);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingColor, setEditingColor] = useState<string>('#3B2A1A');
  const [editingStyle, setEditingStyle] = useState<NoteFontStyle>('normal');

  async function loadMonth(keepIso?: string) {
    const res = await fetch(`/api/lich-thang?year=${year}&month=${month}`, { cache: 'no-store' });
    const d = await res.json();
    const list: DayCell[] = d.days || [];
    setDays(list);
    if (d.member_id) setMemberId(d.member_id);
    if (d.member_color) setMemberColor(d.member_color);

    const targetIso = keepIso || selectedIso || now.toISOString().slice(0, 10);
    const match = list.find((x) => x.iso === targetIso);
    setSelectedIso(match ? match.iso : list[0]?.iso || '');
  }

  useEffect(() => {
    loadMonth();
  }, [year, month]);

  const selected = days.find((d) => d.iso === selectedIso) || null;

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

      {/* Bố cục 2 cột trên máy tính (lịch bên trái, chi tiết + ghi chú ngày bên phải), xếp dọc trên điện thoại */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-2 sm:p-4">
          <div className="grid grid-cols-7 gap-1 text-center text-sm font-bold text-[#6B5340] pb-2">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="min-h-[60px] sm:min-h-[116px]" />
            ))}

            {days.map((d) => {
              const isSelected = selected?.iso === d.iso;
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedIso(d.iso)}
                  className={`min-h-[60px] sm:min-h-[116px] min-w-0 flex flex-col items-stretch justify-start rounded-xl sm:rounded-2xl border p-1 sm:p-1.5 text-left transition ${
                    isSelected
                      ? 'border-2 border-[#9B1C1C] bg-[#F7ECDA]'
                      : 'border-[#E6D5BE] bg-[#FFF8EC]/60 hover:bg-[#F7ECDA]/60'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-0.5 w-full">
                    <span className="text-sm sm:text-base font-bold text-[#3B2A1A] leading-none">
                      {d.day}
                    </span>
                    <span
                      className={`text-[10px] sm:text-xs font-medium leading-none ${
                        d.lunar_day === 1 || d.lunar_day === 15
                          ? 'text-[#9B1C1C] font-bold'
                          : 'text-[#6B5340]'
                      }`}
                    >
                      {d.lunar_short}
                    </span>
                  </div>

                  {/* Trên điện thoại (<640px): hiện chấm màu gọn, tránh chữ bị cắt rối mắt */}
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
                        style={{
                          backgroundColor: parseNoteStyle(n.text).color,
                        }}
                      />
                    ))}
                  </div>

                  {/* Trên máy tính / tablet (sm+): hiện ĐẦY ĐỦ tất cả dịp & ghi chú, xuống dòng tự nhiên */}
                  <div className="hidden sm:flex flex-col gap-1 mt-1.5 w-full min-w-0">
                    {d.occurrences.map((occ) => {
                      const dotColor =
                        occ.visibility === 'rieng' && occ.owner_member_id === memberId
                          ? memberColor
                          : occ.color || '#9B1C1C';
                      return (
                        <div
                          key={occ.id}
                          className="rounded px-1 py-0.5 text-[11px] font-semibold leading-snug break-words whitespace-normal bg-white/90 border border-[#E6D5BE]/60"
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
                          className={`rounded px-1 py-0.5 text-[11px] leading-snug break-words whitespace-normal bg-[#FFFDF8] border border-[#E6D5BE] ${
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
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#3B2A1A]" />
              <span>Ghi chú</span>
            </span>
          </div>
        </div>

        {/* Khung chi tiết & ghi chú ngày đang chọn */}
        {selected && (
          <section className="space-y-4 rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5 lg:sticky lg:top-28">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[#9B1C1C]">
                Ngày {selected.day}/{month}/{year} (Âm: {selected.lunar_day}/{selected.lunar_month}
                {selected.lunar_leap ? ' nhuận' : ''})
              </h2>
              <Link
                href={`/ky-niem?ngay=${selected.iso}${
                  selected.occurrences[0]?.title
                    ? `&ten=${encodeURIComponent(selected.occurrences[0].title)}`
                    : ''
                }`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#9B1C1C] bg-[#FFF8EC] px-3 py-1.5 text-sm font-bold text-[#9B1C1C] hover:bg-[#F7ECDA]"
              >
                <Camera className="h-4 w-4" />
                <span>Ảnh kỷ niệm ngày này</span>
              </Link>
            </div>

            {selected.occurrences.length > 0 && (
              <div className="space-y-2">
                {selected.occurrences.map((occ) => (
                  <Link
                    key={occ.id}
                    href={`/dip/${occ.id}`}
                    className="block rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3.5 hover:bg-[#F7ECDA]"
                  >
                    <p className="text-lg font-bold text-[#9B1C1C]">{occ.title}</p>
                    <p className="text-sm text-[#6B5340]">{occ.lunar_label}</p>
                  </Link>
                ))}
              </div>
            )}

            <div className="space-y-2.5 border-t border-[#E6D5BE] pt-3">
              <h3 className="text-lg font-bold text-[#3B2A1A]">
                Ghi chú ngày này ({selected.notes.length})
              </h3>

              {selected.notes.map((n) => {
                const isOwner = n.member_id === memberId;
                const isEditing = editingNoteId === n.id;
                const parsed = parseNoteStyle(n.text);

                return (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 space-y-2"
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="min-h-[46px] w-full rounded-xl border border-[#E6D5BE] bg-white px-3 text-lg"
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
                                  editingColor === c.id ? 'border-[#3B2A1A] scale-110' : 'border-white'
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
                                className={`rounded-lg border px-2.5 py-1 text-sm font-semibold ${
                                  editingStyle === st.id
                                    ? 'border-[#9B1C1C] bg-[#9B1C1C] text-white'
                                    : 'border-[#E6D5BE] bg-white'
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
                            className="touch-btn inline-flex items-center gap-1 rounded-xl bg-[#166534] px-4 py-2 text-base font-semibold text-white"
                          >
                            <Save className="h-4 w-4" />
                            <span>Lưu</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="touch-btn rounded-xl border border-[#E6D5BE] bg-white px-4 py-2 text-base font-semibold"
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
                            <CheckCircle2 className="h-6 w-6 mt-0.5 shrink-0 text-[#166534]" />
                          ) : (
                            <Circle className="h-6 w-6 mt-0.5 shrink-0 text-[#9B1C1C]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-lg break-words ${noteStyleClass(parsed.fontStyle)} ${
                                n.done ? 'line-through opacity-60' : ''
                              }`}
                              style={{ color: parsed.color }}
                            >
                              {parsed.text}
                            </p>
                            <p className="text-xs text-[#6B5340] inline-flex items-center gap-1">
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
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(n.id);
                                setEditingText(parsed.text);
                                setEditingColor(parsed.color);
                                setEditingStyle(parsed.fontStyle);
                              }}
                              className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#3B2A1A]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteNote(n.id)}
                              className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#9B1C1C]"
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

              {/* Form thêm ghi chú thẳng vào ngày kèm nút Micro thật */}
              <form onSubmit={handleSaveNote} className="space-y-3 pt-2 border-t border-[#E6D5BE]/70">
                <div className="flex gap-2 min-w-0">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Ghi chú ngày này..."
                    aria-label="Ghi chú ngày này"
                    style={{ color: noteColor }}
                    className={`min-h-[50px] min-w-0 flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-lg focus:border-[#9B1C1C] focus:outline-none ${noteStyleClass(noteStyle)}`}
                  />
                  <VoiceMicButton
                    onResult={(spoken) =>
                      setNoteText((prev) => (prev ? `${prev} ${spoken}` : spoken))
                    }
                  />
                </div>

                {/* Chọn màu chữ & kiểu chữ */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#6B5340] mr-1">Màu chữ:</span>
                    {NOTE_TEXT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        onClick={() => setNoteColor(c.id)}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          noteColor === c.id ? 'border-[#3B2A1A] scale-110' : 'border-white'
                        }`}
                        style={{ backgroundColor: c.id }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#6B5340] mr-1">Kiểu chữ:</span>
                    {NOTE_FONT_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setNoteStyle(st.id)}
                        className={`rounded-xl border px-2.5 py-1 text-sm font-semibold ${
                          noteStyle === st.id
                            ? 'border-[#9B1C1C] bg-[#9B1C1C] text-[#FFF8EC]'
                            : 'border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A]'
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
                      className={`touch-btn inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${
                        noteVisibility === 'rieng'
                          ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C]'
                          : 'border-[#E6D5BE] bg-[#FFF8EC]'
                      }`}
                    >
                      <Lock className="h-4 w-4" />
                      <span>Chỉ mình tôi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNoteVisibility('ca_nha')}
                      className={`touch-btn inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${
                        noteVisibility === 'ca_nha'
                          ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C]'
                          : 'border-[#E6D5BE] bg-[#FFF8EC]'
                      }`}
                    >
                      <Users className="h-4 w-4" />
                      <span>Cả nhà thấy</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={saving || !noteText.trim()}
                    className="touch-btn w-full sm:w-auto rounded-2xl bg-[#9B1C1C] px-5 py-2.5 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu ghi chú'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function LichThangPage() {
  return <AuthGuard>{() => <LichThangInner />}</AuthGuard>;
}
