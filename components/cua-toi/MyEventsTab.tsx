'use client';

import React, { useEffect, useState } from 'react';
import { CalendarPlus, Pencil, Trash2, Lock, Users } from 'lucide-react';
import { VnDateInput } from '@/components/VnDateInput';

interface MyEvent {
  id: string;
  title: string;
  kind: string;
  calendar: 'am' | 'duong';
  visibility: 'rieng' | 'ca_nha';
  lunar_day: number | null;
  lunar_month: number | null;
  solar_day: number | null;
  solar_month: number | null;
  repeat: 'nam' | 'thang' | 'mot_lan';
  one_time_date: string | null;
  preview_3y: Array<{ solar_date: string; lunar_label: string }>;
  past_date?: string | null;
}

const KIND_LABELS: Record<string, string> = {
  sinh_nhat: 'Sinh nhật',
  ky_niem: 'Kỷ niệm',
  viec_rieng: 'Việc lặp / Khác',
  cung_thang: 'Việc lặp hằng tháng',
};

export function MyEventsTab() {
  const [events, setEvents] = useState<MyEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('ky_niem');
  const [calendar, setCalendar] = useState<'am' | 'duong'>('duong');
  const [repeat, setRepeat] = useState<'nam' | 'thang' | 'mot_lan'>('nam');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [oneTimeDate, setOneTimeDate] = useState('');
  const [shareFamily, setShareFamily] = useState(false);

  async function load() {
    const res = await fetch('/api/su-kien?scope=mine', { cache: 'no-store' });
    const data = await res.json();
    setEvents(data.events || []);
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setKind('ky_niem');
    setCalendar('duong');
    setRepeat('nam');
    setDay('');
    setMonth('');
    setOneTimeDate('');
    setShareFamily(false);
  }

  function startEdit(ev: MyEvent) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setKind(ev.kind);
    setCalendar(ev.calendar === 'am' ? 'am' : 'duong');
    setRepeat(ev.repeat);
    setOneTimeDate(ev.one_time_date || '');
    setDay(String(ev.calendar === 'am' ? ev.lunar_day || '' : ev.solar_day || ''));
    setMonth(String(ev.calendar === 'am' ? ev.lunar_month || '' : ev.solar_month || ''));
    setShareFamily(ev.visibility === 'ca_nha');
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      scope: 'mine',
      title: title.trim(),
      kind,
      calendar: repeat === 'thang' ? 'am' : calendar,
      repeat,
      visibility: shareFamily ? 'ca_nha' : 'rieng',
      lunar_day: calendar === 'am' && repeat === 'nam' ? Number(day) : null,
      lunar_month: calendar === 'am' && repeat === 'nam' ? Number(month) : null,
      solar_day: calendar === 'duong' && repeat === 'nam' ? Number(day) : null,
      solar_month: calendar === 'duong' && repeat === 'nam' ? Number(month) : null,
      one_time_date: repeat === 'mot_lan' ? oneTimeDate : null,
    };

    const url = editingId ? `/api/su-kien/${editingId}` : '/api/su-kien';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowForm(false);
      resetForm();
      load();
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/su-kien/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base text-[#6B5340]">
          Ngày riêng của bạn (mặc định chỉ mình bạn thấy).
        </p>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="touch-btn inline-flex items-center gap-2 rounded-2xl bg-[#9B1C1C] px-4 py-2 text-lg font-bold text-[#FFF8EC]"
        >
          <CalendarPlus className="h-5 w-5" />
          <span>{showForm ? 'Đóng lại' : 'Thêm ngày riêng'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border-2 border-[#9B1C1C] bg-[#FFFDF8] p-5"
        >
          <h3 className="text-xl font-bold">{editingId ? 'Sửa ngày riêng' : 'Thêm ngày riêng'}</h3>

          <div>
            <label className="block text-base font-semibold mb-1">Tên dịp</label>
            <input
              type="text"
              required
              placeholder="Ví dụ: Sinh nhật chị Lan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Loại</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              >
                <option value="sinh_nhat">Sinh nhật</option>
                <option value="ky_niem">Kỷ niệm</option>
                <option value="viec_rieng">Việc lặp / Khác</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Lặp lại</label>
              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as 'nam' | 'thang' | 'mot_lan')}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              >
                <option value="nam">Hằng năm</option>
                <option value="thang">Hằng tháng (âm)</option>
                <option value="mot_lan">Một lần</option>
              </select>
            </div>
            {repeat !== 'thang' && (
              <div>
                <label className="block text-sm font-semibold mb-1">Lịch</label>
                <select
                  value={calendar}
                  onChange={(e) => setCalendar(e.target.value as 'am' | 'duong')}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
                >
                  <option value="duong">Dương lịch</option>
                  <option value="am">Âm lịch</option>
                </select>
              </div>
            )}
          </div>

          {repeat === 'mot_lan' ? (
            <VnDateInput
              label="Ngày (Ngày / Tháng / Năm dương)"
              required
              minYear={2025}
              maxYear={2045}
              value={oneTimeDate}
              onChange={setOneTimeDate}
            />
          ) : repeat === 'nam' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Ngày ({calendar === 'am' ? 'Âm' : 'Dương'})
                </label>
                <select
                  required
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg font-semibold"
                >
                  <option value="">Chọn ngày</option>
                  {Array.from({ length: calendar === 'am' ? 30 : 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={String(d)}>
                      Ngày {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Tháng ({calendar === 'am' ? 'Âm' : 'Dương'})
                </label>
                <select
                  required
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg font-semibold"
                >
                  <option value="">Chọn tháng</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={String(m)}>
                      Tháng {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          <label className="flex items-center gap-2.5 text-lg">
            <input
              type="checkbox"
              checked={shareFamily}
              onChange={(e) => setShareFamily(e.target.checked)}
              className="h-5 w-5"
            />
            <span>Cả nhà thấy (bỏ chọn = chỉ mình tôi thấy)</span>
          </label>

          <button
            type="submit"
            className="touch-btn w-full rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC]"
          >
            {editingId ? 'Lưu thay đổi' : 'Lưu ngày riêng'}
          </button>
        </form>
      )}

      {events.length === 0 ? (
        <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 text-center text-lg text-[#6B5340]">
          Bạn chưa thêm ngày riêng nào.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <div key={ev.id} className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#F7ECDA] px-3 py-0.5 text-sm font-bold text-[#9B1C1C]">
                      {KIND_LABELS[ev.kind] || ev.kind}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8EC] border border-[#E6D5BE] px-2.5 py-0.5 text-xs font-semibold text-[#6B5340]">
                      {ev.visibility === 'rieng' ? (
                        <>
                          <Lock className="h-3 w-3" /> Chỉ mình tôi
                        </>
                      ) : (
                        <>
                          <Users className="h-3 w-3" /> Cả nhà thấy
                        </>
                      )}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-xl font-bold text-[#3B2A1A]">{ev.title}</h3>
                  {ev.preview_3y?.length > 0 ? (
                    <p className="mt-1 text-base text-[#6B5340]">
                      Sắp tới: {ev.preview_3y[0].solar_date.split('-').reverse().join('/')} ({ev.preview_3y[0].lunar_label})
                    </p>
                  ) : ev.past_date ? (
                    <p className="mt-1 text-base text-[#6B5340]">
                      Đã qua: {ev.past_date.split('-').reverse().join('/')}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(ev)}
                    className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base font-semibold text-[#9B1C1C]"
                  >
                    <Pencil className="h-4 w-4" />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev.id)}
                    className="touch-btn inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base font-semibold text-[#6B5340]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Xóa</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
