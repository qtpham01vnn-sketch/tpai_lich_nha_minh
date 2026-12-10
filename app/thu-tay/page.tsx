'use client';

import React, { useEffect, useState } from 'react';
import { Mail, Send, CheckCircle2, Clock } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { VnDateInput } from '@/components/VnDateInput';

interface Letter {
  id: string;
  title: string | null;
  content: string;
  show_on: string | null;
  event_title: string | null;
  to_name: string;
  opened_at: string | null;
}

function ThuTayInner() {
  const [letters, setLetters] = useState<Letter[]>([]);
  const [members, setMembers] = useState<Array<{ id: string; display_name: string }>>([]);
  const [events, setEvents] = useState<Array<{ id: string; title: string }>>([]);

  const [toMemberId, setToMemberId] = useState('');
  const [mode, setMode] = useState<'date' | 'event'>('date');
  const [showOn, setShowOn] = useState('');
  const [eventId, setEventId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    const res = await fetch('/api/thu-tay', { cache: 'no-store' });
    const data = await res.json();
    setLetters(data.letters || []);
    setMembers(data.members || []);
    setEvents(data.events || []);
    if (!toMemberId && data.members?.length > 0) {
      const me = data.members.find((m: any) => m.display_name === 'Mẹ') || data.members[0];
      setToMemberId(me.id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/thu-tay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to_member_id: toMemberId,
        show_on: mode === 'date' ? showOn : null,
        event_id: mode === 'event' ? eventId : null,
        title: title.trim() || null,
        content: content.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTitle('');
      setContent('');
      setMsg('Đã lưu thư tay. Đến ngày hẹn, người nhận mở app sẽ thấy ngay.');
      load();
    } else {
      setMsg(data.error || 'Chưa lưu được thư.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#9B1C1C]">
          <Mail className="h-6 w-6" />
          <span>Viết thư tay hẹn ngày</span>
        </h1>
        <p className="mt-1 text-base text-[#6B5340]">
          Thư chỉ hiện ở màn hình Hôm nay của đúng người nhận vào đúng ngày hẹn.
        </p>

        {msg && (
          <div className="mt-3 rounded-2xl border border-[#166534] bg-[#DCFCE7] px-4 py-2 text-base font-semibold text-[#166534]">
            {msg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-base font-semibold mb-1">Gửi tới</label>
            <select
              value={toMemberId}
              onChange={(e) => setToMemberId(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.display_name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('date')}
              className={`touch-btn flex-1 rounded-xl border-2 px-3 py-2 text-base font-semibold ${
                mode === 'date'
                  ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C]'
                  : 'border-[#E6D5BE] bg-[#FFF8EC]'
              }`}
            >
              Chọn ngày dương cụ thể
            </button>
            <button
              type="button"
              onClick={() => setMode('event')}
              className={`touch-btn flex-1 rounded-xl border-2 px-3 py-2 text-base font-semibold ${
                mode === 'event'
                  ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C]'
                  : 'border-[#E6D5BE] bg-[#FFF8EC]'
              }`}
            >
              Gắn với một dịp
            </button>
          </div>

          {mode === 'date' ? (
            <VnDateInput
              label="Ngày hiện thư (Ngày / Tháng / Năm)"
              required
              minYear={2026}
              maxYear={2040}
              value={showOn}
              onChange={setShowOn}
            />
          ) : (
            <div>
              <label className="block text-base font-semibold mb-1">Chọn dịp</label>
              <select
                required
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              >
                <option value="">-- Chọn sự kiện --</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-base font-semibold mb-1">Tiêu đề (không bắt buộc)</label>
            <input
              type="text"
              placeholder="Ví dụ: Gửi em ngày đầu dùng app"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            />
          </div>

          <div>
            <label className="block text-base font-semibold mb-1">Lời nhắn</label>
            <textarea
              required
              rows={4}
              placeholder="Viết vài dòng ấm áp..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 text-lg"
            />
          </div>

          <button
            type="submit"
            className="touch-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC]"
          >
            <Send className="h-5 w-5" />
            <span>Cất thư chờ đến ngày</span>
          </button>
        </form>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#3B2A1A]">Thư đã viết ({letters.length})</h2>
        {letters.map((l) => (
          <div key={l.id} className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-lg font-bold text-[#9B1C1C]">Gửi {l.to_name}</span>
              {l.opened_at ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-1 text-sm font-semibold text-[#166534]">
                  <CheckCircle2 className="h-4 w-4" />
                  Đã mở xem
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 text-sm font-semibold text-[#78350F]">
                  <Clock className="h-4 w-4" />
                  Chưa mở
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#6B5340]">
              {l.show_on ? `Ngày hiện: ${l.show_on.split('-').reverse().join('/')}` : `Dịp: ${l.event_title}`}
            </p>
            {l.title && <p className="mt-2 font-bold text-lg">{l.title}</p>}
            <p className="mt-1 text-lg whitespace-pre-line">{l.content}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

export default function ThuTayPage() {
  return <AuthGuard requireAdmin>{() => <ThuTayInner />}</AuthGuard>;
}
