'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Moon, CalendarDays, UserCircle2, HelpCircle, ShieldCheck, Home, LogOut, Sparkles, Camera } from 'lucide-react';

export interface MemberInfo {
  id: string;
  display_name: string;
  role: 'admin' | 'member';
  big_text: boolean;
  color?: string;
  has_pin?: boolean;
}

export interface FamilyInfo {
  id: string;
  name: string;
  ics_token: string;
  settings: Record<string, any>;
}

interface AppShellProps {
  member: MemberInfo;
  family: FamilyInfo;
  children: React.ReactNode;
}

export function AppShell({ member, family, children }: AppShellProps) {
  const pathname = usePathname();
  const isBig = member.big_text;
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tpai_theme');
      const isDark = saved === 'dark';
      setDark(isDark);
      document.documentElement.classList.toggle('dark', isDark);
    } catch {}
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('tpai_theme', next ? 'dark' : 'light');
    } catch {}
  }

  useEffect(() => {
    if (isBig) {
      document.body.classList.add('big-text-mode');
    } else {
      document.body.classList.remove('big-text-mode');
    }
  }, [isBig]);

  const navItems = [
    { href: '/', label: 'Hôm nay', icon: Sun },
    { href: '/nha-minh', label: 'Nhà mình', icon: Home },
    { href: '/lich-thang', label: 'Lịch tháng', icon: CalendarDays },
    { href: '/ky-niem', label: 'Kỷ niệm', icon: Camera },
    { href: '/cua-toi', label: 'Của tôi', icon: UserCircle2 },
    ...(member.role === 'admin'
      ? [{ href: '/quan-ly-nha', label: 'Quản lý nhà', icon: ShieldCheck }]
      : []),
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (
      href === '/cua-toi' &&
      ['/cua-toi', '/nguoi-quen', '/ghi-chu', '/thu-tay'].some((p) => pathname.startsWith(p))
    ) {
      return true;
    }
    if (
      href === '/quan-ly-nha' &&
      ['/quan-ly-nha', '/su-kien', '/cai-dat'].some((p) => pathname.startsWith(p))
    ) {
      return true;
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FFF8EC] text-[#3B2A1A] dark:bg-[#0B1120] dark:text-slate-100 pb-24 md:pb-10 transition-colors">
      <header className="sticky top-0 z-30 border-b border-[#E6D5BE] bg-[#FFF8EC]/95 dark:border-slate-800 dark:bg-[#0B1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href="/" className="text-xl sm:text-2xl font-bold tracking-tight text-[#9B1C1C] dark:text-sky-400">
              TPAI Lịch nhà mình
            </Link>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <p className="hidden sm:block text-sm sm:text-base font-medium text-[#6B5340] dark:text-slate-400">
                {family.name} · Chào {member.display_name}
              </p>
              <button
                type="button"
                onClick={toggleTheme}
                title={dark ? 'Chuyển giao diện Sáng ấm' : 'Chuyển giao diện Tối dịu mắt'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[#3B2A1A] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#9B1C1C]" />}
                <span>{dark ? 'Sáng' : 'Tối'}</span>
              </button>
              <Link
                href="/xem-ngay"
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                  pathname.startsWith('/xem-ngay')
                    ? 'border-[#9B1C1C] bg-[#9B1C1C] text-[#FFF8EC] dark:border-sky-500 dark:bg-sky-600 dark:text-white'
                    : 'border-[#E6D5BE] bg-[#FFFDF8] text-[#9B1C1C] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-400 dark:hover:bg-slate-700'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Xem tuổi</span>
              </Link>
              <Link
                href="/huong-dan"
                className="hidden md:inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-3 py-1.5 text-sm font-semibold text-[#9B1C1C] hover:bg-[#F7ECDA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Hướng dẫn</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await fetch('/api/auth/logout', { method: 'POST' });
                  window.location.href = '/';
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E6D5BE] bg-[#FFFDF8] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#6B5340] hover:bg-[#FEE2E2] hover:text-[#9B1C1C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-red-950/60 dark:hover:text-red-300"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
          <nav aria-label="Điều hướng máy tính" className="hidden md:flex items-center gap-2 flex-wrap">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`touch-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-base font-semibold transition ${
                    active
                      ? 'bg-[#9B1C1C] text-[#FFF8EC] dark:bg-sky-600 dark:text-white'
                      : 'bg-[#FFFDF8] text-[#3B2A1A] border border-[#E6D5BE] hover:bg-[#F7ECDA] dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className={`mx-auto px-4 py-5 ${pathname.startsWith('/lich-thang') || pathname.startsWith('/xem-ngay') ? 'max-w-7xl' : 'max-w-3xl'}`}>
        {children}
      </main>

      {/* Thanh điều hướng dưới đáy cho điện thoại: tối đa 5 nút, vừa khít 360px */}
      <nav
        aria-label="Điều hướng chính"
        className="fixed bottom-0 left-0 right-0 z-30 w-full max-w-full border-t border-[#E6D5BE] bg-[#FFFDF8]/95 dark:border-slate-800 dark:bg-[#0F172A]/95 backdrop-blur-sm md:hidden"
      >
        <div
          className={`mx-auto grid max-w-3xl ${
            navItems.length === 6 ? 'grid-cols-6' : navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          } gap-1 px-1 py-1.5`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`touch-btn min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-center transition ${
                  active
                    ? 'bg-[#9B1C1C] text-[#FFF8EC] dark:bg-sky-600 dark:text-white font-semibold'
                    : 'text-[#3B2A1A] hover:bg-[#F7ECDA] dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span
                  className={`${
                    isBig ? 'text-[12px]' : 'text-[11px]'
                  } font-semibold leading-tight truncate max-w-full`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
