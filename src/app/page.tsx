import { createClient } from '@/lib/supabase/server';
import prisma from '@/lib/prisma';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import LaptopCatalog from '@/components/catalog/LaptopCatalog';
import LandingPage from '@/components/LandingPage';
import { getLaptopImageUrl, formatRupiah, isNewLaptopArrival } from '@/lib/laptop-utils';
import { ClipboardList, ArrowRight, Clock, Wrench } from 'lucide-react';
import FeaturedLaptopAdBanner from '@/components/FeaturedLaptopAdBanner';
import { getActiveBanners } from '@/lib/banner-store';
import HomeSection from '@/components/HomeSection';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data?.user ?? null;
  } catch (err) {
    console.warn('[HomePage] Auth check failed:', err);
  }

  // Fetch preview laptops for both guest landing and logged-in dashboard
  let laptops: {
    id: number;
    name: string;
    brand: string;
    price: string;
    ramGb: number | null;
    storageGb: number | null;
    batteryHours: number | null;
    weightKg: number | null;
    performaKomposit: number | null;
    processorScore: number | null;
    vgaScore: number | null;
    displaySize: number | null;
    mobilityScore: number | null;
    condition: string;
    category: string | null;
    imageUrl: string | null;
    createdAt?: string;
    isNew?: boolean;
  }[] = [];

  try {
    const laptopsRaw = await prisma.laptop.findMany({
      select: {
        id: true,
        name: true,
        brand: true,
        price: true,
        ramGb: true,
        storageGb: true,
        batteryHours: true,
        weightKg: true,
        performaKomposit: true,
        processorScore: true,
        vgaScore: true,
        displaySize: true,
        mobilityScore: true,
        condition: true,
        category: true,
        imageUrl: true,
        createdAt: true,
      },
      orderBy: [{ performaKomposit: 'desc' }, { price: 'asc' }],
      take: 150,
    });

    laptops = laptopsRaw.map((l) => ({
      id: l.id,
      name: l.name,
      brand: l.brand,
      price: l.price.toString(),
      ramGb: l.ramGb,
      storageGb: l.storageGb,
      batteryHours: l.batteryHours,
      weightKg: l.weightKg,
      performaKomposit: l.performaKomposit,
      processorScore: l.processorScore,
      vgaScore: l.vgaScore,
      displaySize: l.displaySize,
      mobilityScore: l.mobilityScore,
      condition: l.condition,
      category: l.category,
      imageUrl: l.imageUrl,
      createdAt: l.createdAt ? l.createdAt.toISOString() : undefined,
      isNew: isNewLaptopArrival({ name: l.name, createdAt: l.createdAt }),
    }));
  } catch (err) {
    console.warn('[HomePage] Database query failed (check DATABASE_URL in Vercel):', err);
  }

  // Fetch active promo banners for both guest and logged-in users
  const activeBanners = await getActiveBanners();

  // === GUEST MODE: Show landing page ===
  if (!user) {
    return <LandingPage previewLaptops={laptops} initialBanners={activeBanners} />;
  }

  // === LOGGED-IN MODE: Fetch profile & consultation history ===
  let profile = {
    id: user.id,
    name: (user.user_metadata?.name as string) ?? user.email?.split('@')[0] ?? 'User',
    email: user.email || '',
    role: (user.user_metadata?.role as string) ?? 'mahasiswa',
  };
  let consultationsSerialized: {
    id: number;
    judul: string | null;
    peruntukan: string;
    budgetMin: string;
    budgetMax: string;
    kondisiPilihan: string;
    tanggalPengisian: Date;
    createdAt: Date;
    hasilTopsis: {
      id: number;
      nilaiV: number;
      peringkat: number;
      kondisi: string;
      laptop: {
        id: number;
        name: string;
        brand: string;
        price: string;
        imageUrl: string | null;
        condition: string;
      } | null;
    }[];
  }[] = [];

  try {
    const [profileExisting, consultations] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.id } }),
      prisma.kuisionerJawaban.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          judul: true,
          peruntukan: true,
          budgetMin: true,
          budgetMax: true,
          kondisiPilihan: true,
          tanggalPengisian: true,
          createdAt: true,
          hasilTopsis: {
            select: {
              id: true,
              nilaiV: true,
              peringkat: true,
              kondisi: true,
              laptop: {
                select: {
                  id: true,
                  name: true,
                  brand: true,
                  price: true,
                  imageUrl: true,
                  condition: true,
                },
              },
            },
            where: { peringkat: 1, kondisi: 'baru' },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    if (profileExisting) {
      profile = profileExisting;
    } else if (user.email) {
      try {
        profile = await prisma.user.create({
          data: {
            id: user.id,
            name: (user.user_metadata?.name as string) ?? user.email.split('@')[0],
            email: user.email,
            role: (user.user_metadata?.role as string) ?? 'mahasiswa',
          },
        });
      } catch {}
    }

    consultationsSerialized = consultations.map((c) => ({
      ...c,
      budgetMin: c.budgetMin.toString(),
      budgetMax: c.budgetMax.toString(),
      hasilTopsis: c.hasilTopsis.map((h) => ({
        ...h,
        laptop: h.laptop
          ? {
              ...h.laptop,
              price: h.laptop.price.toString(),
            }
          : null,
      })),
    }));
  } catch (err) {
    console.warn('[HomePage] User profile/consultation query failed:', err);
  }

  const latestSession = consultationsSerialized[0];
  const latestBest = latestSession?.hasilTopsis[0]?.laptop;

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#09090d] text-zinc-900 dark:text-zinc-100 transition-colors overflow-x-hidden">
      <Navbar user={profile} historyCount={consultationsSerialized.length} />

      <main className="flex-grow max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-10 overflow-x-hidden">
        {/* Iklan Slider Laptop Terbaru & Terbaik (Multi-Slide, Editable by Admin) */}
        <HomeSection direction="zoom">
          <FeaturedLaptopAdBanner initialBanners={activeBanners} userEmail={profile.email} />
        </HomeSection>

        {/* Top Header Banner */}
        <HomeSection direction="right" delay={0.1}>
        <div className="relative overflow-hidden rounded-3xl bg-slate-50 dark:bg-zinc-900/90 border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-sm">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
                  Halo, {profile.name}
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 capitalize">
                  {profile.role}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
                Platform pencocokan dan rekomendasi laptop mahasiswa presisi berbasis Smart Decision Matching &amp; AI Analysis.
              </p>
            </div>
          </div>
        </div>
        </HomeSection>

        {/* Toko Service Laptop Feature Banner */}
        <HomeSection direction="left" delay={0.15}>
        <div className="relative overflow-hidden rounded-3xl bg-slate-50 dark:bg-zinc-900/90 border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 group hover:border-blue-500/40 transition">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                <Wrench className="w-3.5 h-3.5" />
                <span>Fitur Baru: Lapmatch Care Service Hub</span>
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono hidden sm:inline">
                Terverifikasi di Berbagai Kota
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
              Laptop Lemot, Panas, Layar Rusak, atau Butuh Upgrade SSD &amp; RAM?
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Temukan rekomendasi toko servis laptop terpercaya di kota Anda dengan simulasi diagnosa kerusakan cepat, estimasi biaya transparan, dan garansi pengerjaan 90 hari.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <Link
              href="/service-laptop"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs sm:text-sm transition shadow-lg shadow-blue-600/25 active:scale-95"
            >
              <Wrench className="w-4 h-4" />
              <span>Buka Toko Servis Laptop</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
        </HomeSection>

        {/* Catalog Showcase with Images */}
        <LaptopCatalog laptops={laptops} />

        {/* Riwayat Konsultasi Section */}
        <HomeSection direction="up" delay={0.2}>
        <div className="rounded-3xl bg-[#0e0e15]/80 border border-white/10 backdrop-blur-xl overflow-hidden shadow-2xl">
          <div className="px-6 py-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>Riwayat Konsultasi &amp; Rekomendasi Terakhir</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Daftar sesi kuisioner yang pernah Anda jalankan.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-600 dark:text-zinc-400 font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                {consultationsSerialized.length} Sesi
              </span>
              <Link
                href="/history"
                className="text-xs text-blue-600 dark:text-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300 font-semibold transition flex items-center gap-1"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {consultationsSerialized.length === 0 ? (
            <div className="text-center py-16 px-4">
              <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/10 mx-auto flex items-center justify-center text-zinc-400 mb-4">
                <ClipboardList className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-semibold text-white">Belum Ada Riwayat Konsultasi</h3>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto mt-1 mb-6 leading-relaxed">
                Anda belum pernah mengisi kuisioner. Dapatkan rekomendasi laptop terbaik yang dipersonalisasi dengan mengisi preferensi Anda.
              </p>
              <Link
                href="/questionnaire"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-bold text-xs transition shadow-lg shadow-blue-600/20"
              >
                Isi Kuisioner Sekarang â†’
              </Link>
            </div>
          ) : (
            <>
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-white/5">
              {consultationsSerialized.map((item) => {
                const best = item.hasilTopsis[0];
                const laptop = best?.laptop;
                const dateFormatted = new Date(item.tanggalPengisian).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white font-mono text-sm truncate">
                          {item.judul ?? `Konsultasi ${item.peruntukan}`}
                        </div>
                        <div className="text-[11px] text-blue-700 dark:text-cyan-300/90 font-mono flex items-center gap-1.5 mt-0.5 font-medium">
                          <Clock className="w-3 h-3 text-blue-600 dark:text-cyan-400 shrink-0" />
                          <span>{dateFormatted}</span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40 shrink-0">
                        {item.peruntukan}
                      </span>
                    </div>

                    {laptop ? (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getLaptopImageUrl(laptop.brand, laptop.name, laptop.imageUrl)}
                          alt={laptop.name}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-white/10 flex-shrink-0"
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 dark:text-white text-xs truncate">
                            {laptop.name}
                          </div>
                          <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-xs mt-0.5">
                            {formatRupiah(laptop.price)}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase ${
                                laptop.condition === 'second'
                                  ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20'
                                  : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20'
                              }`}
                            >
                              {laptop.condition}
                            </span>
                            {best && (
                              <span className="text-[10px] text-blue-700 dark:text-cyan-300 font-mono font-semibold">
                                Cocok: {(best.nilaiV * 100).toFixed(1)}%
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-slate-500 dark:text-zinc-500 italic text-xs">Sedang diproses</div>
                    )}

                    <Link
                      href={`/recommendation/${item.id}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-semibold text-xs transition shadow-sm min-h-[42px]"
                    >
                      <span>Lihat Hasil Rekomendasi</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-black/40 text-zinc-400 font-mono uppercase text-[11px]">
                    <th className="py-3.5 px-6">Sesi / Tanggal Pengisian</th>
                    <th className="py-3.5 px-6">Laptop Terbaik</th>
                    <th className="py-3.5 px-6">Harga</th>
                    <th className="py-3.5 px-6">Peruntukan</th>
                    <th className="py-3.5 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {consultationsSerialized.map((item) => {
                    const best = item.hasilTopsis[0];
                    const laptop = best?.laptop;
                    const dateFormatted = new Date(item.tanggalPengisian).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });

                    return (
                      <tr key={item.id} className="hover:bg-white/[0.02] transition">
                        <td className="py-4 px-6 text-xs">
                          <div className="font-bold text-white font-mono text-sm">
                            {item.judul ?? `Konsultasi ${item.peruntukan}`}
                          </div>
                          <div className="text-[11px] text-cyan-300/90 font-mono flex items-center gap-1.5 mt-1">
                            <Clock className="w-3 h-3 text-cyan-400" />
                            <span>{dateFormatted}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          {laptop ? (
                            <div className="flex items-center gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={getLaptopImageUrl(laptop.brand, laptop.name, laptop.imageUrl)}
                                alt={laptop.name}
                                className="w-10 h-10 rounded-xl object-cover border border-white/10 flex-shrink-0"
                                loading="lazy"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-white truncate max-w-[220px]">
                                  {laptop.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {isNewLaptopArrival({ name: laptop.name }) && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                      Baru
                                    </span>
                                  )}
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase ${
                                      laptop.condition === 'second'
                                        ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                                        : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                    }`}
                                  >
                                    {laptop.condition}
                                  </span>
                                  {best && (
                                    <span className="text-[10px] text-cyan-300 font-mono">
                                      Skor: {(best.nilaiV * 100).toFixed(1)}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-zinc-500 italic text-xs">Sedang diproses</span>
                          )}
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-emerald-400 text-xs">
                          {laptop ? formatRupiah(laptop.price) : 'â€”'}
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40">
                            {item.peruntukan}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Link
                            href={`/recommendation/${item.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-medium text-xs transition shadow-sm"
                          >
                            <span>Lihat Hasil</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
        </HomeSection>
      </main>

      <Footer />
    </div>
  );
}
