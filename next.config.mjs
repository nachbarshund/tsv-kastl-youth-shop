// Vary muss die RSC-Header von Next behalten, sonst mischt der Cache HTML und RSC-Daten
// (Klick im Header lädt dann keine Seite). Admin- und Login-Antworten dürfen nie von Browser oder CDN zwischengespeichert werden.
const noStore = [
  { key: 'Cache-Control', value: 'private, no-store, max-age=0, must-revalidate' },
  { key: 'Vary', value: 'Cookie, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch' },
];

export default {
  async headers() {
    return [
      { source: '/admin', headers: noStore },
      { source: '/admin/:path*', headers: noStore },
      { source: '/api/:path*', headers: noStore },
    ];
  },
};
