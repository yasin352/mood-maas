/* Kilitli sayfa: kod doğruysa uygulama bu telefona iner ve bir daha sormaz.
   iPhone'da Safari'nin kasası ana ekrandaki uygulamanınkinden ayrıdır; o yüzden Safari'de uygulama açılmaz, ana ekrana ekleme anlatılır (#kur adresiyle hemen, yoksa kod doğruysa). */
"use strict";
{
  const $ = (i) => document.getElementById(i), bekle = (ms) => new Promise((r) => setTimeout(r, ms)), ua = navigator.userAgent, H = document.documentElement;
  const uygulama = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), tarayici = ios && !uygulama; if (uygulama) H.classList.add("uygulama");
  const kur = () => { H.classList.add("kur"); $("kapi").hidden = true; $("kur").hidden = false; if (!/Version\/[\d.]+.*Safari\//.test(ua)) { $("bsk").hidden = false; $("ok").hidden = true; $("kopya").onclick = async () => { const a = location.origin + location.pathname + "#kur"; try { await navigator.clipboard.writeText(a); $("kopya").textContent = "Kopyalandı"; } catch { prompt("Adresi kopyala", a); } }; } scrollTo(0, 0); };
  const sor = (sw, v) => new Promise((ok, h) => { const k = new MessageChannel(), z = setTimeout(() => h(new Error("yanıt yok")), 60000); k.port1.onmessage = (e) => { clearTimeout(z); ok(e.data); }; sw.postMessage(v, [k.port2]); });
  /* yeni sürüm kuruluyorsa onun bitmesini bekler */
  async function gorevli() { const r = await navigator.serviceWorker.register("sw.js"); for (let i = 0; i < 100 && (r.installing || r.waiting || !r.active || r.active.state !== "activated"); i++) await bekle(100); return r.active; }
  const ac = () => { const n = +(sessionStorage.getItem("kapi-mm") || 0); if (n > 3) return false; sessionStorage.setItem("kapi-mm", n + 1); location.reload(); return true; };
  async function basla() {
    if (tarayici && location.hash === "#kur") return kur(); const goster = () => { $("kapi").hidden = false; };
    if (!("serviceWorker" in navigator) || !globalThis.crypto?.subtle) { goster(); $("f").hidden = true; $("b").textContent = "Bu tarayıcıda açılmıyor."; return; }
    try { const sw = await gorevli(); if (!tarayici && (await sor(sw, { is: "durum" })).acik && ac()) return; } catch (e) { console.warn(e); } goster();
    $("f").onsubmit = async (e) => {
      e.preventDefault(); const kod = $("k").value.replace(/\D/g, ""); if (!kod) return $("k").focus(); $("d").disabled = true; $("d").textContent = "Açılıyor"; $("b").textContent = "";
      try { const y = await sor(await gorevli(), { is: tarayici ? "dene" : "ac", kod }); if (y.acik) { if (tarayici) return kur(); sessionStorage.removeItem("kapi-mm"); location.reload(); return; } $("b").textContent = y.ag ? "İnternet yok, bağlanınca dene." : "Kod yanlış."; } catch { $("b").textContent = "Olmadı, bir daha dene."; } $("d").disabled = false; $("d").textContent = "Aç";
    };
  }
  basla();
}
