'use client';

import React, { useState } from 'react';
import { Lock, Save, LogOut, Check } from 'lucide-react';
import type { MemberInfo } from '@/components/AppShell';

const COLORS = [
  { hex: '#1D4ED8', name: 'Xanh dương' },
  { hex: '#BE185D', name: 'Hồng đậm' },
  { hex: '#047857', name: 'Xanh lá' },
  { hex: '#7C3AED', name: 'Tím' },
  { hex: '#92400E', name: 'Nâu gỗ' },
  { hex: '#9B1C1C', name: 'Đỏ trầm' },
  { hex: '#C2410C', name: 'Cam' },
  { hex: '#0F766E', name: 'Xanh ngọc' },
];

export function MySettingsTab({
  member,
  reloadSession,
}: {
  member: MemberInfo;
  reloadSession: () => void;
}) {
  const [bigText, setBigText] = useState(Boolean(member.big_text));
  const [color, setColor] = useState(member.color || '#92400E');
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');

  async function savePersonal(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const payload: Record<string, any> = { big_text: bigText, color };
    if (pin.trim()) {
      if (!/^\d{4}$/.test(pin.trim())) {
        setMsg('Mã riêng phải gồm đúng 4 chữ số.');
        return;
      }
      payload.pin = pin.trim();
    }
    const res = await fetch('/api/cua-toi/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setPin('');
      setMsg('Đã lưu cài đặt cá nhân.');
      reloadSession();
    } else {
      setMsg(data.error || 'Chưa lưu được.');
    }
  }

  async function clearPin() {
    setMsg('');
    const res = await fetch('/api/cua-toi/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: null }),
    });
    if (res.ok) {
      setMsg('Đã bỏ mã riêng 4 số.');
      reloadSession();
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  return (
    <div className="space-y-5">
      {msg && (
        <div className="rounded-2xl border border-[#166534] bg-[#DCFCE7] px-4 py-3 text-lg font-semibold text-[#166534]">
          {msg}
        </div>
      )}

      <form onSubmit={savePersonal} className="space-y-5 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <div>
          <h2 className="text-xl font-bold text-[#9B1C1C]">Chữ to &amp; Hiển thị</h2>
          <label className="mt-3 flex items-center gap-3 text-lg">
            <input
              type="checkbox"
              checked={bigText}
              onChange={(e) => setBigText(e.target.checked)}
              className="h-6 w-6"
            />
            <span>Bật chế độ chữ to (chữ 20px, nút bấm to 56px, menu vẫn đầy đủ)</span>
          </label>
        </div>

        <div className="border-t border-[#E6D5BE] pt-4">
          <h2 className="text-xl font-bold text-[#3B2A1A] mb-2">Màu của tôi trên Lịch tháng</h2>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {COLORS.map((c) => {
              const selected = color === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => setColor(c.hex)}
                  className={`touch-btn flex items-center justify-center rounded-2xl border-2 p-3 ${
                    selected ? 'border-[#3B2A1A] scale-105' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {selected && <Check className="h-5 w-5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[#E6D5BE] pt-4 space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#3B2A1A]">
            <Lock className="h-5 w-5 text-[#9B1C1C]" />
            <span>Mã riêng 4 số ({member.has_pin ? 'Đang bật' : 'Chưa đặt'})</span>
          </h2>
          <p className="text-base text-[#6B5340]">
            Đặt mã riêng 4 số để chỉ mình bạn chọn tên mình vào xem được phần riêng tư.
          </p>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder={member.has_pin ? 'Nhập 4 số mới để đổi' : 'Nhập 4 số để đặt mã riêng'}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
          />
          {member.has_pin && (
            <button
              type="button"
              onClick={clearPin}
              className="touch-btn rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-4 py-2 text-base font-semibold text-[#9B1C1C]"
            >
              Bỏ mã riêng
            </button>
          )}
        </div>

        <button
          type="submit"
          className="touch-btn w-full min-h-[54px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-xl font-bold text-[#FFF8EC]"
        >
          <Save className="h-5 w-5" />
          <span>Lưu cài đặt của tôi</span>
        </button>
      </form>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={logout}
          className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-5 py-2.5 text-lg font-semibold text-[#9B1C1C]"
        >
          <LogOut className="h-5 w-5" />
          <span>Đổi người dùng</span>
        </button>
      </div>
    </div>
  );
}
