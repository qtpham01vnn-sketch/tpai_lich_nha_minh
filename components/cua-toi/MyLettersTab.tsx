'use client';

import React, { useEffect, useState } from 'react';
import { Mail, Send, CheckCircle2, Clock, Trash2, MailOpen } from 'lucide-react';
import { VnDateInput } from '@/components/VnDateInput';

interface ReceivedLetter {
  id: string;
  title: string | null;
  content: string;
  from_name: string;
  delivered_on: string | null;
  opened_at: string | null;
}

interface SentLetter {
  id: string;
  title: string | null;
  content: string;
  show_on: string | null;
  event_title: string | null;
  to_name: string;
  opened_at: string | null;
  is_delivered: boolean;
}

export function MyLettersTab() {
  const [received, setReceived] = useState<ReceivedLetter[]>([]);
  const [sent, setSent] = useState<SentLetter[]>([]);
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
    setReceived(data.received || []);
    setSent(data.sent || []);
    setMembers(data.members || []);
    setEvents(data.events || []);
    if (!toMemberId && data.members?.length > 0) {
      setToMemberId(data.members[0].id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markOpened(id: string) {
    setReceived((prev) =>
      prev.map((l) => (l.id === id ? { ...l, opened_at: new Date().toISOString() } : l))
    );
    await fetch(`/api/thu-tay/${id}/open`, { method: 'POST' });
  }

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
      setShowOn('');
      setMsg('Đã cất thư. Đúng ngày hẹn người nhận sẽ thấy ngay.');
      load();
    } else {
      setMsg(data.error || 'Chưa lưu được thư.');
    }
  }

  async function deleteSent(id: string) {
    const res = await fetch(`/api/thu-tay/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  return (
    <div className="space-y-6">
      {/* 1. Hộp thư đã nhận */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#9B1C1C]">
          <MailOpen className="h-6 w-6" />
          <span>Thư đã nhận ({received.length})</span>
        </h2>
        {received.length === 0 ? (
          <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 text-lg text-[#6B5340]">
            Chưa có thư nào gửi tới bạn.
          </div>
        ) : (
          received.map((l) => (
            <div
              key={l.id}
              onClick={() => {
                if (!l.opened_at) markOpened(l.id);
              }}
              className={`rounded-3xl border-2 p-4 bg-[#FFFDF8] ${
                !l.opened_at ? 'border-[#C2410C]' : 'border-[#E6D5BE]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-bold text-[#9B1C1C]">Từ {l.from_name}</span>
                {!l.opened_at ? (
                  <button
                    type="button"
                    onClick={() => markOpened(l.id)}
                    className="rounded-full bg-[#C2410C] px-3 py-1 text-sm font-bold text-[#FFF8EC]"
                  >
                    Thư mới · Bấm để đánh dấu đã đọc
                  </button>
                ) : (
                  <span className="text-sm text-[#6B5340]">
                    {l.delivered_on ? l.delivered_on.split('-').reverse().join('/') : ''}
                  </span>
                )}
              </div>
              {l.title && <p className="mt-2 text-xl font-bold">{l.title}</p>}
              <p className="mt-1 whitespace-pre-line text-lg leading-relaxed">{l.content}</p>
            </div>
          ))
        )}
      </section>

      {/* 2. Viết thư mới cho người trong nhà */}
      <section className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#9B1C1C]">
          <Mail className="h-6 w-6" />
          <span>Viết thư tay hẹn ngày</span>
        </h2>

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
              placeholder="Ví dụ: Gửi Mẹ cuối tuần"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            />
          </div>

          <div>
            <label className="block text-base font-semibold mb-1">Lời nhắn</label>
            <textarea
              required
              rows={3}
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
      </section>

      {/* 3. Thư đã gửi */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#3B2A1A]">Thư đã gửi ({sent.length})</h2>
        {sent.map((l) => (
          <div key={l.id} className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-lg font-bold text-[#9B1C1C]">Gửi {l.to_name}</span>
              <div className="flex items-center gap-2">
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
                {!l.is_delivered && (
                  <button
                    type="button"
                    onClick={() => deleteSent(l.id)}
                    className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] px-2.5 py-1 text-sm font-semibold text-[#9B1C1C]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Xóa</span>
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-sm text-[#6B5340]">
              {l.show_on ? `Ngày hiện: ${l.show_on.split('-').reverse().join('/')}` : `Dịp: ${l.event_title}`}
            </p>
            {l.title && <p className="mt-1.5 font-bold text-lg">{l.title}</p>}
            <p className="mt-1 text-lg whitespace-pre-line">{l.content}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
