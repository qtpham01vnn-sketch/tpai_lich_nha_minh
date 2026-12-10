'use client';

import React, { useEffect, useState } from 'react';
import { Lock, LogOut, Check, ShieldCheck } from 'lucide-react';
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

type PinMode = 'idle' | 'setup' | 'change' | 'disable';

export function MySettingsTab({
  member,
  reloadSession,
}: {
  member: MemberInfo;
  reloadSession: () => void;
}) {
  const [bigText, setBigText] = useState(Boolean(member.big_text));
  const [color, setColor] = useState(member.color || '#92400E');
  const [hasPin, setHasPin] = useState(Boolean(member.has_pin));

  const [displayMsg, setDisplayMsg] = useState('');
  const [displayErr, setDisplayErr] = useState(false);
  const [savingDisplay, setSavingDisplay] = useState(false);

  const [pinMode, setPinMode] = useState<PinMode>('idle');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [pinErr, setPinErr] = useState(false);
  const [savingPin, setSavingPin] = useState(false);

  useEffect(() => {
    setBigText(Boolean(member.big_text));
    setColor(member.color || '#92400E');
    setHasPin(Boolean(member.has_pin));
  }, [member.big_text, member.color, member.has_pin]);

  async function saveDisplay(nextBigText: boolean, nextColor: string) {
    setBigText(nextBigText);
    setColor(nextColor);
    setSavingDisplay(true);
    setDisplayErr(false);
    setDisplayMsg('Đang lưu...');

    try {
      const res = await fetch('/api/cua-toi/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ big_text: nextBigText, color: nextColor }),
      });
      const data = await res.json();
      if (res.ok) {
        setDisplayErr(false);
        setDisplayMsg('Đã lưu');
        reloadSession();
      } else {
        setDisplayErr(true);
        setDisplayMsg(data.error || 'Chưa lưu được.');
      }
    } catch {
      setDisplayErr(true);
      setDisplayMsg('Lỗi kết nối, vui lòng thử lại.');
    } finally {
      setSavingDisplay(false);
    }
  }

  function openPinMode(mode: PinMode) {
    setPinMode(mode);
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setPinMsg('');
    setPinErr(false);
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    setPinMsg('');
    setPinErr(false);

    if (!/^\d{4}$/.test(newPin.trim())) {
      setPinErr(true);
      setPinMsg('Mã riêng mới phải gồm đúng 4 chữ số.');
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setPinErr(true);
      setPinMsg('Hai lần nhập mã riêng mới chưa giống nhau.');
      return;
    }
    if (pinMode === 'change' && !/^\d{4}$/.test(currentPin.trim())) {
      setPinErr(true);
      setPinMsg('Vui lòng nhập mã riêng cũ (4 số).');
      return;
    }

    setSavingPin(true);
    try {
      const payload: Record<string, any> = { pin: newPin.trim() };
      if (pinMode === 'change') payload.current_pin = currentPin.trim();

      const res = await fetch('/api/cua-toi/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setHasPin(true);
        setPinMode('idle');
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
        setPinErr(false);
        setPinMsg(
          pinMode === 'change'
            ? 'Đã đổi mã riêng 4 số thành công.'
            : 'Đã bật mã riêng 4 số. Lần sau vào tên bạn sẽ cần nhập mã này.'
        );
        reloadSession();
      } else {
        setPinErr(true);
        setPinMsg(data.error || 'Chưa lưu được mã riêng.');
      }
    } catch {
      setPinErr(true);
      setPinMsg('Lỗi kết nối, vui lòng thử lại.');
    } finally {
      setSavingPin(false);
    }
  }

  async function handleDisablePin(e: React.FormEvent) {
    e.preventDefault();
    setPinMsg('');
    setPinErr(false);

    if (!/^\d{4}$/.test(currentPin.trim())) {
      setPinErr(true);
      setPinMsg('Vui lòng nhập đúng mã riêng hiện tại (4 số) để tắt.');
      return;
    }

    setSavingPin(true);
    try {
      const res = await fetch('/api/cua-toi/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: null, current_pin: currentPin.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setHasPin(false);
        setPinMode('idle');
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
        setPinErr(false);
        setPinMsg('Đã tắt mã riêng 4 số.');
        reloadSession();
      } else {
        setPinErr(true);
        setPinMsg(data.error || 'Chưa tắt được mã riêng.');
      }
    } catch {
      setPinErr(true);
      setPinMsg('Lỗi kết nối, vui lòng thử lại.');
    } finally {
      setSavingPin(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  return (
    <div className="space-y-5">
      {/* Khối 1: Chữ to & Màu (chọn là tự lưu ngay) */}
      <div className="space-y-5 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#9B1C1C]">Chữ to &amp; Màu hiển thị</h2>
          {displayMsg && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${
                displayErr
                  ? 'bg-[#FEE2E2] text-[#9B1C1C]'
                  : 'bg-[#DCFCE7] text-[#166534]'
              }`}
            >
              {!displayErr && !savingDisplay && <Check className="h-4 w-4" />}
              {displayMsg}
            </span>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3.5 text-lg">
          <input
            type="checkbox"
            checked={bigText}
            disabled={savingDisplay}
            onChange={(e) => saveDisplay(e.target.checked, color)}
            className="h-6 w-6 shrink-0"
          />
          <span>Bật chế độ chữ to (chữ 20px, nút bấm to 56px, menu vẫn đầy đủ)</span>
        </label>

        <div>
          <p className="mb-2 text-lg font-semibold text-[#3B2A1A]">
            Màu của tôi trên Lịch tháng (bấm chọn là tự lưu)
          </p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {COLORS.map((c) => {
              const selected = color === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  disabled={savingDisplay}
                  onClick={() => saveDisplay(bigText, c.hex)}
                  className={`touch-btn flex items-center justify-center rounded-2xl border-2 p-3 ${
                    selected ? 'scale-105 border-[#3B2A1A]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {selected && <Check className="h-5 w-5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Khối 2: Mã riêng 4 số (thu gọn rõ ràng trạng thái Đang bật / Chưa bật) */}
      <div className="space-y-4 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#3B2A1A]">
            <Lock className="h-5 w-5 text-[#9B1C1C]" />
            <span>Mã riêng 4 số (mật khẩu riêng)</span>
          </h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${
              hasPin
                ? 'bg-[#DCFCE7] text-[#166534]'
                : 'bg-[#FFF3E0] text-[#92400E]'
            }`}
          >
            {hasPin ? 'Đang bật' : 'Chưa đặt'}
          </span>
        </div>

        {pinMsg && (
          <div
            className={`rounded-2xl border px-4 py-3 text-base font-semibold ${
              pinErr
                ? 'border-[#9B1C1C] bg-[#FEE2E2] text-[#9B1C1C]'
                : 'border-[#166534] bg-[#DCFCE7] text-[#166534]'
            }`}
          >
            {pinMsg}
          </div>
        )}

        {pinMode === 'idle' && !hasPin && (
          <div className="space-y-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-4">
            <p className="text-base text-[#6B5340]">
              Hiện tại chưa đặt mã riêng. Ai biết mã gia đình đều bấm thẳng vào tên bạn được.
            </p>
            <button
              type="button"
              onClick={() => openPinMode('setup')}
              className="touch-btn inline-flex items-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-lg font-bold text-[#FFF8EC]"
            >
              <Lock className="h-5 w-5" />
              <span>Đặt mã riêng 4 số</span>
            </button>
          </div>
        )}

        {pinMode === 'idle' && hasPin && (
          <div className="space-y-3 rounded-2xl border border-[#166534]/40 bg-[#F0FDF4] p-4">
            <div className="flex items-center gap-2 text-lg font-bold text-[#166534]">
              <ShieldCheck className="h-5 w-5 shrink-0" />
              <span>Tài khoản của bạn đã được khóa bằng mã riêng 4 số.</span>
            </div>
            <p className="text-base text-[#4B5563]">
              Khi đổi người dùng hoặc đăng nhập lại, phải nhập đúng 4 số này mới vào được tên của bạn.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => openPinMode('change')}
                className="touch-btn rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-2 text-base font-semibold text-[#3B2A1A]"
              >
                Đổi mã khác
              </button>
              <button
                type="button"
                onClick={() => openPinMode('disable')}
                className="touch-btn rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-2 text-base font-semibold text-[#9B1C1C]"
              >
                Tắt mã riêng
              </button>
            </div>
          </div>
        )}

        {(pinMode === 'setup' || pinMode === 'change') && (
          <form onSubmit={handleSavePin} className="space-y-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-4">
            {pinMode === 'change' && (
              <div>
                <label className="mb-1 block text-sm font-semibold">Mã riêng cũ (4 số)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Nhập 4 số cũ"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-3 text-lg"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold">Mã riêng mới (4 số)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Nhập 4 số mới"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-3 text-lg"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">Nhập lại mã mới</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Nhập lại 4 số mới"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-3 text-lg"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={savingPin}
                className="touch-btn rounded-xl bg-[#9B1C1C] px-5 py-2.5 text-base font-bold text-[#FFF8EC] disabled:opacity-60"
              >
                {savingPin ? 'Đang lưu...' : pinMode === 'change' ? 'Lưu mã mới' : 'Xác nhận bật mã'}
              </button>
              <button
                type="button"
                disabled={savingPin}
                onClick={() => openPinMode('idle')}
                className="touch-btn rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-2.5 text-base font-semibold text-[#6B5340]"
              >
                Hủy
              </button>
            </div>
          </form>
        )}

        {pinMode === 'disable' && (
          <form onSubmit={handleDisablePin} className="space-y-3 rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-4">
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Nhập mã riêng hiện tại (4 số) để tắt khóa
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Nhập 4 số hiện tại"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-3 text-lg"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={savingPin}
                className="touch-btn rounded-xl bg-[#9B1C1C] px-5 py-2.5 text-base font-bold text-[#FFF8EC] disabled:opacity-60"
              >
                {savingPin ? 'Đang tắt...' : 'Xác nhận tắt mã'}
              </button>
              <button
                type="button"
                disabled={savingPin}
                onClick={() => openPinMode('idle')}
                className="touch-btn rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-2.5 text-base font-semibold text-[#6B5340]"
              >
                Hủy
              </button>
            </div>
          </form>
        )}
      </div>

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
