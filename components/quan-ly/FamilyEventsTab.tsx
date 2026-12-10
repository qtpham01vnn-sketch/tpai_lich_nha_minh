'use client';

import React, { useEffect, useState } from 'react';
import { CalendarPlus, Power, Pencil } from 'lucide-react';
import { VnDateInput } from '@/components/VnDateInput';

interface EventItem {
  id: string;
  title: string;
  kind: string;
  calendar: 'am' | 'duong' | 'tiet_khi' | 'so_ngay';
  lunar_day: number | null;
  lunar_month: number | null;
  solar_day: number | null;
  solar_month: number | null;
  repeat: string;
  one_time_date: string | null;
  with_tien_thuong: boolean;
  location: string | null;
  active: boolean;
  preview_3y: Array<{ solar_date: string; lunar_label: string }>;
  past_date?: string | null;
}

const KIND_LABELS: Record<string, string> = {
  gio: 'Ngày giỗ',
  sinh_nhat: 'Sinh nhật',
  le: 'Lễ trong năm',
  cung_thang: 'Cúng hằng tháng',
  moc_tang: 'Mốc sau khi mất',
  ky_niem: 'Kỷ niệm',
  viec_rieng: 'Việc riêng',
};

export function FamilyEventsTab() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('gio');
  const [calendar, setCalendar] = useState<'am' | 'duong'>('am');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [repeat, setRepeat] = useState<'nam' | 'mot_lan'>('nam');
  const [oneTimeDate, setOneTimeDate] = useState('');
  const [withTienThuong, setWithTienThuong] = useState(true);
  const [location, setLocation] = useState('');

  async function load() {
    const res = await fetch('/api/su-kien?scope=family', { cache: 'no-store' });
    const data = await res.json();
    setEvents(data.events || []);
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setKind('gio');
    setCalendar('am');
    setDay('');
    setMonth('');
    setRepeat('nam');
    setOneTimeDate('');
    setWithTienThuong(true);
    setLocation('');
  }

  function startEdit(ev: EventItem) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setKind(ev.kind);
    setCalendar(ev.calendar === 'duong' ? 'duong' : 'am');
    setRepeat(ev.repeat === 'mot_lan' ? 'mot_lan' : 'nam');
    setOneTimeDate(ev.one_time_date || '');
    setDay(String(ev.calendar === 'am' ? ev.lunar_day || '' : ev.solar_day || ''));
    setMonth(String(ev.calendar === 'am' ? ev.lunar_month || '' : ev.solar_month || ''));
    setWithTienThuong(Boolean(ev.with_tien_thuong));
    setLocation(ev.location || '');
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      scope: 'family',
      visibility: 'ca_nha',
      title: title.trim(),
      kind,
      calendar,
      lunar_day: calendar === 'am' && repeat !== 'mot_lan' ? Number(day) : null,
      lunar_month: calendar === 'am' && repeat !== 'mot_lan' ? Number(month) : null,
      solar_day: calendar === 'duong' && repeat !== 'mot_lan' ? Number(day) : null,
      solar_month: calendar === 'duong' && repeat !== 'mot_lan' ? Number(month) : null,
      repeat,
      one_time_date: repeat === 'mot_lan' ? oneTimeDate : null,
      with_tien_thuong: kind === 'gio' ? withTienThuong : false,
      location: location.trim() || null,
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

  async function toggleActive(ev: EventItem) {
    await fetch(`/api/su-kien/${ev.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !ev.active }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base text-[#6B5340]">Ngày giỗ, lễ, sinh nhật chung của cả gia đình.</p>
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
          <span>{showForm ? 'Đóng lại' : 'Thêm sự kiện'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border-2 border-[#9B1C1C] bg-[#FFFDF8] p-5"
        >
          <h3 className="text-xl font-bold">{editingId ? 'Sửa sự kiện chung' : 'Thêm sự kiện chung'}</h3>

          <div>
            <label className="block text-base font-semibold mb-1">Tên sự kiện</label>
            <input
              type="text"
              required
              placeholder="Ví dụ: Giỗ Ông Ngoại"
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
                <option value="gio">Ngày giỗ</option>
                <option value="sinh_nhat">Sinh nhật</option>
                <option value="le">Lễ</option>
                <option value="ky_niem">Kỷ niệm</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Lịch</label>
              <select
                value={calendar}
                onChange={(e) => setCalendar(e.target.value as 'am' | 'duong')}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              >
                <option value="am">Âm lịch</option>
                <option value="duong">Dương lịch</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Lặp lại</label>
              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as 'nam' | 'mot_lan')}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              >
                <option value="nam">Hằng năm</option>
                <option value="mot_lan">Một lần</option>
              </select>
            </div>
          </div>

          {repeat === 'mot_lan' ? (
            <VnDateInput
              label="Ngày sự kiện (Ngày / Tháng / Năm dương)"
              required
              minYear={2025}
              maxYear={2045}
              value={oneTimeDate}
              onChange={setOneTimeDate}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Ngày ({calendar === 'am' ? 'Âm lịch' : 'Dương lịch'})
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
                  Tháng ({calendar === 'am' ? 'Âm lịch' : 'Dương lịch'})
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
          )}

          {kind === 'gio' && (
            <label className="flex items-center gap-2 text-lg">
              <input
                type="checkbox"
                checked={withTienThuong}
                onChange={(e) => setWithTienThuong(e.target.checked)}
                className="h-5 w-5"
              />
              <span>Nhắc cúng tiên thường chiều hôm trước</span>
            </label>
          )}

          <div>
            <label className="block text-sm font-semibold mb-1">Địa điểm (không bắt buộc)</label>
            <input
              type="text"
              placeholder="Ví dụ: Tại nhà"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            />
          </div>

          <button
            type="submit"
            className="touch-btn w-full rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC]"
          >
            {editingId ? 'Lưu thay đổi và sinh lại lịch' : 'Lưu sự kiện và tự sinh lịch 24 tháng'}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {events.map((ev) => (
          <div
            key={ev.id}
            className={`rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-4 ${
              !ev.active ? 'opacity-60' : ''
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[#F7ECDA] px-3 py-0.5 text-sm font-bold text-[#9B1C1C]">
                  {KIND_LABELS[ev.kind] || ev.kind} · {ev.calendar === 'am' ? 'Âm lịch' : 'Dương lịch'}
                </span>
                <h3 className="mt-1.5 text-xl font-bold text-[#3B2A1A]">{ev.title}</h3>
                {ev.preview_3y && ev.preview_3y.length > 0 ? (
                  <p className="mt-1 text-base text-[#6B5340]">
                    Sắp tới:{' '}
                    {ev.preview_3y
                      .map((p) => `${p.solar_date.split('-').reverse().join('/')} (${p.lunar_label})`)
                      .join(' · ')}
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
                  className="touch-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base font-semibold text-[#9B1C1C]"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(ev)}
                  className="touch-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-base font-semibold"
                >
                  <Power className="h-4 w-4" />
                  <span>{ev.active ? 'Đang bật' : 'Đã tắt'}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
