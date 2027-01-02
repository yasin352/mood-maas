/* Sayfa kilitlidir: içerik paket.bin içinde şifreli durur. Kodu bilen telefonda açılır, sonra internetsiz de çalışır. */
"use strict";
const SURUM = "2db3021b1f1e", TUZ = "1DFA6kDuGyYG640NG/seBQ==", TUR = 600000, ON = "mm-", KABUK = ON + "k-" + SURUM, ICERIK = ON + "i-" + SURUM, DOSYA = ["./", "kapi.js"];
const TURLER = { html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "application/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", webp: "image/webp", woff2: "font/woff2" };

/* giriş kodu ve anahtarı bu telefonda ayrı bir kasada durur. Düz yazıyla değil: telefonun dışarı vermediği bir anahtarla kapatılmış olarak. Eski sürümün düz kaydı da okunur */
const kasa = (kip, is) => new Promise((ok, h) => { const r = indexedDB.open("kapi-mm", 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onerror = () => h(r.error); r.onsuccess = () => { const d = r.result; try { const t = d.transaction("a", kip); let q; t.oncomplete = () => { d.close(); ok(q?.result); }; t.onerror = t.onabort = () => { d.close(); h(t.error); }; q = is(t.objectStore("a")); } catch (e) { d.close(); h(e); } }; });
const baytlar = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), hamOku = (a) => kasa("readonly", (b) => b.get(a));
async function kodCoz(a) { if (!a || a.kod) return a; const j = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.iv }, a.k, a.v))); return { kod: j.kod, anahtar: baytlar(j.anahtar) }; }
const anahtarOku = () => hamOku("a").then(kodCoz).catch(() => undefined);
/* uzayan iş beklenmez: şifreleyemeyen telefonda sayfa yine açılsın */
const enCok = (is, ms) => Promise.race([is, new Promise((_, h) => setTimeout(() => h(new Error("uzun sürdü")), ms))]);
async function anahtarYaz(kod, anahtar) {
  const kapali = async () => {
    const k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]), iv = crypto.getRandomValues(new Uint8Array(12)), v = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify({ kod, anahtar: btoa(String.fromCharCode(...anahtar)) })))), y = { k, iv, v };
    await kasa("readwrite", (b) => b.put(y, "b")); if ((await kodCoz(await hamOku("b"))).kod !== kod) throw new Error("geri okunmadı"); return y; // geri açıldığı görülmeden eskisinin üstüne yazılmaz
  };
  try { const y = await enCok(kapali(), 5000); await kasa("readwrite", (b) => { b.delete("b"); return b.put(y, "a"); }); } catch (h) { console.warn(h); await kasa("readwrite", (b) => b.put({ kod, anahtar }, "a")); }
}
async function anahtarYap(kod) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(kod), "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: baytlar(TUZ), iterations: TUR }, k, 256)); }

/* paketi indirir ve açar; anahtar yanlışsa OperationError verir. dene: yalnız anahtarın doğru olup olmadığına bakar */
async function paketAc(anahtar, dene) {
  let r; try { r = await fetch("paket.bin?" + SURUM, { cache: "no-store" }); } catch { throw { ag: true }; } if (!r.ok) throw { ag: true };
  const p = new Uint8Array(await r.arrayBuffer()), k = await crypto.subtle.importKey("raw", anahtar, "AES-GCM", false, ["decrypt"]), z = await crypto.subtle.decrypt({ name: "AES-GCM", iv: p.subarray(0, 12) }, k, p.subarray(12)); if (dene) return;
  const a = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), n = new DataView(a.buffer).getUint32(0), l = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + n))), c = await caches.open(ICERIK); let y = 4 + n, son;
  for (const [ad, boy] of l) { const v = new Response(a.slice(y, y + boy), { headers: { "Content-Type": TURLER[ad.split(".").pop()] || "application/octet-stream" } }); y += boy; if (ad === "index.html") son = v; else if (!ad.startsWith("kaynak/")) await c.put(ad, v); } await c.put("./", son); // sayfanın kendisi en son: yarım kalan paket açılmış sayılmaz
}
const acikMi = async () => !!(await (await caches.open(ICERIK)).match("./"));

self.addEventListener("install", (e) => e.waitUntil((async () => { await (await caches.open(KABUK)).addAll(DOSYA.map((d) => new Request(d, { cache: "reload" }))); const a = await anahtarOku(); if (a) await paketAc(a.anahtar).catch((h) => { if (h?.ag) throw new Error("paket inmedi"); }); await self.skipWaiting(); })()));
self.addEventListener("activate", (e) => e.waitUntil((async () => { try { const a = await hamOku("a"); if (a?.kod) await anahtarYaz(a.kod, a.anahtar); } catch { /* eskisi gibi durur */ } for (const k of await caches.keys()) if (k.startsWith(ON) && k !== KABUK && k !== ICERIK) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => { const s = e.request.mode === "navigate" ? "./" : e.request, o = { ignoreSearch: true }; for (const k of [ICERIK, KABUK]) { const r = await (await caches.open(k)).match(s, o); if (r) return r; } return fetch(e.request); })());
});
self.addEventListener("message", (e) => {
  const y = e.ports[0], v = e.data || {}; if (!y) return;
  e.waitUntil((async () => {
    if (v.is === "durum") { if (await acikMi()) return y.postMessage({ acik: true }); const a = await anahtarOku(); if (a) try { await paketAc(a.anahtar); return y.postMessage({ acik: true }); } catch { /* kod yeniden sorulur */ } y.postMessage({ acik: false }); }
    else if (v.is === "ac" || v.is === "dene") try { const anahtar = await anahtarYap(String(v.kod)), dene = v.is === "dene"; await paketAc(anahtar, dene); if (!dene) await anahtarYaz(String(v.kod), anahtar); y.postMessage({ acik: true }); } catch (h) { y.postMessage({ acik: false, ag: !!h?.ag }); }
    else if (v.is === "kod") y.postMessage({ kod: (await anahtarOku())?.kod || "" });
    else if (v.is === "kodYaz" && !(await anahtarOku())) await anahtarYaz(String(v.kod), await anahtarYap(String(v.kod)));
  })());
});
