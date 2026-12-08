import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lapmatch - Rekomendasi Laptop Cerdas',
    short_name: 'Lapmatch',
    description:
      'Platform Rekomendasi Laptop Cerdas Mahasiswa Berbasis AI & Algoritma Multi-Kriteria Presisi',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0a0f1d',
    theme_color: '#2563eb',
    lang: 'id',
    categories: ['shopping', 'utilities', 'education'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
