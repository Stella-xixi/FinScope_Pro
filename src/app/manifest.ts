import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FinScope Pro · 量化研究工作台',
    short_name: 'FinScope Pro',
    description: '从真实行情与证据出发，生成、评测和治理可验证的量化研究看板。',
    start_url: '/',
    display: 'standalone',
    background_color: '#101216',
    theme_color: '#101216',
    icons: [
      {
        src: '/icons/finscope-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/finscope-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
