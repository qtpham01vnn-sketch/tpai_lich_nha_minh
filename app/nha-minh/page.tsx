'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarHeart,
  CheckCircle2,
  Circle,
  Heart,
  MessageCircleHeart,
  Plus,
  Send,
  Trash2,
  Users,
  ChevronDown,
  ChevronUp,
  Cake,
} from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { parseNoteStyle, noteStyleClass } from '@/lib/note-style';

function relativeTimeVi(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
}

function NhaMinhInner({ memberId }: { memberId: string }) {
  const [data, setData] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(false);

  const [newSharedNote, setNewSharedNote] = useState('');
  const [showDoneNotes, setShowDoneNotes] = useState(false);

  const [postText, setPostText] = useState('');
  const [sendingPost, setSendingPost] = useState(false);

  async function loadAll() {
    const [r1, r2] = await Promise.all([
      fetch('/api/nha-minh', { cache: 'no-store' }),
      fetch('/api/bang-nhan', { cache: 'no-store' }),
    ]);
    if (r1.ok) setData(await r1.json());
    if (r2.ok) {
      const p = await r2.json();
      setPosts(p.posts || []);
      setHasMore(Boolean(p.hasMore));
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function addSharedNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newSharedNote.trim()) return;
    const res = await fetch('/api/ghi-chu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newSharedNote.trim(), visibility: 'ca_nha' }),
    });
    if (res.ok) {
      setNewSharedNote('');
      loadAll();
    }
  }

  async function toggleSharedNote(note: any) {
    await fetch(`/api/ghi-chu/${note.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !note.done }),
    });
    loadAll();
  }

  async function sendPost(e: React.FormEvent) {
    e.preventDefault();
    if (!postText.trim()) return;
    setSendingPost(true);
    try {
      const res = await fetch('/api/bang-nhan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: postText.trim() }),
      });
      if (res.ok) {
        setPostText('');
        loadAll();
      }
    } finally {
      setSendingPost(false);
    }
  }

  async function toggleHeart(postId: string) {
    await fetch(`/api/bang-nhan/${postId}`, { method: 'PATCH' });
    const r2 = await fetch('/api/bang-nhan', { cache: 'no-store' });
    if (r2.ok) {
      const p = await r2.json();
      setPosts(p.posts || []);
      setHasMore(Boolean(p.hasMore));
    }
  }

  async function deletePost(postId: string) {
    await fetch(`/api/bang-nhan/${postId}`, { method: 'DELETE' });
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  async function loadMorePosts() {
    if (posts.length === 0) return;
    const lastCreatedAt = posts[posts.length - 1].created_at;
    const res = await fetch(`/api/bang-nhan?before=${encodeURIComponent(lastCreatedAt)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const p = await res.json();
      setPosts((prev) => [...prev, ...(p.posts || [])]);
      setHasMore(Boolean(p.hasMore));
    }
  }

  if (!data) {
    return <div className="p-6 text-center text-xl">Đang mở trang Nhà mình...</div>;
  }

  const pendingNotes = (data.shared_notes || []).filter((n: any) => !n.done);
  const doneNotes = (data.shared_notes || []).filter((n: any) => n.done);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#9B1C1C]">Nhà mình (Trang chung cả nhà)</h1>
        <p className="text-base text-[#6B5340]">
          Mọi người trong gia đình đều xem và nhắn cho nhau ở đây.
        </p>
      </div>

      {/* 1. Bảng nhắn gia đình */}
      <section className="space-y-3 rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#9B1C1C]">
          <MessageCircleHeart className="h-6 w-6" />
          <span>Bảng nhắn gia đình</span>
        </h2>

        <form onSubmit={sendPost} className="space-y-2">
          <textarea
            rows={2}
            maxLength={500}
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            placeholder="Nhắn cho cả nhà (tối đa 500 chữ)..."
            aria-label="Lời nhắn cho cả nhà"
            className="w-full rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] p-3 text-lg focus:border-[#9B1C1C] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-[#6B5340]">{postText.length}/500</span>
            <button
              type="submit"
              disabled={sendingPost || !postText.trim()}
              className="touch-btn inline-flex items-center gap-1.5 rounded-2xl bg-[#9B1C1C] px-5 py-2 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
              <span>Gửi</span>
            </button>
          </div>
        </form>

        <div className="space-y-2.5 pt-2">
          {posts.length === 0 ? (
            <p className="text-base text-[#6B5340]">Chưa có lời nhắn nào. Mình mở đầu một câu ấm áp nhé!</p>
          ) : (
            posts.map((p) => (
              <div key={p.id} className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: p.author_color }}
                    />
                    <span className="font-bold text-lg text-[#3B2A1A]">{p.author_name}</span>
                  </div>
                  <span className="text-sm text-[#6B5340]">{relativeTimeVi(p.created_at)}</span>
                </div>

                <p className="text-lg whitespace-pre-line break-words text-[#3B2A1A]">{p.text}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleHeart(p.id)}
                      className={`touch-btn inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-base font-semibold ${
                        p.liked_by_me
                          ? 'border-[#9B1C1C] bg-[#FEE2E2] text-[#9B1C1C]'
                          : 'border-[#E6D5BE] bg-white text-[#6B5340]'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${p.liked_by_me ? 'fill-[#9B1C1C]' : ''}`} />
                      <span>Tim ({p.heart_names?.length || 0})</span>
                    </button>
                    {p.heart_names?.length > 0 && (
                      <span className="text-sm text-[#6B5340]">
                        {p.heart_names.join(', ')} đã tim
                      </span>
                    )}
                  </div>

                  {p.member_id === memberId && (
                    <button
                      type="button"
                      onClick={() => deletePost(p.id)}
                      className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-white px-3 py-1.5 text-sm font-semibold text-[#9B1C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Xóa</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          {hasMore && (
            <button
              type="button"
              onClick={loadMorePosts}
              className="touch-btn w-full rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] py-2.5 text-base font-semibold text-[#3B2A1A]"
            >
              Xem cũ hơn
            </button>
          )}
        </div>
      </section>

      {/* 2. Dịp chung 30 ngày tới */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#3B2A1A]">
          <CalendarHeart className="h-6 w-6 text-[#9B1C1C]" />
          <span>Dịp chung 30 ngày tới ({data.upcoming?.length || 0})</span>
        </h2>

        {data.upcoming?.length === 0 ? (
          <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 text-lg text-[#6B5340]">
            30 ngày tới chưa có dịp chung nào.
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.upcoming.map((occ: any) => (
              <Link
                key={occ.id}
                href={`/dip/${occ.id}`}
                className="block rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 hover:bg-[#F7ECDA]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-lg text-[#9B1C1C]">{occ.title}</span>
                  <span className="rounded-full bg-[#F7ECDA] px-3 py-0.5 text-sm font-bold text-[#3B2A1A]">
                    {occ.days_left === 0 ? 'Hôm nay' : occ.days_left === 1 ? 'Ngày mai' : `Còn ${occ.days_left} ngày`}
                  </span>
                </div>
                <p className="text-base text-[#6B5340]">
                  {occ.solar_date.split('-').reverse().join('/')} · {occ.lunar_label}
                  {occ.location ? ` · Nơi làm: ${occ.location}` : ''}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Việc chung cả nhà */}
      <section className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5">
        <h2 className="text-xl font-bold text-[#3B2A1A]">Việc chung cả nhà</h2>

        <form onSubmit={addSharedNote} className="flex gap-2 min-w-0">
          <input
            type="text"
            value={newSharedNote}
            onChange={(e) => setNewSharedNote(e.target.value)}
            placeholder="Thêm việc chung cả nhà..."
            aria-label="Thêm việc chung cả nhà"
            className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 text-lg"
          />
          <button
            type="submit"
            disabled={!newSharedNote.trim()}
            className="touch-btn shrink-0 inline-flex items-center gap-1 rounded-2xl bg-[#9B1C1C] px-4 py-2 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
          >
            <Plus className="h-5 w-5" />
            <span>Thêm</span>
          </button>
        </form>

        <div className="space-y-2">
          {pendingNotes.map((n: any) => {
            const parsed = parseNoteStyle(n.text);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => toggleSharedNote(n)}
                className="touch-btn w-full flex items-center gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-3 text-left"
              >
                <Circle className="h-6 w-6 shrink-0 text-[#9B1C1C]" />
                <div className="min-w-0 flex-1">
                  <p
                    style={{ color: parsed.color }}
                    className={`text-lg break-words ${noteStyleClass(parsed.fontStyle)}`}
                  >
                    {parsed.text}
                  </p>
                  {n.due_date && (
                    <p className="text-sm text-[#6B5340]">
                      Hạn: {n.due_date.split('-').reverse().join('/')}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {doneNotes.length > 0 && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowDoneNotes(!showDoneNotes)}
              className="inline-flex items-center gap-1.5 text-base font-semibold text-[#6B5340]"
            >
              {showDoneNotes ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              <span>Đã xong 7 ngày gần đây ({doneNotes.length})</span>
            </button>
            {showDoneNotes && (
              <div className="mt-2 space-y-2">
                {doneNotes.map((n: any) => {
                  const parsed = parseNoteStyle(n.text);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => toggleSharedNote(n)}
                      className="touch-btn w-full flex items-center gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-2.5 text-left opacity-70"
                    >
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-[#166534]" />
                      <span className="text-lg line-through">{parsed.text}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Thành viên & Sinh nhật sắp tới */}
      <section className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#3B2A1A]">
          <Users className="h-6 w-6 text-[#9B1C1C]" />
          <span>Thành viên trong nhà</span>
        </h2>

        <div className="flex flex-wrap gap-2">
          {(data.members || []).map((m: any) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-2 rounded-full border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-1.5 text-base font-semibold"
            >
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: m.color || '#92400E' }} />
              <span>{m.display_name}</span>
            </span>
          ))}
        </div>

        {data.birthdays?.length > 0 && (
          <div className="border-t border-[#E6D5BE] pt-3 space-y-1.5">
            <p className="flex items-center gap-1.5 font-bold text-base text-[#C2410C]">
              <Cake className="h-5 w-5" />
              <span>Sinh nhật người trong nhà sắp tới</span>
            </p>
            {data.birthdays.slice(0, 4).map((b: any, i: number) => (
              <p key={i} className="text-base text-[#3B2A1A]">
                {b.title}: {b.solar_date.split('-').reverse().join('/')} ({b.lunar_label})
              </p>
            ))}
          </div>
        )}
      </section>

      {/* 5. Lối tắt sang Kho Ảnh kỷ niệm & Video */}
      <Link
        href="/ky-niem"
        className="touch-btn flex items-center justify-between rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 hover:bg-[#F7ECDA]"
      >
        <div>
          <h2 className="text-xl font-bold text-[#9B1C1C]">Kho Ảnh kỷ niệm & Ghép Video Nhà mình</h2>
          <p className="text-base text-[#6B5340]">Lưu ảnh theo từng ngày và ghép thành video có nhạc.</p>
        </div>
        <span className="rounded-2xl bg-[#9B1C1C] px-4 py-2 text-base font-bold text-[#FFF8EC]">Mở</span>
      </Link>
    </div>
  );
}

export default function NhaMinhPage() {
  return <AuthGuard>{({ member }) => <NhaMinhInner memberId={member.id} />}</AuthGuard>;
}
