const CACHE = "7kaih-v2";
const CDN = ["cdn.tailwindcss.com", "unpkg.com", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];
const CORS = ["https://unpkg.com/react@18/umd/react.production.min.js",
  "https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"];
const BIASA = ["https://cdn.tailwindcss.com/",
  "https://unpkg.com/@babel/standalone/babel.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.29/jspdf.plugin.autotable.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(async c => {
  const ambil = async (url, mode) => {
    const res = await fetch(url, { mode });
    if (res.ok || res.type === "opaque") await c.put(url, res);
  };
  // satu berkas gagal tidak menggagalkan yang lain
  await Promise.allSettled([
    c.add(new Request("./", { cache: "reload" })),
    c.add(new Request("index.html", { cache: "reload" })),
    ...CORS.map(u => ambil(u, "cors")),
    ...BIASA.map(u => ambil(u, "no-cors"))
  ]);
  await self.skipWaiting();
})));

// hapus simpanan lama
self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith("7kaih-") && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim())
));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  // hanya balasan yang berhasil yang disimpan
  const simpan = res => {
    if (res.ok || res.type === "opaque") {
      const salinan = res.clone();
      caches.open(CACHE).then(c => c.put(req, salinan));
    }
    return res;
  };
  const cadangan = async () =>
    (await caches.match(req, { ignoreSearch: true })) ||
    (req.mode === "navigate" ? (await caches.match("index.html")) || (await caches.match("./")) : undefined);

  if (url.origin === location.origin) {
    e.respondWith(fetch(req)
      .then(async res => res.ok ? simpan(res) : (await cadangan()) || res)
      .catch(async () => (await cadangan()) || Response.error()));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(ada => ada || fetch(req).then(simpan)));
  }
});
