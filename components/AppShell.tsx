'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sun,
  CalendarDays,
  Users,
  StickyNote,
  CalendarPlus,
  Mail,
  Settings,
  BookOpen,
} from 'lucide-react';

export interface MemberInfo {
  id: string;
  display_name: string;
  role: 'admin' | 'member';
  big_text: boolean;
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

  useEffect(() => {
    if (isBig) {
      document.body.classList.add('big-text-mode');
    } else {
      document.body.classList.remove('big-text-mode');
    }
  }, [isBig]);

  const navItems = isBig
    ? [
        { href: '/', label: 'Hôm nay', icon: Sun },
        { href: '/ghi-chu', label: 'Ghi chú', icon: StickyNote },
        { href: '/huong-dan', label: 'Hướng dẫn', icon: BookOpen },
      ]
    : [
        { href: '/', label: 'Hôm nay', icon: Sun },
        { href: '/lich-thang', label: 'Lịch tháng', icon: CalendarDays },
        { href: '/nguoi-quen', label: 'Người quen', icon: Users },
        { href: '/ghi-chu', label: 'Ghi chú', icon: StickyNote },
        { href: '/huong-dan', label: 'Hướng dẫn', icon: BookOpen },
        ...(member.role === 'admin'
          ? [
              { href: '/su-kien', label: 'Sự kiện', icon: CalendarPlus },
              { href: '/thu-tay', label: 'Thư tay', icon: Mail },
              { href: '/cai-dat', label: 'Cài đặt', icon: Settings },
            ]
          : []),
      ];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FFF8EC] text-[#3B2A1A] pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-[#E6D5BE] bg-[#FFF8EC]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-col gap-2.5 px-4 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Link href="/" className="text-xl sm:text-2xl font-bold tracking-tight text-[#9B1C1C]">
              TPAI Lịch nhà mình
            </Link>
            <p className="text-sm sm:text-base font-medium text-[#6B5340]">
              {family.name} · Chào {member.display_name}
            </p>
          </div>
          {!isBig && (
            <nav className="hidden md:flex items-center gap-1.5 flex-wrap">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`touch-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-base font-medium transition ${
                      active
                        ? 'bg-[#9B1C1C] text-[#FFF8EC]'
                        : 'bg-[#FFFDF8] text-[#3B2A1A] border border-[#E6D5BE] hover:bg-[#F7ECDA]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>

      {/* Thanh điều hướng dưới đáy cho điện thoại */}
      <nav
        aria-label="Điều hướng chính"
        className="fixed bottom-0 left-0 right-0 z-30 w-full max-w-full border-t border-[#E6D5BE] bg-[#FFFDF8]/95 backdrop-blur-sm md:hidden"
      >
        <div
          className={
            isBig
              ? 'mx-auto grid max-w-3xl grid-cols-3 gap-1 px-1.5 py-1.5'
              : 'mx-auto flex max-w-full items-stretch justify-start gap-1 overflow-x-auto px-2 py-1.5'
          }
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`touch-btn flex ${
                  isBig ? 'min-w-0 px-1' : 'shrink-0 min-w-[68px] px-2.5'
                } flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-center transition ${
                  active
                    ? 'bg-[#9B1C1C] text-[#FFF8EC] font-semibold'
                    : 'text-[#3B2A1A] hover:bg-[#F7ECDA]'
                }`}
              >
                <Icon className={isBig ? 'h-5 w-5' : 'h-5 w-5'} />
                <span className={isBig ? 'text-sm font-semibold whitespace-nowrap' : 'text-xs font-medium whitespace-nowrap'}>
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
