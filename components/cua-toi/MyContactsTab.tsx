'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  Copy,
  Check,
  Cake,
  MessageSquareHeart,
  Lock,
  Users,
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react';
import { solarToLunar, lunarToSolar } from '@/lib/amlich.mjs';

function formatBirthConversion(
  cal: 'duong' | 'am' | null,
  day: number | null | undefined,
  month: number | null | undefined,
  year: number | null | undefined
): string | null {
  if (!day || !month || day < 1 || day > 31 || month < 1 || month > 12) return null;
  const currentYear = new Date().getFullYear();
  const hasValidYear = Boolean(year && year >= 1900 && year <= 2100);
  const targetYear = hasValidYear ? Number(year) : currentYear;
  try {
    if (cal === 'am') {
      const s = lunarToSolar(day, month, targetYear, false);
      if (!s) return null;
      return hasValidYear
        ? `Dương lịch ngày sinh: ${s.day}/${s.month}/${s.year}`
        : `Dương lịch năm ${targetYear}: ${s.day}/${s.month}`;
    }
    const l = solarToLunar(day, month, targetYear);
    if (!l) return null;
    const leapTxt = l.leap ? ' nhuận' : '';
    return hasValidYear
      ? `Âm lịch ngày sinh: ${l.day}/${l.month}${leapTxt}/${l.year}`
      : `Âm lịch năm ${targetYear}: ${l.day}/${l.month}${leapTxt}`;
  } catch {
    return null;
  }
}

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface Contact {
  id: string;
  owner_member_id?: string;
  display_name: string;
  visibility: 'rieng' | 'ca_nha';
  birth_calendar: 'am' | 'duong' | null;
  birth_day: number | null;
  birth_month: number | null;
  birth_year: number | null;
  notes: string | null;
  tags: Tag[];
}

const WISH_TEMPLATES: Record<string, string[]> = {
  'Bạn bè': [
    'Chúc mừng sinh nhật {ten}! Chúc bạn tuổi mới thật nhiều sức khỏe, niềm vui và mọi sự hanh thông nhé!',
    'Sinh nhật vui vẻ nha {ten}! Cuối tuần rảnh làm một ly cà phê ôn chuyện xưa nhé.',
  ],
  'Đồng nghiệp': [
    'Chúc mừng sinh nhật {ten}! Chúc anh/chị luôn mạnh khỏe, công việc thuận lợi và gia đình hạnh phúc.',
    'Happy Birthday {ten}! Chúc tuổi mới nhiều năng lượng và thành công mới nhé.',
  ],
  'Học viên': [
    'Thầy chúc mừng sinh nhật {ten}! Chúc em luôn giữ vững tinh thần học hỏi, sức khỏe dồi dào và gặt hái nhiều thành công mới.',
    'Chúc {ten} sinh nhật thật vui và ấm áp bên gia đình. Chúc em tuổi mới nhiều bước tiến mới nhé!',
  ],
  'Người lớn tuổi': [
    'Kính chúc {ten} sinh nhật thật nhiều sức khỏe, bình an và luôn vui vầy bên con cháu.',
    'Nhân ngày sinh nhật, con/em kính chúc {ten} luôn mạnh khỏe, sống lâu trăm tuổi và an khang.',
  ],
};

export function MyContactsTab() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [currentMemberId, setCurrentMemberId] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [birthCal, setBirthCal] = useState<'duong' | 'am'>('duong');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [visibility, setVisibility] = useState<'rieng' | 'ca_nha'>('rieng');
  const [notes, setNotes] = useState('');
  const [chosenTagIds, setChosenTagIds] = useState<string[]>([]);
  const [newTagName, setNewTagName] = useState('');

  const [wishTarget, setWishTarget] = useState<Contact | null>(null);
  const [wishGroup, setWishGroup] = useState<string>('Bạn bè');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function load(tagId = selectedTag, q = search) {
    const params = new URLSearchParams();
    if (tagId) params.set('tagId', tagId);
    if (q.trim()) params.set('q', q.trim());
    const res = await fetch(`/api/nguoi-quen?${params.toString()}`, { cache: 'no-store' });
    const data = await res.json();
    setContacts(data.contacts || []);
    setTags(data.tags || []);
    if (data.current_member_id) setCurrentMemberId(data.current_member_id);
  }

  useEffect(() => {
    load();
  }, [selectedTag]);

  async function handleAddTag() {
    if (!newTagName.trim()) return;
    const res = await fetch('/api/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newTagName.trim() }),
    });
    const data = await res.json();
    if (res.ok && data.tag) {
      setTags((prev) => [...prev.filter((t) => t.id !== data.tag.id), data.tag]);
      setChosenTagIds((prev) => [...prev, data.tag.id]);
      setNewTagName('');
    }
  }

  function resetForm() {
    setShowAdd(false);
    setEditingId(null);
    setDisplayName('');
    setBirthCal('duong');
    setBirthDay('');
    setBirthMonth('');
    setBirthYear('');
    setVisibility('rieng');
    setNotes('');
    setChosenTagIds([]);
  }

  function startEdit(c: Contact) {
    setEditingId(c.id);
    setDisplayName(c.display_name || '');
    setBirthCal(c.birth_calendar || 'duong');
    setBirthDay(c.birth_day ? String(c.birth_day) : '');
    setBirthMonth(c.birth_month ? String(c.birth_month) : '');
    setBirthYear(c.birth_year ? String(c.birth_year) : '');
    setVisibility(c.visibility || 'rieng');
    setNotes(c.notes || '');
    setChosenTagIds((c.tags || []).map((t) => t.id));
    setShowAdd(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function handleSubmitContact(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim() || saving) return;
    setSaving(true);
    try {
      const payload = {
        display_name: displayName.trim(),
        birth_calendar: birthDay && birthMonth ? birthCal : null,
        birth_day: birthDay ? Number(birthDay) : null,
        birth_month: birthMonth ? Number(birthMonth) : null,
        birth_year: birthYear ? Number(birthYear) : null,
        visibility,
        notes: notes.trim() || null,
        tag_ids: chosenTagIds,
      };
      const res = await fetch(editingId ? `/api/nguoi-quen/${editingId}` : '/api/nguoi-quen', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        resetForm();
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteContact(c: Contact) {
    if (!window.confirm(`Xóa người quen "${c.display_name}"? Sinh nhật của người này trên lịch cũng sẽ được xóa.`)) {
      return;
    }
    const res = await fetch(`/api/nguoi-quen/${c.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingId === c.id) resetForm();
      load();
    }
  }

  const currentSolarMonth = new Date().getMonth() + 1;
  const birthdayThisMonth = contacts.filter(
    (c) => c.birth_calendar === 'duong' && c.birth_month === currentSolarMonth
  );

  function copyWish(text: string, idx: number) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base text-[#6B5340]">Sổ bạn bè, đồng nghiệp, người quen.</p>
        <button
          type="button"
          onClick={() => {
            if (showAdd) {
              resetForm();
            } else {
              setEditingId(null);
              setShowAdd(true);
            }
          }}
          className="touch-btn inline-flex items-center gap-2 rounded-2xl bg-[#9B1C1C] px-4 py-2 text-lg font-bold text-[#FFF8EC]"
        >
          <UserPlus className="h-5 w-5" />
          <span>{showAdd ? 'Đóng lại' : 'Thêm người quen'}</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmitContact}
          className="space-y-4 rounded-3xl border-2 border-[#9B1C1C] bg-[#FFFDF8] p-5"
        >
          <h3 className="text-xl font-bold">
            {editingId ? 'Sửa thông tin người quen' : 'Thêm người quen mới'}
          </h3>

          <div>
            <label className="block text-base font-semibold mb-1">Tên, cách gọi</label>
            <input
              type="text"
              required
              placeholder="Ví dụ: Anh Hùng KCS"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-lg"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-sm font-semibold mb-1">Lịch sinh</label>
              <select
                value={birthCal}
                onChange={(e) => setBirthCal(e.target.value as 'duong' | 'am')}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-lg"
              >
                <option value="duong">Dương lịch</option>
                <option value="am">Âm lịch</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Ngày</label>
              <input
                type="number"
                min={1}
                max={31}
                placeholder="14"
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Tháng</label>
              <input
                type="number"
                min={1}
                max={12}
                placeholder="12"
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Năm (không bắt buộc)</label>
              <input
                type="number"
                min={1920}
                max={2026}
                placeholder="1980"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-lg"
              />
            </div>
          </div>

          {(() => {
            const conv = formatBirthConversion(
              birthCal,
              birthDay ? Number(birthDay) : null,
              birthMonth ? Number(birthMonth) : null,
              birthYear ? Number(birthYear) : null
            );
            return conv ? (
              <div className="rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base font-semibold text-[#9B1C1C]">
                {conv}
              </div>
            ) : null;
          })()}

          <div>
            <label className="block text-base font-semibold mb-1">Nhãn</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((t) => {
                const picked = chosenTagIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setChosenTagIds((prev) =>
                        picked ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                      )
                    }
                    className={`rounded-full px-3 py-1.5 text-base font-semibold border transition ${
                      picked
                        ? 'bg-[#9B1C1C] text-[#FFF8EC] border-[#9B1C1C]'
                        : 'bg-[#FFF8EC] text-[#3B2A1A] border-[#E6D5BE]'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 min-w-0">
              <input
                type="text"
                placeholder="Thêm nhãn mới..."
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-base"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-[#F7ECDA] px-3 py-2 text-base font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo nhãn</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-base font-semibold mb-1">Ai thấy?</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setVisibility('rieng')}
                className={`touch-btn flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-base font-semibold ${
                  visibility === 'rieng'
                    ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C]'
                    : 'border-[#E6D5BE] bg-[#FFF8EC]'
                }`}
              >
                <Lock className="h-4 w-4" />
                <span>Chỉ mình tôi</span>
              </button>
              <button
                type="button"
                onClick={() => setVisibility('ca_nha')}
                className={`touch-btn flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-base font-semibold ${
                  visibility === 'ca_nha'
                    ? 'border-[#9B1C1C] bg-[#F7ECDA] text-[#9B1C1C]'
                    : 'border-[#E6D5BE] bg-[#FFF8EC]'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Cả nhà thấy</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-base font-semibold mb-1">Ghi chú</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-lg"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="touch-btn flex-1 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC] disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Lưu người quen'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="touch-btn rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-5 py-3 text-lg font-semibold text-[#6B5340]"
              >
                Hủy
              </button>
            )}
          </div>
        </form>
      )}

      <div className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(selectedTag, search);
          }}
          className="flex gap-2 min-w-0"
        >
          <input
            type="text"
            placeholder="Tìm theo tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 text-lg"
          />
          <button
            type="submit"
            className="touch-btn shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-[#3B2A1A] px-4 py-2 text-lg font-semibold text-[#FFF8EC]"
          >
            <Search className="h-5 w-5" />
            <span>Tìm</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedTag('')}
            className={`rounded-full px-3.5 py-1.5 text-base font-semibold border ${
              selectedTag === ''
                ? 'bg-[#3B2A1A] text-[#FFF8EC] border-[#3B2A1A]'
                : 'bg-[#FFF8EC] text-[#3B2A1A] border-[#E6D5BE]'
            }`}
          >
            Tất cả
          </button>
          {tags.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTag(t.id)}
              className={`rounded-full px-3.5 py-1.5 text-base font-semibold border ${
                selectedTag === t.id
                  ? 'text-[#FFF8EC]'
                  : 'bg-[#FFF8EC] text-[#3B2A1A] border-[#E6D5BE]'
              }`}
              style={
                selectedTag === t.id
                  ? { backgroundColor: t.color || '#9B1C1C', borderColor: t.color || '#9B1C1C' }
                  : undefined
              }
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {birthdayThisMonth.length > 0 && (
        <section className="rounded-3xl border-2 border-[#C2410C] bg-[#FFFDF8] p-4">
          <h3 className="flex items-center gap-2 text-xl font-bold text-[#C2410C]">
            <Cake className="h-6 w-6" />
            <span>Sinh nhật dương tháng {currentSolarMonth}</span>
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {birthdayThisMonth.map((c) => (
              <span
                key={c.id}
                className="rounded-xl bg-[#F7ECDA] px-3 py-1.5 text-base font-semibold text-[#3B2A1A]"
              >
                {c.display_name} ({c.birth_day}/{c.birth_month})
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-3">
        {contacts.length === 0 ? (
          <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-6 text-center text-lg text-[#6B5340]">
            Chưa có người quen nào trong mục này.
          </div>
        ) : (
          contacts.map((c) => {
            const currentYear = new Date().getFullYear();
            const age = c.birth_year ? currentYear - c.birth_year : null;
            return (
              <div key={c.id} className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold text-[#3B2A1A]">{c.display_name}</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F7ECDA] px-2.5 py-0.5 text-xs font-semibold text-[#6B5340]">
                        {c.visibility === 'rieng' ? (
                          <>
                            <Lock className="h-3 w-3" /> Riêng
                          </>
                        ) : (
                          <>
                            <Users className="h-3 w-3" /> Cả nhà
                          </>
                        )}
                      </span>
                    </div>
                    {c.birth_day && c.birth_month && (
                      <>
                        <p className="mt-1 text-base text-[#3B2A1A]">
                          Sinh nhật: {c.birth_day}/{c.birth_month}
                          {c.birth_year ? `/${c.birth_year} (${age} tuổi)` : ''} (
                          {c.birth_calendar === 'am' ? 'Âm lịch' : 'Dương lịch'})
                        </p>
                        {(() => {
                          const conv = formatBirthConversion(
                            c.birth_calendar,
                            c.birth_day,
                            c.birth_month,
                            c.birth_year
                          );
                          return conv ? (
                            <p className="text-sm font-medium text-[#9B1C1C]">{conv}</p>
                          ) : null;
                        })()}
                      </>
                    )}
                    {c.notes && <p className="mt-1 text-base text-[#6B5340]">Ghi chú: {c.notes}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWishTarget(c);
                        const firstTag = c.tags?.[0]?.name;
                        if (firstTag && WISH_TEMPLATES[firstTag]) setWishGroup(firstTag);
                      }}
                      className="touch-btn inline-flex items-center gap-1.5 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base font-semibold text-[#9B1C1C]"
                    >
                      <MessageSquareHeart className="h-5 w-5" />
                      <span>Soạn lời chúc</span>
                    </button>
                    {(!currentMemberId || !c.owner_member_id || c.owner_member_id === currentMemberId) && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="touch-btn inline-flex items-center gap-1 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base font-semibold text-[#3B2A1A]"
                        >
                          <Pencil className="h-4 w-4" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(c)}
                          className="touch-btn inline-flex items-center gap-1 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base font-semibold text-[#9B1C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Xóa</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {wishTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-xl">
            <h3 className="text-2xl font-bold text-[#9B1C1C]">Lời chúc gửi {wishTarget.display_name}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.keys(WISH_TEMPLATES).map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setWishGroup(grp)}
                  className={`rounded-full px-3 py-1 text-base font-semibold border ${
                    wishGroup === grp
                      ? 'bg-[#9B1C1C] text-[#FFF8EC] border-[#9B1C1C]'
                      : 'bg-[#FFF8EC] text-[#3B2A1A] border-[#E6D5BE]'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-3">
              {WISH_TEMPLATES[wishGroup].map((tpl, idx) => {
                const msg = tpl.replaceAll('{ten}', wishTarget.display_name);
                return (
                  <div key={idx} className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3">
                    <p className="text-lg text-[#3B2A1A]">{msg}</p>
                    <button
                      type="button"
                      onClick={() => copyWish(msg, idx)}
                      className="touch-btn mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-4 py-2 text-base font-semibold text-[#FFF8EC]"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Đã chép! Dán vào Zalo nhé</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Chép câu này</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setWishTarget(null)}
              className="touch-btn mt-4 w-full rounded-2xl border border-[#E6D5BE] bg-white py-3 text-lg font-semibold"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
