'use client';

import React from 'react';

interface VnDateInputProps {
  value: string; // YYYY-MM-DD hoặc ''
  onChange: (val: string) => void;
  minYear?: number;
  maxYear?: number;
  required?: boolean;
  label?: string;
}

export function VnDateInput({
  value,
  onChange,
  minYear = 1920,
  maxYear = 2040,
  required = false,
  label,
}: VnDateInputProps) {
  const parts = value ? value.split('-') : ['', '', ''];
  const year = parts[0] || '';
  const month = parts[1] ? String(Number(parts[1])) : '';
  const day = parts[2] ? String(Number(parts[2])) : '';

  const update = (d: string, m: string, y: string) => {
    if (!d && !m && !y) {
      onChange('');
      return;
    }
    const now = new Date();
    const yy = y || String(now.getFullYear());
    const mm = (m || '1').padStart(2, '0');
    const dd = (d || '1').padStart(2, '0');
    onChange(`${yy}-${mm}-${dd}`);
  };

  return (
    <div>
      {label && <span className="block text-base font-semibold mb-1">{label}</span>}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-xs font-medium text-[#6B5340] mb-0.5">Ngày</label>
          <select
            required={required}
            aria-label="Ngày"
            value={day}
            onChange={(e) => update(e.target.value, month, year)}
            className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-2.5 text-lg font-semibold text-[#3B2A1A]"
          >
            <option value="">Ngày</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={String(d)}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#6B5340] mb-0.5">Tháng</label>
          <select
            required={required}
            aria-label="Tháng"
            value={month}
            onChange={(e) => update(day, e.target.value, year)}
            className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-2.5 text-lg font-semibold text-[#3B2A1A]"
          >
            <option value="">Tháng</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={String(m)}>
                Tháng {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#6B5340] mb-0.5">Năm</label>
          <select
            required={required}
            aria-label="Năm"
            value={year}
            onChange={(e) => update(day, month, e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-2.5 text-lg font-semibold text-[#3B2A1A]"
          >
            <option value="">Năm</option>
            {Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i).map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
