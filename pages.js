// =====================================================================
// OPUS MARKET — alohida sahifalar: mahsulot sahifasi (#p-12) va kompyuter yig'ish (#yigish)
// app.js dan keyin yuklanadi va uning umumiy funksiyalaridan foydalanadi.
// =====================================================================

const PG = { ret: null, pushed: false };
const pagesOpen = () => document.body.classList.contains("pp-open") || document.body.classList.contains("bp-open");

function pageShow(cls, el) {
  if (!pagesOpen() && !document.body.classList.contains("acc-open")) PG.ret = { y: scrollY };
  closeAll(false, true);
  if (typeof closeAccount === "function") closeAccount();
  document.body.classList.remove("pp-open", "bp-open");
  $$(".pg-page").forEach((x) => (x.hidden = x !== el));
  document.body.classList.add(cls);
  el.classList.remove("pg-enter"); void el.offsetWidth; el.classList.add("pg-enter");
  scrollTo({ top: 0 });
}
function closePages(restore) {
  if (!pagesOpen()) return;
  document.body.classList.remove("pp-open", "bp-open");
  $$(".pg-page").forEach((x) => (x.hidden = true));
  $("#ppBar").classList.remove("show");
  if (restore && PG.ret) requestAnimationFrame(() => scrollTo({ top: PG.ret.y }));
}
// "Orqaga": sahifani o'zimiz ochgan bo'lsak — brauzer tarixida orqaga, aks holda katalogga
function pageBack() {
  if (PG.pushed) { PG.pushed = false; history.back(); return; }
  history.replaceState(null, "", location.pathname + location.search);
  closePages(true);
}
function pagePush(hash) {
  if (location.hash === hash) return;
  if (pagesOpen()) history.replaceState(null, "", hash);
  else { history.pushState(null, "", hash); PG.pushed = true; }
}

addEventListener("hashchange", () => {
  const h = location.hash;
  const m = h.match(/^#(?:p|product)-(\d+)$/);
  if (m) { if (byId(+m[1])) openProduct(+m[1]); return; }
  if (h === "#yigish") { openBuilder(); return; }
  if (!pagesOpen()) return;
  PG.pushed = false;
  closePages(!h || h === "#");
  const t = h.length > 1 && document.getElementById(h.slice(1));
  if (t) requestAnimationFrame(() => t.scrollIntoView());
});
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-pgback]")) { e.preventDefault(); pageBack(); }
});

// ---------------------------------------------------------------------
// Mahsulot sahifasi
// ---------------------------------------------------------------------
// Qaysi toifaga qaysi aksessuarlar mos keladi ("Shu bilan birga olishadi")
const TOGETHER = {
  laptop: ["mouse", "audio", "storage", "keyboard"],
  pc: ["monitor", "keyboard", "mouse", "audio"],
  monitor: ["keyboard", "mouse", "pc", "audio"],
  keyboard: ["mouse", "monitor", "audio"],
  mouse: ["keyboard", "audio", "monitor"],
  audio: ["mouse", "keyboard", "gaming"],
  parts: ["parts", "storage", "monitor"],
  storage: ["storage", "laptop", "parts"],
  gaming: ["audio", "monitor", "gaming"],
};
const inStock = (p) => (p.stock || 0) > 0;
function togetherFor(p) {
  const cats = TOGETHER[p.cat] || [];
  const out = [];
  cats.forEach((c) => {
    const best = PRODUCTS.filter((x) => x.cat === c && x.id !== p.id && inStock(x) && !out.includes(x)).sort((a, b) => (b.popular || 0) - (a.popular || 0))[0];
    if (best) out.push(best);
  });
  return out.slice(0, 4);
}
function similarFor(p) {
  return PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id)
    .sort((a, b) => inStock(b) - inStock(a) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
    .slice(0, 8);
}

function showProductPage(p) {
  const page = $("#productPage");
  pagePush("#p-" + p.id);
  pageShow("pp-open", page);
  const c = catOf(p) || {};
  $("#ppCrumbs").innerHTML = `<a href="#hero" data-pgback>Bosh sahifa</a><i>/</i><a href="#products" data-ppcat="${esc(p.cat)}">${esc(c.name || "Mahsulotlar")}</a><i>/</i><span>${esc(p.name)}</span>`;
  const tog = togetherFor(p), sim = similarFor(p);
  const totalT = tog.reduce((s, x) => s + x.price, p.price);
  $("#ppTogether").hidden = !tog.length;
  $("#ppTogether").innerHTML = tog.length ? `<div class="pp-h"><div><small>To'plam</small><h3>Shu bilan birga olishadi</h3></div></div>
    <div class="pp-bundle">
      <div class="pp-bn-list">${[p, ...tog].map((x, i) => `${i ? '<span class="pp-plus">+</span>' : ""}<button class="pp-bn${i ? "" : " me"}" ${i ? `data-tp="${x.id}"` : ""}><span class="pp-bn-img"><img src="${pImg(x, 300)}" alt="" loading="lazy" onerror="imgFail(this)" /></span><b>${esc(x.name)}</b><em>${fmt(x.price)}</em></button>`).join("")}</div>
      <div class="pp-bn-sum"><small>${tog.length + 1} ta mahsulot birga</small><b>${fmt(totalT)}</b><span>yoki ${fmt(totalT / 12)}/oy · 12 oy</span><button class="btn btn-primary" id="ppBundleAdd">Hammasini savatga</button></div>
    </div>` : "";
  $("#ppSimilar").hidden = !sim.length;
  $("#ppSimilar").innerHTML = sim.length ? `<div class="pp-h"><div><small>${esc(c.name || "")}</small><h3>O'xshash mahsulotlar</h3></div><a href="#products" class="pp-all" data-ppcat="${esc(p.cat)}">Hammasini ko'rish →</a></div>
    <div class="pp-grid product-grid">${sim.map(productCard).join("")}</div>` : "";
  $$("#ppSimilar .card").forEach((x) => x.classList.remove("pre"));
  $$("#ppSimilar .card-img img").forEach((im) => {
    const done = () => { im.classList.add("loaded"); im.closest(".card-img").classList.remove("skeleton"); };
    if (im.complete && im.naturalWidth) done(); else { im.addEventListener("load", done); im.addEventListener("error", done); }
  });
  const ba = $("#ppBundleAdd");
  if (ba) ba.addEventListener("click", (e) => {
    let n = 0; [p, ...tog].forEach((x) => { if (!state.cart.some((y) => y.id === x.id) && inStock(x) && addToCart(x.id, 1, null, true)) n++; });
    toast(n ? `✅ ${n} ta mahsulot savatga qo'shildi` : "✓ Hammasi allaqachon savatda");
  });
  // Pastki yopishqoq panel: asosiy "Savatga" tugmasi ko'rinmay qolganda chiqadi
  const bar = $("#ppBar");
  bar.innerHTML = `<div class="container pp-bar-in"><img src="${pImg(p, 160)}" alt="" onerror="this.remove()" /><span><b>${esc(p.name)}</b><small>${fmt(p.price)}${p.old > p.price ? ` <s>${fmt(p.old)}</s>` : ""}</small></span>
    <button class="btn btn-ghost" data-ppbuy>Hozir sotib olish</button><button class="btn btn-primary" data-ppadd ${inStock(p) ? "" : "disabled"}>${inStock(p) ? "Savatga qo'shish" : "Tugagan"}</button></div>`;
  $("[data-ppadd]", bar).onclick = () => $("#pmAdd").click();
  $("[data-ppbuy]", bar).onclick = () => $("#pmBuy").click();
  bar.classList.remove("show");
  document.title = p.name + " — OPUS MARKET";
}
$("#productPage").addEventListener("click", (e) => {
  const cat = e.target.closest("[data-ppcat]");
  if (cat) {
    e.preventDefault();
    PG.pushed = false;
    history.replaceState(null, "", location.pathname + location.search);
    closePages();
    setCat(cat.dataset.ppcat);
    requestAnimationFrame(() => $("#products").scrollIntoView());
    return;
  }
  const card = e.target.closest("#ppSimilar .card");
  if (!card) return;
  const id = +card.dataset.id;
  if (e.target.closest("[data-add]")) addToCart(id, 1, e.target.closest("[data-add]"));
  else if (e.target.closest("[data-cmp]")) toggleCompare(id);
  else if (e.target.closest("[data-open]")) openProduct(id);
});
// Asosiy "Savatga" tugmasi ekrandan chiqib ketganda — pastki panel
addEventListener("scroll", () => {
  if (!document.body.classList.contains("pp-open")) return;
  const add = $("#pmAdd"); if (!add) return;
  $("#ppBar").classList.toggle("show", add.getBoundingClientRect().bottom < 60);
}, { passive: true });
// Sahifa yopilganda sarlavha qaytadi
const PG_TITLE = document.title;
new MutationObserver(() => { if (!pagesOpen()) document.title = PG_TITLE; }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

// ---------------------------------------------------------------------
// Kompyuter yig'ish (konfigurator)
// ---------------------------------------------------------------------
const SI = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const B_SLOTS = [
  { k: "cpu", t: "Protsessor", hint: "Kompyuterning \"miyasi\"", ic: SI('<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'),
    m: (p) => p.cat === "parts" && /\b(Core i\d|Ryzen|Xeon)\b/i.test(p.name) },
  { k: "mb", t: "Ona plata", hint: "Hamma qismlar ulanadigan asos", ic: SI('<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="5" height="5"/><path d="M15 7h2M15 10h2M7 15h10M7 18h6"/>'),
    m: (p) => p.cat === "parts" && /\b[ZBXH]\d{3}\b|motherboard|ona plata/i.test(p.name) },
  { k: "gpu", t: "Videokarta", hint: "O'yin va grafika kuchi", ic: SI('<rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="9" cy="12" r="2.6"/><circle cx="16" cy="12" r="2.6"/><path d="M4 17v3"/>'),
    m: (p) => p.cat === "parts" && /RTX|GTX|GT \d|Radeon|GeForce|Arc A\d/i.test(p.name) && !/Ryzen/i.test(p.name) },
  { k: "ram", t: "Operativ xotira", hint: "Bir vaqtda ko'p ish uchun", ic: SI('<rect x="2" y="7" width="20" height="9" rx="1.5"/><path d="M6 10v3M10 10v3M14 10v3M18 10v3M5 16v2M19 16v2"/>'),
    m: (p) => p.cat === "parts" && /\bDDR\d/i.test(p.name) },
  { k: "ssd", t: "Disk", hint: "Fayllar va o'yinlar uchun joy", ic: SI('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="16" cy="12" r="2"/><path d="M6 9h5M6 12h4"/>'),
    m: (p) => p.cat === "storage" && /NVMe|SSD|BarraCuda|A400|HDD/i.test(p.name) && !/Portable|Passport|Expansion|microSD|fleshka/i.test(p.name) },
  { k: "psu", t: "Blok pitaniya", hint: "Hamma qismlarni quvvatlaydi", ic: SI('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="3.2"/><path d="M15 9h3M15 12h3M15 15h3"/>'),
    m: (p) => p.cat === "parts" && /\b\d{3,4}\s?W\b/i.test(p.name) },
  { k: "cool", t: "Sovutish", hint: "Protsessor qizib ketmasligi uchun", ic: SI('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c0-3 1-5.4 3.4-5.4M13.6 12c3 0 5.4 1 5.4 3.4M12 13.6c0 3-1 5.4-3.4 5.4M10.4 12c-3 0-5.4-1-5.4-3.4"/>'),
    m: (p) => p.cat === "parts" && /Noctua|NH-|cooler|kuler|AIO|Kraken/i.test(p.name) },
];
const spec = (p, re) => { if (!p || !p.specs) return ""; const k = Object.keys(p.specs).find((x) => re.test(x)); return k ? String(p.specs[k]) : ""; };
const normSock = (s) => { s = String(s || "").toUpperCase().replace(/\s+/g, ""); const m = s.match(/LGA\d{4}|AM[45]/); return m ? m[0] : null; };
function sockOf(p, k) {
  if (!p) return null;
  const s = normSock(spec(p, /soket|razyom/i));
  if (s) return s;
  if (k === "cpu") return /i\d-1[2-4]\d{3}/i.test(p.name) ? "LGA1700" : /i\d-[89]\d{3}/i.test(p.name) ? "LGA1151" : /Ryzen \d \d{4}/i.test(p.name) ? (+p.name.match(/Ryzen \d (\d)\d{3}/i)[1] >= 7 ? "AM5" : "AM4") : null;
  return /\b[ZBH](3[67]0|390|360)\b/.test(p.name) ? "LGA1151" : /\b[ZBH](6[69]0|7[69]0)\b/.test(p.name) ? "LGA1700" : /\b[BX](4[57]0|5[57]0)\b/.test(p.name) ? "AM4" : /\b[BX](6[57]0|8[57]0)\b/.test(p.name) ? "AM5" : null;
}
const ddrOf = (p) => { if (!p) return null; const m = (spec(p, /turi|xotira/i) + " " + p.name).match(/DDR(\d)/i); return m ? m[1] : null; };
const wattOf = (s) => { const m = String(s || "").match(/(\d{2,4})\s?W/i); return m ? +m[1] : 0; };
function pcPower(b) {
  const P = (k) => b[k] && byId(b[k]);
  const cpu = P("cpu"), gpu = P("gpu");
  const cpuW = cpu ? wattOf(spec(cpu, /tdp|quvvat/i)) || 95 : 0;
  const gpuW = gpu ? wattOf(spec(gpu, /^quvvat$/i)) || 150 : 0;
  const draw = cpuW + gpuW + (Object.keys(b).length ? 90 : 0);
  const gpuRec = gpu ? wattOf(spec(gpu, /tavsiya/i)) : 0;
  const rec = Math.max(gpuRec, Math.ceil((draw * 1.35) / 50) * 50);
  return { draw, rec, cpuW, gpuW };
}
// Tanlangan qismlar bo'yicha moslik tekshiruvi: [{t, ok|bad|wait, s}]
function pcChecks(b) {
  const P = (k) => b[k] && byId(b[k]);
  const cpu = P("cpu"), mb = P("mb"), ram = P("ram"), psu = P("psu"), cool = P("cool");
  const R = [];
  const cs = sockOf(cpu, "cpu"), ms = sockOf(mb, "mb");
  R.push(!cpu || !mb ? { t: "Razyom (soket)", st: "wait", s: "Protsessor va ona plata tanlang" } : cs && ms && cs !== ms ? { t: "Razyom (soket)", st: "bad", s: `Protsessor ${cs}, ona plata ${ms} — mos emas` } : { t: "Razyom (soket)", st: "ok", s: cs ? `Ikkalasi ham ${cs}` : "Nomuvofiqlik topilmadi" });
  const need = ms === "LGA1151" || ms === "AM4" ? "4" : ms === "AM5" ? "5" : ddrOf(mb), r = ddrOf(ram);
  R.push(!mb || !ram ? { t: "Xotira turi", st: "wait", s: "Ona plata va xotira tanlang" } : need && r && need !== r ? { t: "Xotira turi", st: "bad", s: `Ona plata DDR${need}, tanlangan xotira DDR${r}` } : { t: "Xotira turi", st: "ok", s: r ? `DDR${r} — mos` : "Nomuvofiqlik topilmadi" });
  const pw = pcPower(b), w = psu ? wattOf(spec(psu, /quvvat/i) || psu.name) : 0;
  R.push(!psu ? { t: "Blok quvvati", st: "wait", s: pw.draw ? `Tavsiya: kamida ${pw.rec}W` : "Blok pitaniya tanlang" } : w && w < pw.rec ? { t: "Blok quvvati", st: "bad", s: `${w}W kam — kamida ${pw.rec}W kerak` } : { t: "Blok quvvati", st: "ok", s: `${w}W — yetarli (zaxira bilan)` });
  const cl = spec(cool, /soket/i).toUpperCase().replace(/\s+/g, "");
  R.push(!cool || !cpu ? { t: "Sovutish", st: "wait", s: "Protsessor va sovutish tanlang" } : cs && cl && !cl.includes(cs) && !(cs.startsWith("AM") && cl.includes("AM4/AM5")) ? { t: "Sovutish", st: "bad", s: `Kuler ${cs} razyomini qo'llamaydi` } : { t: "Sovutish", st: "ok", s: "Protsessorga mos" });
  return R;
}
// Variant ro'yxatida: shu qism hozirgi tanlovga mos keladimi
function fitNote(k, p, b) {
  const t = { ...b, [k]: p.id };
  const bad = pcChecks(t).filter((x) => x.st === "bad");
  return bad.length ? bad[0].s : "";
}
const B_KEY = "site_build";
function openBuilder() {
  const page = $("#builderPage");
  pagePush("#yigish");
  pageShow("bp-open", page);
  document.title = "Kompyuter yig'ish — OPUS MARKET";
  drawBuilder();
}
function drawBuilder(openK) {
  const b = store.get(B_KEY, {});
  Object.keys(b).forEach((k) => { if (!byId(b[k])) delete b[k]; });
  const items = B_SLOTS.map((s) => ({ s, p: b[s.k] && byId(b[s.k]) }));
  const n = items.filter((x) => x.p).length, sum = items.reduce((a, x) => a + (x.p ? x.p.price : 0), 0);
  const checks = pcChecks(b), bad = checks.filter((x) => x.st === "bad").length, pw = pcPower(b);
  const psu = b.psu && byId(b.psu), psuW = psu ? wattOf(spec(psu, /quvvat/i) || psu.name) : 0;
  $("#bpSlots").innerHTML = items.map(({ s, p }, i) => {
    const L = PRODUCTS.filter(s.m).sort((x, y) => inStock(y) - inStock(x) || x.price - y.price);
    const open = openK === s.k;
    return `<div class="bp-slot${p ? " on" : ""}${open ? " open" : ""}" style="--i:${i}">
      <button class="bp-row" data-bslot="${s.k}" aria-expanded="${open}">
        <span class="bp-ic">${p ? `<img src="${pImg(p, 200)}" alt="" onerror="this.remove()" />` : s.ic}</span>
        <span class="bp-tx"><small>${String(i + 1).padStart(2, "0")} · ${s.t}</small><b>${p ? esc(p.name) : s.hint}</b></span>
        ${p ? `<em>${fmt(p.price)}</em><i class="bp-x" data-bunset="${s.k}" role="button" aria-label="Olib tashlash">✕</i>` : `<span class="bp-pick">${L.length ? "Tanlash" : "Yo'q"}</span>`}
      </button>
      ${open ? `<div class="bp-opts">${L.length ? L.map((x) => { const out = !inStock(x), note = fitNote(s.k, x, b); return `<button class="bp-opt${b[s.k] === x.id ? " sel" : ""}${note ? " warn" : ""}" data-bpick="${x.id}" ${out ? "disabled" : ""}>
          <span class="bp-o-img"><img src="${pImg(x, 300)}" alt="" loading="lazy" onerror="imgFail(this)" /></span>
          <b>${esc(x.name)}</b><small>${esc(Object.values(x.specs || {}).slice(0, 2).join(" · "))}</small>
          <span class="bp-o-f">${out ? `<i class="no">Tugagan</i>` : note ? `<i class="no" title="${esc(note)}">⚠ ${esc(note)}</i>` : `<i class="yes">✓ Mos</i>`}<em>${fmt(x.price)}</em></span></button>`; }).join("")
        : `<p class="bp-empty">Hozircha bu bo'limda mahsulot yo'q — operatorimiz buyurtma asosida topib beradi.</p>`}</div>` : ""}
    </div>`;
  }).join("");
  const pct = Math.round((n / B_SLOTS.length) * 100);
  const load = psuW ? Math.min(100, Math.round((pw.draw / psuW) * 100)) : 0;
  $("#bpSum").innerHTML = `<div class="bp-prog"><span style="--p:${pct}%"><b>${n}/${B_SLOTS.length}</b></span><div><small>Tayyorlik</small><b>${n === B_SLOTS.length ? "To'liq yig'ildi" : n ? "Davom eting" : "Boshlang"}</b></div></div>
    <div class="bp-total"><small>Jami narx</small><b>${fmt(sum)}</b><span>${sum ? `yoki ${fmt(sum / 12)}/oy · 0% · 12 oy` : "Qismlarni tanlang"}</span></div>
    <div class="bp-pw"><div class="bp-pw-h"><small>Taxminiy quvvat sarfi</small><b>${pw.draw ? "≈ " + pw.draw + "W" : "—"}</b></div>
      <div class="bp-pw-bar${load > 80 ? " hot" : ""}"><i style="width:${psuW ? load : 0}%"></i></div>
      <small class="muted">${psuW ? `Blok: ${psuW}W · yuklama ${load}%` : pw.draw ? `Tavsiya etilgan blok: ${pw.rec}W` : "Protsessor va videokarta tanlang"}</small></div>
    <ul class="bp-checks">${checks.map((c) => `<li class="${c.st}"><span>${c.st === "ok" ? "✓" : c.st === "bad" ? "!" : "·"}</span><div><b>${c.t}</b><small>${esc(c.s)}</small></div></li>`).join("")}</ul>
    <button class="btn btn-primary btn-block" data-ball ${n ? "" : "disabled"}>Hammasini savatga${n ? ` (${n})` : ""}</button>
    <a class="btn btn-ghost btn-block" href="https://t.me/opussmarketbot" target="_blank" rel="noopener">Operator bilan maslahatlashish</a>
    ${n ? `<button class="bp-clear" data-bclear>Tozalash</button>` : ""}
    <p class="bp-note">${bad ? "Nomuvofiq qismlar bor — almashtiring yoki operatordan so'rang." : "Moslik razyom, xotira turi, blok quvvati va kuler bo'yicha tekshiriladi."}</p>`;
}
$("#builderPage").addEventListener("click", (e) => {
  const b = store.get(B_KEY, {});
  const un = e.target.closest("[data-bunset]");
  if (un) { e.stopPropagation(); delete b[un.dataset.bunset]; store.set(B_KEY, b); sfx && sfx("remove"); drawBuilder(); return; }
  const pk = e.target.closest("[data-bpick]");
  if (pk) {
    const slot = pk.closest(".bp-slot").querySelector("[data-bslot]").dataset.bslot;
    b[slot] = +pk.dataset.bpick; store.set(B_KEY, b); sfx && sfx("add");
    // Keyingi bo'sh bo'limni avtomatik ochamiz
    const next = B_SLOTS.find((s) => !b[s.k] && PRODUCTS.some(s.m));
    drawBuilder(next && next.k);
    const el = next && $(`[data-bslot="${next.k}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  const sl = e.target.closest("[data-bslot]");
  if (sl) { const k = sl.dataset.bslot; drawBuilder(sl.closest(".bp-slot").classList.contains("open") ? null : k); return; }
  if (e.target.closest("[data-bclear]")) { store.set(B_KEY, {}); drawBuilder(); return; }
  if (e.target.closest("[data-ball]")) {
    let ok = 0; Object.values(b).forEach((id) => { if (!state.cart.some((x) => x.id === id) && addToCart(id, 1, null, true)) ok++; });
    toast(ok ? `✅ ${ok} ta qism savatga qo'shildi` : "✓ Hammasi allaqachon savatda");
    renderCart(); openLayer($("#cartDrawer"));
  }
});

// ---------------------------------------------------------------------
// Footer: ish vaqti (hozir ochiqmi), ijtimoiy tarmoqlar, yordam havolalari
// ---------------------------------------------------------------------
(function footerLive() {
  const st = $("#ftOpen");
  const tick = () => {
    if (!st) return;
    const t = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
    const h = t.getHours() + t.getMinutes() / 60, open = h >= 9 && h < 21;
    st.className = "ft-open " + (open ? "on" : "off");
    st.textContent = open ? "Hozir ochiq · 21:00 gacha" : "Hozir yopiq · 09:00 da ochiladi";
  };
  tick(); setInterval(tick, 60000);
  const so = SETTINGS.social || {};
  const tg = so.tgChannel && String(so.tgChannel).replace(/^@|https?:\/\/t\.me\//g, ""), ig = so.instagram && String(so.instagram).replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, "").replace(/\/$/, "");
  $$(".ft-soc [data-soc]").forEach((a) => {
    const k = a.dataset.soc, href = k === "tg" ? (tg ? "https://t.me/" + tg : "https://t.me/opussmarketbot") : k === "ig" ? (ig ? "https://instagram.com/" + ig : "") : "";
    if (!href) { a.remove(); return; }
    a.href = href;
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-fsgo]"); if (!a) return;
    const t = $(`.fs-tab[data-fs="${a.dataset.fsgo}"]`);
    if (t) setTimeout(() => t.click(), 350);
  });
})();

// Sahifa havola bilan ochilgan bo'lsa (#p-12, #yigish) — katalog yuklangach ochamiz
(function deepLink() {
  const h = location.hash;
  const m = h.match(/^#(?:p|product)-(\d+)$/);
  if (!m && h !== "#yigish") return;
  let n = 0;
  const go = () => {
    if (m && !byId(+m[1]) && ++n < 30) return setTimeout(go, 200);
    if (m && byId(+m[1])) { openProduct(+m[1]); PG.pushed = false; }
    else if (h === "#yigish") { openBuilder(); PG.pushed = false; }
  };
  setTimeout(go, 400);
})();

// Katalog: "Yana ko'rsatish"
$("#moreProducts").addEventListener("click", () => { shownN += PAGE_N(); renderProducts(); });

// Pastki xarid paneli ko'ringanda suzuvchi tugmalar uning ustiga ko'tariladi
new MutationObserver(() => document.body.classList.toggle("ppbar-on", $("#ppBar").classList.contains("show") && document.body.classList.contains("pp-open")))
  .observe($("#ppBar"), { attributes: true, attributeFilter: ["class"] });
