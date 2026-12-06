'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Sparkles, History, Wrench, User } from 'lucide-react';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    try {
      const cached = localStorage.getItem('lapmatch_user_session');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.id) setIsLoggedIn(true);
      }
    } catch {}
  }, [pathname]);

  // Hide on admin dashboard (uses its own mobile sidebar) and auth pages
  if (
    pathname.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password'
  ) {
    return null;
  }

  const leftItems = [
    {
      href: '/',
      label: 'Beranda',
      icon: Home,
      active: pathname === '/',
    },
    {
      href: '/history',
      label: 'Riwayat',
      icon: History,
      active: pathname.startsWith('/history') || pathname.startsWith('/recommendation'),
    },
  ];

  const rightItems = [
    {
      href: '/service-laptop',
      label: 'Servis',
      icon: Wrench,
      active: pathname === '/service-laptop',
    },
    {
      href: isLoggedIn ? '/profile' : '/login',
      label: isLoggedIn ? 'Profil' : 'Masuk',
      icon: User,
      active: pathname === '/profile',
    },
  ];

  const isQuestionnaireActive = pathname === '/questionnaire';

  return (
    <nav
      aria-label="Navigasi Mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0a0f1d]/95 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1 max-w-md mx-auto">
        {leftItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition active:scale-95 ${
                item.active
                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${item.active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] leading-none">{item.label}</span>
            </Link>
          );
        })}

        {/* Center Highlighted CTA: Kuesioner */}
        <Link
          href="/questionnaire"
          className="flex flex-col items-center justify-center -mt-4 group"
          aria-label="Mulai Kuesioner"
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition active:scale-95 ${
              isQuestionnaireActive
                ? 'bg-blue-700 text-white ring-4 ring-blue-500/25 shadow-blue-600/40'
                : 'bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-blue-600/30 group-hover:from-blue-500 group-hover:to-sky-400'
            }`}
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] mt-1 leading-none font-bold ${
              isQuestionnaireActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Cocokkan
          </span>
        </Link>

        {rightItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition active:scale-95 ${
                item.active
                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${item.active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
