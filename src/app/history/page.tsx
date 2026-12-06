'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  History as HistoryIcon,
  Search,
  Filter,
  Plus,
  Clock,
  ArrowRight,
  Trash2,
  X,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getLaptopImageUrl, formatRupiah, formatTanggal } from '@/lib/laptop-utils';

interface LaptopItem {
  id: number;
  name: string;
  brand: string;
  price: string;
  imageUrl: string | null;
  condition: string;
}

interface HasilTopsisItem {
  id: number;
  nilaiV: number;
  peringkat: number;
  laptop: LaptopItem;
}

interface ConsultationItem {
  id: number;
  judul: string | null;
  peruntukan: string;
  budgetMin: string;
  budgetMax: string;
  kondisiPilihan: string;
  frekuensiMembawa: string | null;
  createdAt: string;
  hasilTopsis: HasilTopsisItem[];
}

interface MetaData {
  total: number;
  page: number;
  perPage: number;
  lastPage: number;
}

export default function HistoryPage() {
  const [consultations, setConsultations] = useState<ConsultationItem[]>([]);
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [peruntukan, setPeruntukan] = useState('');
  const [kondisi, setKondisi] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (peruntukan) params.set('peruntukan', peruntukan);
        if (kondisi) params.set('kondisi', kondisi);
        params.set('page', page.toString());

        const res = await fetch(`/api/history?${params.toString()}`);
        if (res.status === 401) {
          window.location.href = '/login?callbackUrl=/history';
          return;
        }
        if (!res.ok) {
          throw new Error('Gagal memuat riwayat');
        }
        const json = await res.json();
        if (!ignore) {
          setConsultations(json.data);
          setMeta(json.meta);
        }
      } catch {
        if (!ignore) {
          toast.error('Gagal mengambil data riwayat.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [search, peruntukan, kondisi, page]);

  const handleDelete = async (id: number) => {
    if (!confirm('Apakah Anda yakin ingin menghapus riwayat konsultasi ini?')) return;

    try {
      const res = await fetch(`/api/recommendation/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Gagal menghapus');

      toast.success('Riwayat berhasil dihapus.');
      setConsultations((prev) => prev.filter((c) => c.id !== id));
      if (meta) setMeta((m) => (m ? { ...m, total: m.total - 1 } : m));
    } catch {
      toast.error('Terjadi kesalahan saat menghapus riwayat.');
    }
  };

  const hasFilter = search || peruntukan || kondisi;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#09090d] text-slate-900 dark:text-zinc-100">
      <Navbar historyCount={meta?.total ?? consultations.length} />

      <main className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#0e0e15]/80 border border-slate-200 dark:border-white/10 backdrop-blur-md shadow-sm dark:shadow-2xl">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">
                <HistoryIcon className="w-3.5 h-3.5" />
                <span>Riwayat Pilihan Anda</span>
              </span>
              <span className="text-xs text-slate-600 dark:text-zinc-400 font-mono">
                {meta?.total ?? consultations.length} Pencarian Tersimpan
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Riwayat Pencarian Laptop
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
              Semua hasil pencarian laptop yang pernah Anda lakukan tersimpan rapi di sini agar mudah dibuka kembali.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/questionnaire"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-semibold text-xs sm:text-sm transition shadow-lg shadow-blue-600/20 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Cari Laptop Baru</span>
            </Link>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0e0e15]/80 border border-slate-200 dark:border-white/10 backdrop-blur-sm shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama sesi atau kebutuhan..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950/90 border border-slate-300 dark:border-zinc-800 text-slate-900 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-500 text-xs focus:outline-none focus:border-blue-500 transition"
              />
              <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-3" />
            </div>

            <div className="sm:col-span-3">
              <select
                value={kondisi}
                onChange={(e) => {
                  setKondisi(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950/90 border border-slate-300 dark:border-zinc-800 text-slate-800 dark:text-zinc-300 text-xs focus:outline-none focus:border-blue-500 transition cursor-pointer"
              >
                <option value="">Semua Kondisi</option>
                <option value="keduanya">Baru &amp; Second</option>
                <option value="baru">Hanya Baru</option>
                <option value="second">Hanya Second</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={peruntukan}
                onChange={(e) => {
                  setPeruntukan(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950/90 border border-slate-300 dark:border-zinc-800 text-slate-800 dark:text-zinc-300 text-xs focus:outline-none focus:border-blue-500 transition cursor-pointer"
              >
                <option value="">Semua Kebutuhan</option>
                <option value="Kuliah">Kuliah</option>
                <option value="Programming">Programming</option>
                <option value="Desain Grafis">Desain Grafis</option>
                <option value="Gaming">Gaming</option>
                <option value="Bisnis">Bisnis</option>
              </select>
            </div>

            {hasFilter && (
              <div className="sm:col-span-1 flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPeruntukan('');
                    setKondisi('');
                    setPage(1);
                  }}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs border border-zinc-800 transition flex items-center justify-center"
                  title="Reset Filter"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* History Cards Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-64 rounded-3xl bg-[#0e0e15]/60 border border-white/5 animate-pulse"
              />
            ))}
          </div>
        ) : consultations.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#0e0e15]/80 border border-white/10">
            <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-700/60 mx-auto flex items-center justify-center text-zinc-400 mb-3">
              <HistoryIcon className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-white">
              {hasFilter ? 'Tidak Ada Sesi yang Cocok' : 'Belum Ada Riwayat Kuisioner'}
            </h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto mt-1 mb-5">
              {hasFilter
                ? 'Coba ganti kata kunci pencarian atau reset filter kondisi.'
                : 'Anda belum pernah mengisi kuisioner kebutuhan. Silakan isi kuisioner pertama Anda untuk mendapatkan rekomendasi cerdas dari Lapmatch.'}
            </p>
            {!hasFilter && (
              <Link
                href="/questionnaire"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-600 text-white font-semibold text-xs hover:from-blue-500 hover:to-sky-500 transition"
              >
                Mulai Kuisioner â†’
              </Link>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {consultations.map((item) => {
              const best = item.hasilTopsis[0];
              const laptop = best?.laptop;
              const dateFormatted = formatTanggal(item.createdAt);

              return (
                <div
                  key={item.id}
                  className="rounded-3xl bg-white dark:bg-[#0e0e15]/90 border border-slate-200 dark:border-white/10 backdrop-blur-md p-5 flex flex-col justify-between hover:border-blue-400 dark:hover:border-blue-500/40 hover:shadow-[0_4px_24px_rgba(37,99,235,0.12)] transition duration-300 space-y-4 shadow-xs"
                >
                  {/* Top Info */}
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white font-mono truncate">
                          {item.judul ?? `Konsultasi ${item.peruntukan}`}
                        </h3>
                      </div>
                      <p className="text-xs text-blue-700 dark:text-cyan-300 font-mono flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
                        <span>{dateFormatted}</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-semibold capitalize bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40 shrink-0">
                      {item.peruntukan}
                    </span>
                  </div>

                  {/* Recommended Top Laptop with Image */}
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-mono font-semibold">
                      Pilihan Terbaik:
                    </div>
                    {laptop ? (
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getLaptopImageUrl(laptop.brand, laptop.name, laptop.imageUrl)}
                          alt={laptop.name}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-white/10 flex-shrink-0"
                          loading="lazy"
                        />
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-1">
                            {laptop.name}
                          </div>
                          <div className="flex items-baseline gap-2 text-xs font-mono">
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                              {formatRupiah(laptop.price)}
                            </span>
                            {best && (
                              <span className="text-blue-700 dark:text-cyan-300 text-xs font-semibold">
                                Cocok: <strong>{(best.nilaiV * 100).toFixed(1)}%</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 dark:text-zinc-500 italic">Hasil sedang disiapkan</div>
                    )}
                  </div>

                  {/* Filter Parameter Badges */}
                  <div className="pt-3 border-t border-slate-200 dark:border-zinc-800/60">
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <span className="px-2.5 py-1 rounded bg-slate-100 dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800 text-xs font-medium">
                        ðŸ’° {Number(item.budgetMin) / 1000000} - {Number(item.budgetMax) / 1000000} Jt
                      </span>
                      <span className="px-2.5 py-1 rounded bg-slate-100 dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800 uppercase text-xs font-medium">
                        ðŸ·ï¸ {item.kondisiPilihan}
                      </span>
                      <span className="px-2.5 py-1 rounded bg-slate-100 dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800 text-xs font-medium">
                        ðŸ“… {item.frekuensiMembawa ?? 'Rutin'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-2 min-h-[40px] min-w-[40px] rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-950/20 border border-transparent hover:border-rose-900/30 transition cursor-pointer flex items-center justify-center"
                      title="Hapus Sesi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/recommendation/${item.id}`}
                      className="flex-1 min-h-[40px] py-2 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-bold text-xs transition text-center flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20"
                    >
                      <span>Lihat Hasil Rekomendasi</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
