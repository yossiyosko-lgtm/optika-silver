(function () {
  const API = window.OPTIKA_API;
  const CACHE = "optika_settings_v1";
  let S = window.OPTIKA_DEFAULTS;
  try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c) S = optikaMerge(window.OPTIKA_DEFAULTS, c); } catch {}

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), S);
  const safeUrl = (u) => (/^(https?:|mailto:|tel:)/i.test(String(u || "").trim()) ? String(u).trim() : "");
  const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const DAYS_SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

  window.optikaLogoSVG = function () {
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5f6f8"/><stop offset=".35" stop-color="#aeb3bb"/><stop offset=".6" stop-color="#7b8089"/><stop offset="1" stop-color="#e2e4e8"/></linearGradient></defs>
      <circle cx="32" cy="32" r="30.5" fill="none" stroke="url(#lg)" stroke-width="1"/>
      <circle cx="32" cy="32" r="27" fill="none" stroke="url(#lg)" stroke-width=".4" opacity=".6"/>
      <circle cx="21.5" cy="35" r="8.2" fill="none" stroke="url(#lg)" stroke-width="2"/>
      <circle cx="42.5" cy="35" r="8.2" fill="none" stroke="url(#lg)" stroke-width="2"/>
      <path d="M29.6 33.6c1.4-2.2 3.4-2.2 4.8 0" fill="none" stroke="url(#lg)" stroke-width="1.6"/>
      <path d="M13.4 33 9 30.2M50.6 33 55 30.2" stroke="url(#lg)" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M32 11.5l1.6 4.2 4.2 1.6-4.2 1.6L32 23.1l-1.6-4.2-4.2-1.6 4.2-1.6z" fill="url(#lg)"/></svg>`;
  };

  function logoHTML() {
    const b = S.brand;
    const mark = safeUrl(b.logoUrl) ? `<img src="${esc(b.logoUrl)}" alt="${esc(b.name)}">` : optikaLogoSVG();
    const names = b.showNameNextToLogo || !safeUrl(b.logoUrl) ? `<span class="names"><span class="he">${esc(b.name)}</span><span class="en">${esc(b.nameLatin)}</span></span>` : "";
    return mark + names;
  }

  function applyTheme() {
    const t = S.theme, r = document.documentElement.style;
    r.setProperty("--bg", t.bg); r.setProperty("--surface", t.surface); r.setProperty("--text", t.text);
    r.setProperty("--muted", t.muted); r.setProperty("--accent", t.accent); r.setProperty("--accent2", t.accent2);
    r.setProperty("--gold", t.gold); r.setProperty("--radius", (Number(t.radius) || 0) + "px");
    r.setProperty("--logo-h", (Number(S.brand.logoHeight) || 44) + "px");
  }

  function render() {
    applyTheme();
    document.title = S.seo.title || S.brand.name;
    const md = document.querySelector('meta[name="description"]'); if (md) md.content = S.seo.description || "";
    if (safeUrl(S.brand.faviconUrl)) $("#favicon").href = S.brand.faviconUrl;

    document.querySelectorAll("[data-t]").forEach((el) => { const v = get(el.dataset.t); el.textContent = v ?? ""; });
    document.querySelectorAll("[data-sec]").forEach((el) => { el.hidden = S.sections[el.dataset.sec] === false; });
    $("#logo").innerHTML = logoHTML(); $("#logoFoot").innerHTML = logoHTML();

    const navKeys = ["about", "services", "collection", "booking", "payment", "contact"];
    $("#nav").innerHTML = navKeys.filter((k) => S.sections[k] !== false).map((k) => `<a href="#${k}">${esc(S.nav[k])}</a>`).join("");

    $("#heroBg").style.backgroundImage = `url("${encodeURI(S.hero.image)}")`;
    $("#hero").style.setProperty("--ov", S.hero.overlay ?? 0.6);
    $("#facts").innerHTML = [
      [S.contact.address, "כתובת"],
      [hoursSummary(), "שעות פתיחה"],
      [S.contact.phone, "טלפון"],
    ].filter((x) => x[0]).map(([v, l]) => `<div><b>${esc(v)}</b>${esc(l)}</div>`).join("");

    const mq = (S.marquee || []).map((w) => `<span>${esc(w)}</span>`).join("");
    $("#mqTrack").innerHTML = mq + mq;

    $("#aboutImg").src = S.about.image; $("#aboutImg").alt = S.about.title;
    $("#features").innerHTML = (S.about.features || []).map((f) => `<li>${esc(f)}</li>`).join("");

    $("#svcGrid").innerHTML = (S.services.items || []).map((s, i) =>
      `<div class="svc rv"><div class="num">${String(i + 1).padStart(2, "0")}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("");

    $("#colGrid").innerHTML = (S.collection.items || []).map((c) =>
      `<div class="card rv"><img src="${esc(c.image)}" alt="${esc(c.title)}" loading="lazy"><div class="cap"><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></div>`).join("");

    const brands = S.brands.items || [];
    $("#brandsRow").innerHTML = brands.map((b) => safeUrl(b.logo) ? `<img src="${esc(b.logo)}" alt="${esc(b.name)}">` : `<span>${esc(b.name)}</span>`).join("");
    if (!brands.length) $("#brands").hidden = true;

    $("#bookImg").src = S.booking.image;
    renderServices(); renderDays();

    // payment
    const opts = (S.payment.options || []).filter((o) => safeUrl(o.url) || o.phone);
    $("#payGrid").innerHTML = opts.length ? opts.map((o) => `
      <div class="pay rv"><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p>
      ${o.phone ? `<div class="num" dir="ltr">${esc(o.phone)}</div>` : ""}
      ${safeUrl(o.url) ? `<a class="btn btn-silver" href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.buttonLabel)}</a>`
        : `<button class="btn btn-ghost" data-copy="${esc(o.phone)}">העתקת המספר</button>`}</div>`).join("")
      : `<div class="pay rv"><p>${esc(S.payment.fallback)}</p>${S.contact.phone ? `<a class="btn btn-ghost" href="tel:${esc(S.contact.phone.replace(/[^\d+]/g, ""))}">${esc(S.contact.callLabel)}</a>` : ""}</div>`;
    $("#payNote").textContent = S.payment.note ? "🔒 " + S.payment.note : "";

    // contact
    const c = S.contact, tel = (c.phone || "").replace(/[^\d+]/g, "");
    const rows = [];
    if (c.address) rows.push(["כתובת", esc(c.address)]);
    if (c.phone) rows.push(["טלפון", `<a href="tel:${esc(tel)}" dir="ltr">${esc(c.phone)}</a>`]);
    if (c.email) rows.push(["אימייל", `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`]);
    rows.push(["שעות פתיחה", `<div class="hours">${hoursRows()}</div>${c.hoursNote ? `<div class="muted" style="margin-top:.5rem">${esc(c.hoursNote)}</div>` : ""}`]);
    $("#info").innerHTML = rows.map(([l, v]) => `<div class="row"><span>${l}</span><div>${v}</div></div>`).join("");
    const wa = c.whatsapp ? `https://wa.me/${String(c.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(c.whatsappText || "")}` : "";
    const q = encodeURIComponent(c.mapQuery || c.address || "");
    $("#quick").innerHTML = [
      c.phone && `<a class="btn btn-ghost" href="tel:${esc(tel)}">${esc(c.callLabel)}</a>`,
      wa && `<a class="btn btn-ghost" href="${wa}" target="_blank" rel="noopener">${esc(c.whatsappLabel)}</a>`,
      q && `<a class="btn btn-ghost" href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener">${esc(c.wazeLabel)}</a>`,
      q && `<a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">${esc(c.mapsLabel)}</a>`,
    ].filter(Boolean).join("");
    $("#map").innerHTML = q ? `<iframe loading="lazy" title="מפה" src="https://www.google.com/maps?q=${q}&output=embed"></iframe>` : "";
    $("#map").hidden = !q;
    $("#waFloat").href = wa || "#contact";
    if (!wa) $("#waFloat").hidden = true;
    $("#social").innerHTML = [
      safeUrl(c.instagram) && `<a href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a>`,
      safeUrl(c.facebook) && `<a href="${esc(c.facebook)}" target="_blank" rel="noopener">Facebook</a>`,
    ].filter(Boolean).join("");
    $("#year").textContent = new Date().getFullYear();
    observe();
  }

  function hoursRows() {
    const h = S.booking.hours || {};
    return [0, 1, 2, 3, 4, 5, 6].map((d) => {
      const x = h[d] || {};
      return `<span>${DAYS[d]}</span><span dir="ltr" style="text-align:right">${x.enabled && x.open ? `${esc(x.open)}–${esc(x.close)}` : "סגור"}</span>`;
    }).join("");
  }
  function hoursSummary() {
    const h = S.booking.hours || {};
    const open = [0, 1, 2, 3, 4, 5, 6].filter((d) => h[d]?.enabled && h[d]?.open);
    if (!open.length) return "";
    const same = open.every((d) => h[d].open === h[open[0]].open && h[d].close === h[open[0]].close);
    const consecutive = open.every((d, i) => i === 0 || d === open[i - 1] + 1);
    if (same && consecutive) return `${DAYS_SHORT[open[0]]}–${DAYS_SHORT[open[open.length - 1]]} · \u2066${h[open[0]].open}–${h[open[0]].close}\u2069`;
    return open.map((d) => DAYS_SHORT[d]).join(" ") + " · \u2066" + h[open[0]].open + "–" + h[open[0]].close + "\u2069";
  }

  // ---------- booking ----------
  const st = { service: "", date: "", slot: null };
  function renderServices() {
    const list = S.booking.services || [];
    if (!st.service || !list.includes(st.service)) st.service = list[0] || "";
    $("#svcChips").innerHTML = list.map((s) => `<button type="button" class="chip ${s === st.service ? "on" : ""}" data-svc="${esc(s)}">${esc(s)}</button>`).join("");
  }
  function ymd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  function jerusalemToday() {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const [y, m, d] = p.split("-").map(Number); return new Date(y, m - 1, d);
  }
  function renderDays() {
    const b = S.booking, base = jerusalemToday(), out = [];
    const closed = new Set(b.closedDates || []);
    let first = "";
    for (let i = 0; i <= (Number(b.daysAhead) || 30); i++) {
      const d = new Date(base); d.setDate(base.getDate() + i);
      const k = ymd(d), h = (b.hours || {})[d.getDay()];
      const ok = h && h.enabled && h.open && !closed.has(k);
      if (ok && !first) first = k;
      out.push(`<button type="button" class="day" data-date="${k}" ${ok ? "" : "disabled"}><small>${DAYS_SHORT[d.getDay()]}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("he-IL", { month: "short" })}</small></button>`);
    }
    $("#days").innerHTML = out.join("");
    if (!st.date || !$(`.day[data-date="${st.date}"]:not([disabled])`)) { st.date = first; st.auto = true; }
    markDay();
  }
  function markDay() {
    document.querySelectorAll(".day").forEach((el) => el.classList.toggle("on", el.dataset.date === st.date));
    loadSlots();
  }
  let slotReq = 0;
  async function loadSlots() {
    st.slot = null; updateBtn();
    const box = $("#slots");
    if (!st.date) { box.innerHTML = `<p class="muted">${esc(S.booking.labels.noSlots)}</p>`; return; }
    const my = ++slotReq;
    box.innerHTML = `<p class="muted">${esc(S.booking.labels.loading)}</p>`;
    try {
      const r = await fetch(`${API}/slots?date=${st.date}`);
      const j = await r.json();
      if (my !== slotReq) return;
      if (!r.ok) throw new Error(j.error || "error");
      if (!j.slots.length && st.auto) {
        const next = $(`.day[data-date="${st.date}"]`)?.nextElementSibling;
        let n = next; while (n && n.disabled) n = n.nextElementSibling;
        if (n) { st.date = n.dataset.date; return markDay(); }
      }
      st.auto = false;
      $("#gBadge").innerHTML = j.google ? `<span class="badge">${esc(S.booking.labels.googleBadge)}</span>` : "";
      box.innerHTML = j.slots.length
        ? `<div class="chips">${j.slots.map((s) => `<button type="button" class="chip" data-slot="${s.start}" data-label="${s.label}">${s.label}</button>`).join("")}</div>`
        : `<p class="muted">${esc(S.booking.labels.noSlots)}</p>`;
    } catch (e) {
      if (my === slotReq) box.innerHTML = `<p class="msg err">${esc(e.message === "error" ? "שגיאה בטעינת הזמינות" : e.message)}</p>`;
    }
  }
  function updateBtn() { $("#bookBtn").disabled = !(st.slot && st.service); }

  document.addEventListener("click", (e) => {
    const svc = e.target.closest("[data-svc]");
    if (svc) { st.service = svc.dataset.svc; document.querySelectorAll("[data-svc]").forEach((x) => x.classList.toggle("on", x === svc)); updateBtn(); }
    const day = e.target.closest(".day:not([disabled])");
    if (day) { st.date = day.dataset.date; st.auto = false; markDay(); }
    const sl = e.target.closest("[data-slot]");
    if (sl) { st.slot = { start: sl.dataset.slot, label: sl.dataset.label }; document.querySelectorAll("[data-slot]").forEach((x) => x.classList.toggle("on", x === sl)); updateBtn(); }
    const cp = e.target.closest("[data-copy]");
    if (cp) { navigator.clipboard?.writeText(cp.dataset.copy); cp.textContent = "הועתק ✓"; }
    if (e.target.closest("#burger")) $("#nav").classList.toggle("open");
    if (e.target.closest("#nav a")) $("#nav").classList.remove("open");
    if (e.target.closest("#againBtn")) { $("#bookDone").hidden = true; $("#bookFlow").hidden = false; $("#bookForm").reset(); loadSlots(); }
  });

  $("#bookForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), msg = $("#bookMsg"), btn = $("#bookBtn");
    if (!st.slot) return;
    btn.disabled = true; msg.className = "msg"; msg.textContent = "שומרים את התור…";
    try {
      const r = await fetch(`${API}/book`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start: st.slot.start, service: st.service, name: f.get("name"), phone: f.get("phone"), email: f.get("email"), notes: f.get("notes"), website: f.get("website") }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "שגיאה");
      const L = S.booking.labels;
      const d = new Date(st.date + "T12:00:00");
      $("#bookDone").innerHTML = `<div class="success"><div class="tick">✓</div><h3>${esc(L.successTitle)}</h3>
        <div class="summary"><span>שירות</span><b>${esc(st.service)}</b><span>תאריך</span><b>יום ${DAYS[d.getDay()]}, ${d.toLocaleDateString("he-IL")}</b><span>שעה</span><b>${esc(st.slot.label)}</b><span>שם</span><b>${esc(f.get("name"))}</b></div>
        <p class="muted">${esc(L.successText)}</p><button class="btn btn-ghost" style="margin-top:1.6rem" id="againBtn">${esc(L.another)}</button></div>`;
      $("#bookFlow").hidden = true; $("#bookDone").hidden = false; msg.textContent = "";
      $("#bookPanel").scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      msg.className = "msg err"; msg.textContent = err.message; btn.disabled = false;
      if (/פנוי|נתפס/.test(err.message)) loadSlots();
    }
  });

  $("#contactForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), msg = $("#contactMsg"), btn = e.target.querySelector("button");
    btn.disabled = true; msg.className = "msg"; msg.textContent = "שולחים…";
    try {
      const r = await fetch(`${API}/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(f)) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "שגיאה");
      msg.className = "msg ok"; msg.textContent = S.contact.formSuccess; e.target.reset();
    } catch (err) { msg.className = "msg err"; msg.textContent = err.message; }
    btn.disabled = false;
  });

  // ---------- effects ----------
  let io;
  function observe() {
    io?.disconnect();
    io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.12 });
    document.querySelectorAll(".rv:not(.in)").forEach((el) => io.observe(el));
  }
  const hdr = $("header.site");
  addEventListener("scroll", () => hdr.classList.toggle("scrolled", scrollY > 30), { passive: true });

  render();
  fetch(`${API}/settings`).then((r) => r.json()).then((data) => {
    localStorage.setItem(CACHE, JSON.stringify(data || {}));
    const next = optikaMerge(window.OPTIKA_DEFAULTS, data || {});
    if (JSON.stringify(next) !== JSON.stringify(S)) { S = next; render(); }
  }).catch(() => {});
})();
