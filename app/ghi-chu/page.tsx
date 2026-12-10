'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Mic, LogOut } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { VnDateInput } from '@/components/VnDateInput';

interface NoteItem {
  id: string;
  text: string;
  due_date: string | null;
  done: boolean;
}

function GhiChuInner({ isBig }: { isBig: boolean }) {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [text, setText] = useState('');
  const [dueDate, setDueDate] = useState('');

  async function load() {
    const res = await fetch('/api/ghi-chu', { cache: 'no-store' });
    const data = await res.json();
    setNotes(data.notes || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await fetch('/api/ghi-chu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim(), due_date: dueDate || null }),
    });
    const data = await res.json();
    if (res.ok && data.note) {
      setNotes([data.note, ...notes]);
      setText('');
      setDueDate('');
    }
  }

  async function toggle(note: NoteItem) {
    setNotes(notes.map((n) => (n.id === note.id ? { ...n, done: !note.done } : n)));
    await fetch(`/api/ghi-chu/${note.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !note.done }),
    });
  }

  async function remove(id: string) {
    setNotes(notes.filter((n) => n.id !== id));
    await fetch(`/api/ghi-chu/${id}`, { method: 'DELETE' });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h1 className="text-2xl font-bold text-[#9B1C1C]">Ghi chú việc vặt</h1>
        <p className="mt-1 flex items-center gap-1.5 text-base text-[#6B5340]">
          <Mic className="h-4 w-4" />
          <span>Mẹo: Bấm biểu tượng micro trên bàn phím điện thoại để đọc nhanh khỏi gõ.</span>
        </p>

        <form onSubmit={addNote} className="mt-4 space-y-3">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Cần nhớ việc gì..."
            aria-label="Nội dung việc vặt"
            className="min-h-[54px] w-full rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-4 py-2 text-xl focus:border-[#9B1C1C] focus:outline-none"
          />
          <div className="space-y-3">
            <VnDateInput
              label="Ngày làm (không bắt buộc)"
              minYear={2025}
              maxYear={2035}
              value={dueDate}
              onChange={setDueDate}
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="touch-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC] disabled:opacity-50"
            >
              <Plus className="h-6 w-6" />
              <span>Thêm việc</span>
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-2.5">
        {notes.map((n) => (
          <div
            key={n.id}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-3"
          >
            <button
              type="button"
              onClick={() => toggle(n)}
              className="touch-btn flex flex-1 items-center gap-3 text-left"
            >
              {n.done ? (
                <CheckCircle2 className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} shrink-0 text-[#166534]`} />
              ) : (
                <Circle className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} shrink-0 text-[#9B1C1C]`} />
              )}
              <div>
                <p className={`text-xl font-medium ${n.done ? 'line-through text-[#6B5340]' : 'text-[#3B2A1A]'}`}>
                  {n.text}
                </p>
                {n.due_date && (
                  <p className="text-sm text-[#6B5340]">
                    Ngày: {n.due_date.split('-').reverse().join('/')}
                  </p>
                )}
              </div>
            </button>
            {!isBig && (
              <button
                type="button"
                onClick={() => remove(n.id)}
                className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] px-3 py-2 text-base font-medium text-[#9B1C1C] hover:bg-[#FEE2E2]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Xóa</span>
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="pt-4 flex justify-center">
        <button
          type="button"
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            window.location.href = '/';
          }}
          className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-5 py-2.5 text-lg font-semibold text-[#9B1C1C]"
        >
          <LogOut className="h-5 w-5" />
          <span>Đổi người dùng</span>
        </button>
      </div>
    </div>
  );
}

export default function GhiChuPage() {
  return <AuthGuard>{({ member }) => <GhiChuInner isBig={member.big_text} />}</AuthGuard>;
}
