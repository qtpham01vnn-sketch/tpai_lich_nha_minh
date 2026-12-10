'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Mic, Lock, Users } from 'lucide-react';
import { VnDateInput } from '@/components/VnDateInput';
import { parseNoteStyle, noteStyleClass } from '@/lib/note-style';
import { VoiceMicButton } from '@/components/VoiceMicButton';

interface NoteItem {
  id: string;
  text: string;
  due_date: string | null;
  done: boolean;
  visibility: 'rieng' | 'ca_nha';
  member_id: string | null;
}

export function MyNotesTab({ memberId, isBig }: { memberId: string; isBig: boolean }) {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [text, setText] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [shareFamily, setShareFamily] = useState(false);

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
      body: JSON.stringify({
        text: text.trim(),
        due_date: dueDate || null,
        visibility: shareFamily ? 'ca_nha' : 'rieng',
      }),
    });
    const data = await res.json();
    if (res.ok && data.note) {
      setNotes([data.note, ...notes]);
      setText('');
      setDueDate('');
      setShareFamily(false);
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
    <div className="space-y-4">
      <div className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h2 className="text-xl font-bold text-[#9B1C1C]">Thêm ghi chú việc vặt</h2>
        <p className="mt-1 flex items-center gap-1.5 text-base text-[#6B5340]">
          <Mic className="h-4 w-4" />
          <span>Mẹo: Bấm biểu tượng micro trên bàn phím điện thoại để đọc nhanh.</span>
        </p>

        <form onSubmit={addNote} className="mt-4 space-y-3">
          <div className="flex gap-2 min-w-0">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Cần nhớ việc gì..."
              aria-label="Nội dung việc vặt"
              className="min-h-[54px] min-w-0 flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-4 py-2 text-xl focus:border-[#9B1C1C] focus:outline-none"
            />
            <VoiceMicButton
              onResult={(spoken) =>
                setText((prev) => (prev ? `${prev} ${spoken}` : spoken))
              }
            />
          </div>

          <VnDateInput
            label="Ngày làm (không bắt buộc)"
            minYear={2025}
            maxYear={2035}
            value={dueDate}
            onChange={setDueDate}
          />

          <label className="flex items-center gap-2.5 text-lg">
            <input
              type="checkbox"
              checked={shareFamily}
              onChange={(e) => setShareFamily(e.target.checked)}
              className="h-5 w-5"
            />
            <span>Việc chung cả nhà (mặc định chỉ mình tôi thấy)</span>
          </label>

          <button
            type="submit"
            disabled={!text.trim()}
            className="touch-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC] disabled:opacity-50"
          >
            <Plus className="h-6 w-6" />
            <span>Thêm việc</span>
          </button>
        </form>
      </div>

      <div className="space-y-2.5">
        {notes.map((n) => {
          const isOwner = n.member_id === memberId;
          const parsed = parseNoteStyle(n.text);
          return (
            <div
              key={n.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-3"
            >
              <button
                type="button"
                onClick={() => toggle(n)}
                className="touch-btn flex flex-1 items-center gap-3 text-left min-w-0"
              >
                {n.done ? (
                  <CheckCircle2 className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} shrink-0 text-[#166534]`} />
                ) : (
                  <Circle className={`${isBig ? 'h-8 w-8' : 'h-7 w-7'} shrink-0 text-[#9B1C1C]`} />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    style={n.done ? undefined : { color: parsed.color }}
                    className={`text-xl break-words ${noteStyleClass(parsed.fontStyle)} ${n.done ? 'line-through text-[#6B5340]' : ''}`}
                  >
                    {parsed.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[#6B5340]">
                    {n.due_date && <span>Ngày: {n.due_date.split('-').reverse().join('/')}</span>}
                    <span className="inline-flex items-center gap-1">
                      {n.visibility === 'rieng' ? (
                        <>
                          <Lock className="h-3 w-3" /> Riêng
                        </>
                      ) : (
                        <>
                          <Users className="h-3 w-3" /> Chung cả nhà
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => remove(n.id)}
                  className="touch-btn shrink-0 inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] px-3 py-2 text-base font-medium text-[#9B1C1C] hover:bg-[#FEE2E2]"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Xóa</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
