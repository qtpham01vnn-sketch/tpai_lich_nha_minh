'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Volume2, ArrowDown, LogOut, ArrowLeft } from 'lucide-react';
import { AppShell, type FamilyInfo, type MemberInfo } from './AppShell';
import type { GuideSection } from '@/lib/parse-guide';

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[#9B1C1C]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function sectionPlainText(sec: GuideSection): string {
  const parts: string[] = [sec.title];
  for (const b of sec.blocks) {
    if (b.type === 'p') parts.push(b.text.replaceAll('**', ''));
    else if (b.type === 'ul' || b.type === 'ol') parts.push(b.items.map((x) => x.replaceAll('**', '')).join('. '));
    else if (b.type === 'table') {
      parts.push(b.rows.map((r) => r.join(': ').replaceAll('**', '')).join('. '));
    } else if (b.type === 'diagram') {
      parts.push('Ba nhập ngày. App tự tính lịch. Mở app xem, Pu nhắn Zalo 6 đến 7 giờ sáng, hoặc xem trên lịch điện thoại.');
    }
  }
  return parts.join('. ');
}

export function HuongDanClient({
  title,
  subtitle,
  sections,
}: {
  title: string;
  subtitle: string;
  sections: GuideSection[];
}) {
  const [session, setSession] = useState<{ member: MemberInfo; family: FamilyInfo } | null>(null);
  const [hasViVoice, setHasViVoice] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.authenticated) setSession({ member: d.member, family: d.family });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const checkVoices = () => {
      const voices = synth.getVoices();
      setHasViVoice(voices.some((v) => v.lang.toLowerCase().startsWith('vi')));
    };
    checkVoices();
    const timer = window.setTimeout(checkVoices, 500);
    synth.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      window.clearTimeout(timer);
      synth.removeEventListener?.('voiceschanged', checkVoices);
    };
  }, []);

  function speakSection(sec: GuideSection) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(sectionPlainText(sec));
    utter.lang = 'vi-VN';
    const viVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) utter.voice = viVoice;
    utter.rate = 0.92;
    utter.onstart = () => setSpeakingId(sec.id);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utter);
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  const content = (
    <div id="dau-trang" className="space-y-5">
      {!session && (
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-4 py-2 text-lg font-semibold text-[#9B1C1C]"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Quay lại đăng nhập</span>
          </Link>
        </div>
      )}

      {/* Tiêu đề + Mục lục */}
      <section className="rounded-3xl border-2 border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#9B1C1C]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-lg italic text-[#6B5340]">{subtitle}</p>}

        <div className="mt-4 border-t border-[#E6D5BE] pt-4">
          <h2 className="text-xl font-bold text-[#3B2A1A] mb-2.5">Mục lục</h2>
          <nav aria-label="Mục lục hướng dẫn" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="touch-btn flex items-center rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3.5 py-2 text-base sm:text-lg font-semibold text-[#3B2A1A] hover:bg-[#F7ECDA]"
              >
                {sec.title}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Từng mục */}
      {sections.map((sec) => (
        <section
          key={sec.id}
          id={sec.id}
          className="scroll-mt-24 rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D5BE] pb-3">
            <h2 className="text-xl sm:text-2xl font-bold text-[#9B1C1C]">{sec.title}</h2>
            {hasViVoice && (
              <button
                type="button"
                onClick={() => speakSection(sec)}
                className="touch-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-1.5 text-base font-semibold text-[#9B1C1C]"
              >
                <Volume2 className="h-4 w-4" />
                <span>{speakingId === sec.id ? 'Đang đọc...' : 'Đọc mục này'}</span>
              </button>
            )}
          </div>

          <div className="space-y-3 text-lg leading-relaxed">
            {sec.blocks.map((b, idx) => {
              if (b.type === 'p') {
                return <p key={idx}>{renderInline(b.text)}</p>;
              }
              if (b.type === 'ul') {
                return (
                  <ul key={idx} className="list-disc pl-5 space-y-1.5">
                    {b.items.map((it, j) => (
                      <li key={j}>{renderInline(it)}</li>
                    ))}
                  </ul>
                );
              }
              if (b.type === 'ol') {
                return (
                  <ol key={idx} className="list-decimal pl-5 space-y-1.5">
                    {b.items.map((it, j) => (
                      <li key={j}>{renderInline(it)}</li>
                    ))}
                  </ol>
                );
              }
              if (b.type === 'table') {
                return (
                  <div key={idx} className="space-y-2.5">
                    {b.rows.map((r, j) => (
                      <div
                        key={j}
                        className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3.5"
                      >
                        <p className="font-bold text-[#9B1C1C]">{renderInline(r[0] || '')}</p>
                        <p className="mt-1 text-[#3B2A1A]">{renderInline(r[1] || '')}</p>
                      </div>
                    ))}
                  </div>
                );
              }
              if (b.type === 'diagram') {
                return (
                  <div key={idx} className="flex flex-col items-center gap-2 py-2">
                    <div className="w-full rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] p-4 text-center">
                      <p className="text-xl font-bold text-[#9B1C1C]">1. Ba nhập ngày</p>
                      <p className="text-base text-[#6B5340]">Ngày giỗ, sinh nhật, lễ...</p>
                    </div>
                    <ArrowDown className="h-6 w-6 text-[#9B1C1C]" />
                    <div className="w-full rounded-2xl border-2 border-[#9B1C1C] bg-[#F7ECDA] p-4 text-center">
                      <p className="text-xl font-bold text-[#9B1C1C]">2. App tự tính lịch</p>
                      <p className="text-base text-[#3B2A1A]">
                        TPAI Lịch nhà mình tự đổi âm dương cho nhiều năm
                      </p>
                    </div>
                    <ArrowDown className="h-6 w-6 text-[#9B1C1C]" />
                    <div className="grid w-full grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 text-center">
                        <p className="font-bold text-[#3B2A1A]">Mở app xem</p>
                        <p className="text-sm text-[#6B5340]">Màn Hôm nay</p>
                      </div>
                      <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 text-center">
                        <p className="font-bold text-[#3B2A1A]">Pu nhắn Zalo 6-7h</p>
                        <p className="text-sm text-[#6B5340]">Nhóm gia đình &amp; tin riêng</p>
                      </div>
                      <div className="rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC] p-3 text-center">
                        <p className="font-bold text-[#3B2A1A]">Lịch điện thoại</p>
                        <p className="text-sm text-[#6B5340]">Không bắt buộc</p>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            })}
          </div>

          <div className="pt-2">
            <a
              href="#dau-trang"
              className="touch-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFF8EC] px-3 py-1.5 text-base font-semibold text-[#6B5340]"
            >
              <ArrowUp className="h-4 w-4" />
              <span>Lên đầu trang</span>
            </a>
          </div>
        </section>
      ))}

      {/* Cuối trang: Đổi người dùng + Logo TPAI */}
      <div className="flex flex-col items-center gap-4 pt-2 pb-4">
        {session && (
          <button
            type="button"
            onClick={handleLogout}
            className="touch-btn inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-[#FFFDF8] px-5 py-2.5 text-lg font-semibold text-[#9B1C1C]"
          >
            <LogOut className="h-5 w-5" />
            <span>Đổi người dùng</span>
          </button>
        )}

        <footer className="flex flex-col items-center gap-2 text-center text-sm text-[#6B5340]">
          <img src="/tpai-logo-horizontal-light.svg" alt="TPAI" className="h-7 w-auto opacity-85" />
          <p>Làm bởi TPAI (Tuấn Phạm AI)</p>
        </footer>
      </div>
    </div>
  );

  if (session) {
    return (
      <AppShell member={session.member} family={session.family}>
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FFF8EC] text-[#3B2A1A] px-4 py-6">
      <div className="mx-auto max-w-3xl">{content}</div>
    </div>
  );
}
