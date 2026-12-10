'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound, UserCheck, ArrowLeft, BookOpen, Lock } from 'lucide-react';

interface MemberOption {
  id: string;
  display_name: string;
  role: string;
  big_text: boolean;
  has_pin?: boolean;
}

export function LoginScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [code, setCode] = useState('');
  const [stepToken, setStepToken] = useState<string | null>(null);
  const [familyName, setFamilyName] = useState('');
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [pinTarget, setPinTarget] = useState<MemberOption | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Mã gia đình gồm 6 chữ số.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Mã chưa đúng, mình kiểm tra lại nhé.');
      } else {
        setFamilyName(data.familyName);
        setMembers(data.members);
        setStepToken(data.stepToken);
      }
    } catch {
      setError('Không kết nối được máy chủ. Mình kiểm tra mạng rồi thử lại nhé.');
    } finally {
      setLoading(false);
    }
  }

  async function submitMemberLogin(memberId: string, enteredPin?: string) {
    if (!stepToken) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/select-member', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stepToken, memberId, pin: enteredPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needPin && !pinTarget) {
          const found = members.find((m) => m.id === memberId) || null;
          setPinTarget(found);
        }
        setError(data.error || 'Không vào được, mình thử lại nhé.');
      } else {
        onLoggedIn();
      }
    } catch {
      setError('Không kết nối được máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  function handleMemberClick(m: MemberOption) {
    setError('');
    if (m.has_pin) {
      setPinTarget(m);
      setPin('');
      return;
    }
    submitMemberLogin(m.id);
  }

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#3B2A1A] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-6 shadow-sm">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-[#9B1C1C]">TPAI Lịch nhà mình</h1>
          <p className="mt-2 text-lg text-[#6B5340]">
            {pinTarget
              ? `Nhập mã riêng của ${pinTarget.display_name}`
              : stepToken
                ? `Chào mừng về ${familyName}`
                : 'Nhập mã gia đình 6 số để vào'}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-[#9B1C1C] bg-[#FEE2E2] px-4 py-3 text-lg font-medium text-[#9B1C1C]"
          >
            {error}
          </div>
        )}

        {!stepToken ? (
          <form onSubmit={handleVerifyCode} className="space-y-5">
            <div>
              <label htmlFor="family-code" className="block text-lg font-semibold mb-2">
                Mã gia đình (6 chữ số)
              </label>
              <input
                id="family-code"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoComplete="one-time-code"
                placeholder="• • • • • •"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-4 py-4 text-center text-3xl font-bold tracking-[0.4em] text-[#3B2A1A] focus:border-[#9B1C1C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || code.length < 6}
              className="touch-btn w-full min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-6 py-3 text-xl font-bold text-[#FFF8EC] transition hover:bg-[#7F1D1D] disabled:opacity-50"
            >
              <KeyRound className="h-6 w-6" />
              <span>{loading ? 'Đang kiểm tra...' : 'Vào lịch nhà mình'}</span>
            </button>

            <p className="pt-2 text-center text-lg text-[#6B5340]">
              Lần đầu dùng?{' '}
              <Link
                href="/huong-dan"
                className="inline-flex items-center gap-1 font-bold text-[#9B1C1C] underline underline-offset-4"
              >
                <BookOpen className="h-5 w-5" />
                <span>Xem hướng dẫn</span>
              </Link>
            </p>
          </form>
        ) : pinTarget ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMemberLogin(pinTarget.id, pin);
            }}
            className="space-y-5"
          >
            <div>
              <label htmlFor="member-pin" className="block text-lg font-semibold mb-2">
                Mã riêng (4 chữ số)
              </label>
              <input
                id="member-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                placeholder="• • • •"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-4 py-4 text-center text-3xl font-bold tracking-[0.5em] text-[#3B2A1A] focus:border-[#9B1C1C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || pin.length < 4}
              className="touch-btn w-full min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-6 py-3 text-xl font-bold text-[#FFF8EC] transition hover:bg-[#7F1D1D] disabled:opacity-50"
            >
              <Lock className="h-6 w-6" />
              <span>{loading ? 'Đang kiểm tra...' : 'Mở khóa và vào app'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPinTarget(null);
                setPin('');
                setError('');
              }}
              className="touch-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6D5BE] bg-white px-4 py-2 text-lg font-medium text-[#6B5340]"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Chọn tên khác</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-lg font-semibold text-center">Mình là ai trong nhà?</p>
            <div className="grid grid-cols-1 gap-3">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleMemberClick(m)}
                  className="touch-btn min-h-[64px] flex items-center justify-between rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-5 py-3 text-left transition hover:border-[#9B1C1C] hover:bg-[#F7ECDA]"
                >
                  <div>
                    <span className="block text-xl font-bold text-[#3B2A1A]">{m.display_name}</span>
                    {m.has_pin && (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-[#6B5340]">
                        <Lock className="h-3.5 w-3.5 text-[#9B1C1C]" />
                        <span>có mã riêng</span>
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-base font-medium text-[#9B1C1C]">
                    <UserCheck className="h-5 w-5" />
                    <span>Chọn tên này</span>
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setStepToken(null);
                setCode('');
                setError('');
              }}
              className="touch-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6D5BE] bg-white px-4 py-2 text-lg font-medium text-[#6B5340]"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Nhập lại mã khác</span>
            </button>
          </div>
        )}
      </div>

      <footer className="mt-8 flex flex-col items-center gap-2 text-center text-sm text-[#6B5340]">
        <img src="/tpai-logo-horizontal-light.svg" alt="TPAI" className="h-7 w-auto opacity-85" />
        <p>Làm bởi TPAI (Tuấn Phạm AI)</p>
      </footer>
    </div>
  );
}
