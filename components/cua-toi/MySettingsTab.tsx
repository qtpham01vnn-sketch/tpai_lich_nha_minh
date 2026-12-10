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
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [msg, setMsg] = useState('');
  const [isErr, setIsErr] = useState(false);

  async function savePersonal(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setIsErr(false);

    const payload: Record<string, any> = { big_text: bigText, color };
    if (newPin.trim() || confirmPin.trim()) {
      if (!/^\d{4}$/.test(newPin.trim())) {
        setIsErr(true);
        setMsg('Mã riêng mới phải gồm đúng 4 chữ số.');
        return;
      }
      if (newPin.trim() !== confirmPin.trim()) {
        setIsErr(true);
        setMsg('Hai lần nhập mã riêng mới chưa giống nhau.');
        return;
      }
      if (member.has_pin && !/^\d{4}$/.test(currentPin.trim())) {
        setIsErr(true);
        setMsg('Vui lòng nhập mã riêng cũ (4 số) để đổi mã.');
        return;
      }
      payload.pin = newPin.trim();
      if (member.has_pin) payload.current_pin = currentPin.trim();
    }

    const res = await fetch('/api/cua-toi/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setIsErr(false);
      setMsg('Đã lưu cài đặt cá nhân.');
      reloadSession();
    } else {
      setIsErr(true);
      setMsg(data.error || 'Chưa lưu được.');
    }
  }

  async function clearPin() {
    setMsg('');
    setIsErr(false);
    if (!/^\d{4}$/.test(currentPin.trim())) {
      setIsErr(true);
      setMsg('Vui lòng nhập mã riêng cũ (4 số) vào ô trên trước khi bấm Bỏ mã riêng.');
      return;
    }
    const res = await fetch('/api/cua-toi/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: null, current_pin: currentPin.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setIsErr(false);
      setMsg('Đã bỏ mã riêng 4 số.');
      reloadSession();
    } else {
      setIsErr(true);
      setMsg(data.error || 'Chưa bỏ được mã riêng.');
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  return (
    <div className="space-y-5">
      {msg && (
        <div
          className={`rounded-2xl border px-4 py-3 text-lg font-semibold ${
            isErr
              ? 'border-[#9B1C1C] bg-[#FEE2E2] text-[#9B1C1C]'
              : 'border-[#166534] bg-[#DCFCE7] text-[#166534]'
          }`}
        >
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
            <span>Mã riêng 4 số (mật khẩu riêng) · {member.has_pin ? 'Đang bật' : 'Chưa đặt'}</span>
          </h2>
          <p className="text-base text-[#6B5340]">
            Đặt mã riêng 4 số để chỉ mình bạn chọn tên mình vào xem được phần riêng tư.
          </p>

          {member.has_pin && (
            <div>
              <label className="block text-sm font-semibold mb-1">Mã riêng cũ (4 số)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Nhập mã cũ"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Mã riêng mới (4 số)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Nhập 4 số mới"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Nhập lại mã mới</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Nhập lại 4 số mới"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
              />
            </div>
          </div>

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
