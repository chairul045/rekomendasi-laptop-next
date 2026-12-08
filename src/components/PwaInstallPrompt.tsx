'use client';

import { useEffect, useState } from 'react';
import { Download, Share, X, Smartphone, MoreVertical } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register service worker for PWA installability
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    }

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    // Jangan tampilkan jika sudah terinstall sebagai aplikasi standalone
    if (isStandalone) {
      return;
    }

    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);
    const isMobileDevice =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua) ||
      window.matchMedia('(max-width: 767px)').matches;

    if (iosDevice) {
      setIsIos(true);
    }

    // Selalu sarankan install saat dibuka di HP/mobile
    if (isMobileDevice) {
      setVisible(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowGuide(false);
      setVisible(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    setShowGuide(false);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
      }
      setDeferredPrompt(null);
      return;
    }

    setShowGuide((prev) => !prev);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Install Aplikasi Mobile"
      className="fixed bottom-20 inset-x-3 md:bottom-5 md:left-auto md:right-5 md:w-[360px] z-40 print:hidden"
    >
      <div className="rounded-2xl bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-xl border border-blue-200 dark:border-blue-500/30 shadow-2xl shadow-slate-900/15 dark:shadow-black/50 p-3.5 space-y-2.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shrink-0 shadow-md shadow-blue-600/25">
            <Smartphone className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
              Install Aplikasi Lapmatch
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
              Pasang di HP untuk akses lebih cepat &amp; tampilan layar penuh.
            </p>
          </div>

          <button
            type="button"
            onClick={handleInstallClick}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{deferredPrompt ? 'Install' : 'Cara Install'}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup banner install"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showGuide && !deferredPrompt && (
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-900/90 border border-blue-100 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed flex items-start gap-2">
            {isIos ? (
              <>
                <Share className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Ketuk ikon <strong>Bagikan (Share)</strong> di browser Safari, lalu pilih{' '}
                  <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                </span>
              </>
            ) : (
              <>
                <MoreVertical className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Ketuk menu browser (<strong>⋮</strong>) di pojok kanan atas, lalu pilih{' '}
                  <strong>Install Aplikasi</strong> atau <strong>Tambahkan ke Layar Utama</strong>.
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
