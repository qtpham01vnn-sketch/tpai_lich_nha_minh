'use client';

import React, { useEffect, useState } from 'react';
import { Save, Copy, Check, LogOut, AlertTriangle } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';

function CaiDatInner({ reloadSession }: { reloadSession: () => void }) {
  const [settings, setSettings] = useState<any>(null);
  const [icsToken, setIcsToken] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [monthlySent, setMonthlySent] = useState(0);
  const [securityAlert, setSecurityAlert] = useState<any>(null);
  const [newCode, setNewCode] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [copiedIcs, setCopiedIcs] = useState(false);

  async function load() {
    const res = await fetch('/api/cai-dat', { cache: 'no-store' });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.family.settings || {});
      setIcsToken(data.family.ics_token || '');
      setMembers(data.members || []);
      setLogs(data.reminder_logs || []);
      setMonthlySent(data.monthly_sent_count || 0);
      setSecurityAlert(data.security_alert || null);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg('');
    const res = await fetch('/api/cai-dat', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings,
        members,
        new_family_code: newCode.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setNewCode('');
      setSavedMsg('Đã lưu cài đặt gia đình.');
      reloadSession();
      load();
    } else {
      setSavedMsg(data.error || 'Chưa lưu được.');
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  if (!settings) {
    return <div className="p-6 text-center text-xl">Đang tải cài đặt...</div>;
  }

  const icsUrl =
    typeof window !== 'undefined' && icsToken
      ? `${window.location.origin}/api/ics/${icsToken}`
      : `/api/ics/${icsToken}`;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#9B1C1C]">Cài đặt gia đình</h1>

      {securityAlert && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-[#9B1C1C] bg-[#FEE2E2] px-4 py-3 text-lg font-bold text-[#9B1C1C]"
        >
          Có người nhập sai mã nhiều lần lúc{' '}
          {new Date(securityAlert.updated_at).toLocaleString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
          })}
          .
        </div>
      )}

      {savedMsg && (
        <div className="rounded-2xl border border-[#166534] bg-[#DCFCE7] px-4 py-3 text-lg font-semibold text-[#166534]">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Phong tục */}
        <section className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
          <h2 className="text-xl font-bold text-[#3B2A1A]">Phong tục cúng giỗ</h2>

          <div>
            <label className="block text-base font-semibold mb-1">Ngày cúng Rằm hằng tháng</label>
            <select
              value={settings.ram_day ?? 15}
              onChange={(e) => setSettings({ ...settings, ram_day: Number(e.target.value) })}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            >
              <option value={15}>Ngày 15 âm lịch (phổ biến)</option>
              <option value={14}>Ngày 14 âm lịch</option>
            </select>
          </div>

          <div>
            <label className="block text-base font-semibold mb-1">
              Giỗ ngày 30 mà năm đó tháng thiếu
            </label>
            <select
              value={settings.day30_policy ?? 'ngay_29'}
              onChange={(e) => setSettings({ ...settings, day30_policy: e.target.value })}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            >
              <option value="ngay_29">Cúng ngày 29 tháng đó</option>
              <option value="mung_1_sau">Cúng mùng 1 tháng sau</option>
            </select>
          </div>

          <label className="flex items-center gap-3 text-lg pt-1">
            <input
              type="checkbox"
              checked={settings.tien_thuong !== false}
              onChange={(e) => setSettings({ ...settings, tien_thuong: e.target.checked })}
              className="h-5 w-5"
            />
            <span>Bật nhắc cúng tiên thường chiều hôm trước ngày giỗ</span>
          </label>

          <label className="flex items-center gap-3 text-lg">
            <input
              type="checkbox"
              checked={settings.count_death_day !== false}
              onChange={(e) => setSettings({ ...settings, count_death_day: e.target.checked })}
              className="h-5 w-5"
            />
            <span>Đếm 7 / 49 / 100 ngày tính cả ngày mất</span>
          </label>
        </section>

        {/* Zalo & Thành viên */}
        <section className="space-y-4 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
          <h2 className="text-xl font-bold text-[#3B2A1A]">Nhắc qua Zalo (Pu) và Thành viên</h2>

          <div className="rounded-2xl bg-[#F7ECDA] px-4 py-3 text-base">
            <p className="font-semibold">
              Số tin nhắc đã gửi tháng này: {monthlySent} / 300 (gói Basic Pu dùng chung 3.000 tin/tháng)
            </p>
            {monthlySent >= 300 && (
              <p className="mt-1 flex items-center gap-1 font-bold text-[#9B1C1C]">
                <AlertTriangle className="h-4 w-4" />
                Đã vượt ngưỡng 300 tin/tháng, app tạm ngừng gửi tin tổng hợp thứ Hai.
              </p>
            )}
          </div>

          <div>
            <label className="block text-base font-semibold mb-1">
              Mã nhóm Zalo gia đình (zalo_chat_id)
            </label>
            <input
              type="text"
              placeholder="Ví dụ: chat_id nhóm từ Pu"
              value={settings.zalo_chat_id || ''}
              onChange={(e) => setSettings({ ...settings, zalo_chat_id: e.target.value })}
              className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
            />
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-base font-semibold">Thành viên trong nhà</p>
            {members.map((m, idx) => (
              <div key={m.id} className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold">{m.display_name}</span>
                  <label className="flex items-center gap-2 text-base">
                    <input
                      type="checkbox"
                      checked={Boolean(m.big_text)}
                      onChange={(e) => {
                        const copy = [...members];
                        copy[idx] = { ...m, big_text: e.target.checked };
                        setMembers(copy);
                      }}
                      className="h-5 w-5"
                    />
                    <span>Chế độ chữ to</span>
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="zalo_chat_id riêng (để nhận nhắc người quen)"
                  value={m.zalo_chat_id || ''}
                  onChange={(e) => {
                    const copy = [...members];
                    copy[idx] = { ...m, zalo_chat_id: e.target.value };
                    setMembers(copy);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[#E6D5BE] bg-white px-3 text-base"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Đổi mã gia đình */}
        <section className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
          <h2 className="text-xl font-bold text-[#3B2A1A]">Đổi mã gia đình</h2>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="Nhập mã 6 số mới (để trống nếu giữ nguyên)"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="min-h-[48px] w-full rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-lg"
          />
        </section>

        <button
          type="submit"
          className="touch-btn w-full min-h-[56px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-6 py-3 text-xl font-bold text-[#FFF8EC]"
        >
          <Save className="h-6 w-6" />
          <span>Lưu cài đặt</span>
        </button>
      </form>

      {/* Đường dẫn lịch .ics */}
      <section className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h2 className="text-xl font-bold text-[#3B2A1A]">Đường dẫn lịch điện thoại (.ics)</h2>
        <p className="text-base text-[#6B5340]">
          Đường dẫn này đồng bộ các dịp chung của gia đình (24 tháng tới) vào ứng dụng Lịch trên điện thoại.
        </p>
        <div className="flex gap-2 min-w-0">
          <input
            type="text"
            readOnly
            value={icsUrl}
            className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(icsUrl).catch(() => {});
              setCopiedIcs(true);
              setTimeout(() => setCopiedIcs(false), 2000);
            }}
            className="touch-btn shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-4 py-2 text-base font-semibold text-[#FFF8EC]"
          >
            {copiedIcs ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedIcs ? 'Đã chép' : 'Sao chép'}</span>
          </button>
        </div>
        <div className="text-sm text-[#6B5340] space-y-1 pt-1">
          <p><strong>iPhone:</strong> Cài đặt &gt; Lịch &gt; Tài khoản &gt; Thêm tài khoản &gt; Khác &gt; Thêm lịch đã đăng ký &gt; Dán đường dẫn.</p>
          <p><strong>Android / Google Calendar:</strong> Mở Google Calendar trên web &gt; Lịch khác (+) &gt; Từ URL &gt; Dán đường dẫn.</p>
        </div>
      </section>

      {/* Nhật ký nhắc Zalo */}
      <section className="space-y-3 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5">
        <h2 className="text-xl font-bold text-[#3B2A1A]">Nhật ký nhắc Zalo gần đây</h2>
        {logs.length === 0 ? (
          <p className="text-base text-[#6B5340]">Chưa có lượt gửi nào được ghi nhận.</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {logs.map((l) => (
              <div
                key={l.id}
                className="rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-2 text-sm"
              >
                <div className="flex justify-between font-semibold">
                  <span>{l.title} ({l.solar_date})</span>
                  <span className={l.ok ? 'text-[#166534]' : 'text-[#9B1C1C]'}>
                    {l.ok ? 'Đã gửi' : 'Lỗi'}
                  </span>
                </div>
                {l.error && <p className="text-[#9B1C1C] mt-0.5">{l.error}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-col items-center gap-4 pt-2">
        <button
          type="button"
          onClick={handleLogout}
          className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-5 py-2.5 text-lg font-semibold text-[#9B1C1C]"
        >
          <LogOut className="h-5 w-5" />
          <span>Đổi người dùng / Đăng xuất</span>
        </button>

        <footer className="flex flex-col items-center gap-2 text-center text-sm text-[#6B5340]">
          <img src="/tpai-logo-horizontal-light.svg" alt="TPAI" className="h-7 w-auto opacity-85" />
          <p>Làm bởi TPAI (Tuấn Phạm AI)</p>
        </footer>
      </div>
    </div>
  );
}

export default function CaiDatPage() {
  return <AuthGuard requireAdmin>{({ reloadSession }) => <CaiDatInner reloadSession={reloadSession} />}</AuthGuard>;
}
