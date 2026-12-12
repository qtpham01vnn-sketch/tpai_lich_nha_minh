'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  BookOpen,
  Volume2,
  Square,
} from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { buildVanKhan } from '@/lib/van-khan';
import { MemoryAlbumSection } from '@/components/MemoryAlbumSection';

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
  assignee_member_id?: string | null;
  assignee_name?: string | null;
}

interface MemberItem {
  id: string;
  display_name: string;
}

function DipDetailInner({
  isBig,
  memberId,
  isAdmin,
}: {
  isBig: boolean;
  memberId: string;
  isAdmin: boolean;
}) {
  const params = useParams<{ id: string }>();
  const [occ, setOcc] = useState<OccDetail | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [assigneeId, setAssigneeId] = useState('');
  const [newTask, setNewTask] = useState('');
  const [showPrayer, setShowPrayer] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string>('');

  async function load() {
    const res = await fetch(`/api/occurrences/${params.id}`, { cache: 'no-store' });
    if (!res.ok) {
      setError('Không tìm thấy dịp này.');
      return;
    }
    const data = await res.json();
    setOcc(data.occurrence);
    setItems(data.checklist || []);
    setMembers(data.members || []);
  }

  useEffect(() => {
    if (params.id) load();
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = '';
      }
    };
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
      body: JSON.stringify({
        text: newTask.trim(),
        assignee_member_id: assigneeId || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setItems([...items, data.item]);
      setNewTask('');
      setAssigneeId('');
    }
  }

  async function changeAssignee(itemId: string, nextMemberId: string) {
    const memberObj = members.find((m) => m.id === nextMemberId) || null;
    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? {
              ...i,
              assignee_member_id: nextMemberId || null,
              assignee_name: memberObj ? memberObj.display_name : null,
            }
          : i
      )
    );
    await fetch(`/api/checklist/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignee_member_id: nextMemberId || null }),
    });
  }

  async function toggleSpeakPrayer(bodyText: string) {
    if (typeof window === 'undefined') return;
    if (speaking) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setSpeaking(false);
      return;
    }

    const voices = 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
    const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));

    if (viVoice) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(bodyText);
      utter.voice = viVoice;
      utter.lang = 'vi-VN';
      utter.rate = 0.92;
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utter);
      return;
    }

    // Máy chưa có gói giọng tiếng Việt (như Windows): dùng giọng Việt chuẩn từ /api/tts
    setSpeaking(true);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: bodyText }),
      });
      if (!res.ok) throw new Error('TTS failed');
      const blob = await res.blob();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => setSpeaking(false);
      await audio.play();
    } catch {
      setSpeaking(false);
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
          const prayer = isRitual
            ? buildVanKhan({
                kind: occ.kind,
                title: occ.title,
                lunarLabel: occ.lunar_label,
                solarDate: occ.solar_date,
                personName: occ.person_name,
                location: occ.location || occ.burial_place,
              })
            : null;
          return (
            <>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={toggleOccStatus}
                  className={`touch-btn flex-1 min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xl font-bold transition ${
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
                {prayer && (
                  <button
                    type="button"
                    onClick={() => setShowPrayer((v) => !v)}
                    className="touch-btn min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#9B1C1C] bg-[#FFF8EC] px-5 py-3 text-lg font-bold text-[#9B1C1C]"
                  >
                    <BookOpen className="h-5 w-5" />
                    <span>{showPrayer ? 'Ẩn văn khấn' : 'Xem bài văn khấn'}</span>
                  </button>
                )}
              </div>

              {prayer && showPrayer && (
                <div className="mt-4 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl font-bold text-[#9B1C1C]">{prayer.heading}</h3>
                    <button
                      type="button"
                      onClick={() => toggleSpeakPrayer(prayer.body)}
                      className="touch-btn inline-flex items-center gap-1.5 rounded-xl bg-[#9B1C1C] px-4 py-2 text-base font-bold text-[#FFF8EC]"
                    >
                      {speaking ? <Square className="h-4 w-4" /> : <Volume2 className="h-5 w-5" />}
                      <span>{speaking ? 'Dừng đọc' : 'Đọc to'}</span>
                    </button>
                  </div>
                  <p className="whitespace-pre-line text-lg leading-relaxed text-[#3B2A1A]">{prayer.body}</p>
                </div>
              )}
            </>
          );
        })()}
      </section>

      <section className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm">
        <h2 className="text-2xl font-bold text-[#3B2A1A] mb-3">Danh sách việc cần chuẩn bị</h2>

        <form onSubmit={addItem} className="mb-4 flex flex-col gap-2 sm:flex-row min-w-0">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Thêm việc mới..."
            aria-label="Thêm việc mới"
            className="min-h-[50px] min-w-0 flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-lg focus:border-[#9B1C1C] focus:outline-none"
          />
          <div className="flex gap-2">
            {members.length > 0 && (
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                aria-label="Phân công cho"
                className="min-h-[50px] rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base font-medium text-[#3B2A1A]"
              >
                <option value="">Cả nhà</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="submit"
              disabled={!newTask.trim()}
              className="touch-btn shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-[#9B1C1C] px-4 py-2 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
            >
              <Plus className="h-5 w-5" />
              <span>Thêm</span>
            </button>
          </div>
        </form>

        {items.length === 0 ? (
          <p className="text-lg text-[#6B5340]">Chưa có việc nào trong danh sách.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className={`w-full min-h-[56px] flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-3 transition ${
                  item.done ? 'opacity-70' : 'hover:bg-[#F7ECDA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item)}
                  className="touch-btn flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  {item.done ? (
                    <CheckCircle2 className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} mt-0.5 shrink-0 text-[#166534]`} />
                  ) : (
                    <Circle className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} mt-0.5 shrink-0 text-[#9B1C1C]`} />
                  )}
                  <div className="min-w-0">
                    <p className={`text-xl font-medium ${item.done ? 'line-through text-[#6B5340]' : 'text-[#3B2A1A]'}`}>
                      {item.text}
                    </p>
                    <div className="mt-0.5 flex flex-wrap gap-2 text-sm text-[#6B5340]">
                      {item.assignee_name && (
                        <span className="rounded-full bg-[#F7ECDA] px-2.5 py-0.5 font-semibold text-[#9B1C1C]">
                          Phụ trách: {item.assignee_name}
                        </span>
                      )}
                      {item.done && item.done_by_name && (
                        <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-semibold text-[#166534]">
                          {item.done_by_name} đã xong
                        </span>
                      )}
                    </div>
                    {item.note && <p className="text-base text-[#6B5340]">Ghi chú: {item.note}</p>}
                  </div>
                </button>
                {members.length > 0 && (
                  <select
                    value={item.assignee_member_id || ''}
                    onChange={(e) => changeAssignee(item.id, e.target.value)}
                    aria-label={`Phân công cho việc ${item.text}`}
                    className="min-h-[40px] rounded-xl border border-[#E6D5BE] bg-white px-2.5 text-sm font-semibold text-[#3B2A1A]"
                  >
                    <option value="">Cả nhà</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.display_name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <MemoryAlbumSection
        takenOn={occ.solar_date}
        defaultCaption={occ.title}
        lunarLabel={occ.lunar_label}
        currentMemberId={memberId}
        isAdmin={isAdmin}
      />
    </div>
  );
}

export default function DipDetailPage() {
  return (
    <AuthGuard>
      {({ member }) => (
        <DipDetailInner
          isBig={member.big_text}
          memberId={member.id}
          isAdmin={member.role === 'admin'}
        />
      )}
    </AuthGuard>
  );
}
