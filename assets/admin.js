(function () {
  const API = window.OPTIKA_API;
  const DEF = window.OPTIKA_DEFAULTS;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const TZ = "Asia/Jerusalem";
  let token = sessionStorage.getItem("optika_admin") || "";
  let D = null, saved = "", APPTS = [], MSGS = [], GOOGLE = {}, tab = "dash", apptFilter = "upcoming";

  const markSVG = `<svg viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5f6f8"/><stop offset=".4" stop-color="#aeb3bb"/><stop offset=".65" stop-color="#7b8089"/><stop offset="1" stop-color="#e2e4e8"/></linearGradient></defs><circle cx="32" cy="32" r="30.5" fill="none" stroke="url(#g)"/><circle cx="21.5" cy="35" r="8.2" fill="none" stroke="url(#g)" stroke-width="2"/><circle cx="42.5" cy="35" r="8.2" fill="none" stroke="url(#g)" stroke-width="2"/><path d="M29.6 33.6c1.4-2.2 3.4-2.2 4.8 0" fill="none" stroke="url(#g)" stroke-width="1.6"/><path d="M32 11.5l1.6 4.2 4.2 1.6-4.2 1.6L32 23.1l-1.6-4.2-4.2-1.6 4.2-1.6z" fill="url(#g)"/></svg>`;
  $("#loginMark").innerHTML = markSVG.replace(/id="g"/, 'id="g1"').replace(/#g\)/g, "#g1)"); $("#sideMark").innerHTML = markSVG.replace(/id="g"/, 'id="g2"').replace(/#g\)/g, "#g2)");

  function toast(t, err) {
    const el = $("#toast"); el.textContent = t; el.className = "toast show" + (err ? " err" : "");
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.className = "toast"), 3200);
  }
  async function api(path, body, method) {
    const r = await fetch(API + path, {
      method: method || (body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", "x-admin-token": token },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== "/admin/login") { logout(); throw new Error("פג תוקף ההתחברות"); }
    if (!r.ok) throw new Error(j.error || "שגיאה");
    return j;
  }

  // ---------- auth ----------
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault(); $("#loginErr").textContent = "";
    try {
      const j = await api("/admin/login", { password: $("#pw").value });
      token = j.token; sessionStorage.setItem("optika_admin", token); boot();
    } catch (err) { $("#loginErr").textContent = err.message; }
  });
  function logout() { token = ""; sessionStorage.removeItem("optika_admin"); $("#app").hidden = true; $("#login").hidden = false; }
  $("#logout").onclick = logout;

  async function boot() {
    if (!token) { $("#login").hidden = false; return; }
    try {
      const j = await api("/admin/data");
      D = optikaMerge(DEF, j.settings || {}); saved = JSON.stringify(D);
      APPTS = j.appointments; MSGS = j.messages; GOOGLE = j.google;
      $("#login").hidden = true; $("#app").hidden = false;
      const qs = new URLSearchParams(location.search);
      if (qs.get("tab")) tab = qs.get("tab");
      const g = qs.get("google");
      if (g) {
        toast(g === "connected" ? "היומן חובר בהצלחה ✓" : g === "norefresh" ? "גוגל לא החזיר הרשאה קבועה – נתקו את האפליקציה בחשבון גוגל ונסו שוב" : "החיבור לגוגל נכשל", g !== "connected");
        history.replaceState(null, "", location.pathname);
      }
      renderTabs(); renderPage();
    } catch (e) { if (token) toast(e.message, true); }
  }

  // ---------- state helpers ----------
  const getP = (p) => p.split(".").reduce((o, k) => (o == null ? o : o[k]), D);
  function setP(p, v) {
    const ks = p.split("."); let o = D;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v; markDirty();
  }
  function markDirty() { const d = JSON.stringify(D) !== saved; $("#dirty").textContent = d ? "● יש שינויים שלא נשמרו" : ""; }
  addEventListener("beforeunload", (e) => { if (D && JSON.stringify(D) !== saved) { e.preventDefault(); e.returnValue = ""; } });
  $("#saveBtn").onclick = save;
  async function save() {
    const b = $("#saveBtn"); b.disabled = true;
    try { await api("/admin/settings", { data: D }); saved = JSON.stringify(D); markDirty(); toast("נשמר ✓ – האתר עודכן"); }
    catch (e) { toast(e.message, true); }
    b.disabled = false;
  }
  addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); save(); } });

  // ---------- tabs ----------
  const TABS = [
    ["dash", "לוח בקרה"], ["appts", "תורים"], ["msgs", "הודעות"], ["google", "יומן גוגל ושעות"],
    ["-", "תוכן ועיצוב"],
    ["brand", "לוגו ומותג"], ["nav", "תפריט וכפתורים"], ["hero", "באנר ראשי"], ["about", "אודות"], ["services", "שירותים"],
    ["collection", "קולקציה"], ["brands", "מותגים"], ["booking", "טקסטים – קביעת תור"], ["payment", "תשלומים"],
    ["contact", "פרטי קשר"], ["footer", "פוטר ו-SEO"], ["theme", "צבעים ותצוגה"], ["backup", "גיבוי ושחזור"],
  ];
  function renderTabs() {
    const upcoming = APPTS.filter((a) => a.status === "confirmed" && Date.parse(a.starts_at) > Date.now()).length;
    const unread = MSGS.filter((m) => !m.handled).length;
    $("#tabs").innerHTML = TABS.map(([k, l]) => k === "-" ? `<div class="sep">${l}</div>` :
      `<button data-tab="${k}" class="${k === tab ? "on" : ""}">${l}${k === "appts" && upcoming ? `<span class="cnt">${upcoming}</span>` : ""}${k === "msgs" && unread ? `<span class="cnt">${unread}</span>` : ""}</button>`).join("");
  }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; renderTabs(); renderPage(); scrollTo(0, 0); } });

  // ---------- field builder ----------
  const FORMS = {
    brand: [{ card: "זהות העסק", fields: [
      { k: "brand.name", l: "שם העסק (עברית)" }, { k: "brand.nameLatin", l: "שם באנגלית (מתחת ללוגו)" },
      { k: "brand.tagline", l: "שורת תיאור", full: 1 },
      { k: "brand.logoUrl", l: "לוגו (השאירו ריק ללוגו המעוצב המובנה)", t: "image", full: 1 },
      { k: "brand.logoHeight", l: "גובה הלוגו (פיקסלים)", t: "number" },
      { k: "brand.showNameNextToLogo", l: "להציג את שם העסק ליד הלוגו", t: "toggle" },
      { k: "brand.faviconUrl", l: "אייקון לשונית (Favicon)", t: "image", full: 1 },
    ] }],
    nav: [{ card: "תפריט עליון", fields: [
      { k: "nav.about", l: "אודות" }, { k: "nav.services", l: "שירותים" }, { k: "nav.collection", l: "קולקציה" },
      { k: "nav.booking", l: "קביעת תור" }, { k: "nav.payment", l: "תשלום" }, { k: "nav.contact", l: "צור קשר" },
      { k: "nav.cta", l: "כפתור בולט בתפריט" },
    ] }, { card: "כפתורים באתר", fields: [
      { k: "hero.primaryButton", l: "כפתור ראשי בבאנר" }, { k: "hero.secondaryButton", l: "כפתור משני בבאנר" },
      { k: "booking.labels.submit", l: "כפתור אישור תור" }, { k: "booking.labels.another", l: "כפתור 'תור נוסף'" },
      { k: "contact.formSubmit", l: "כפתור שליחת טופס" }, { k: "contact.callLabel", l: "כפתור חיוג" },
      { k: "contact.whatsappLabel", l: "כפתור וואטסאפ" }, { k: "contact.wazeLabel", l: "כפתור Waze" }, { k: "contact.mapsLabel", l: "כפתור Google Maps" },
    ] }],
    hero: [{ card: "באנר ראשי", fields: [
      { k: "hero.eyebrow", l: "כותרת עליונה קטנה", full: 1 },
      { k: "hero.title", l: "כותרת ראשית (Enter = שורה חדשה)", t: "textarea", full: 1 },
      { k: "hero.subtitle", l: "תת-כותרת", t: "textarea", full: 1 },
      { k: "hero.image", l: "תמונת רקע", t: "image", full: 1 },
      { k: "hero.overlay", l: "כהות שכבת הרקע (0 עד 1)", t: "number", step: 0.05 },
    ] }, { card: "פס מילים נע", fields: [{ k: "marquee", l: "מילה/ביטוי בכל שורה", t: "strlist", full: 1 }] }],
    about: [{ card: "אודות", fields: [
      { k: "about.eyebrow", l: "כותרת קטנה" }, { k: "about.title", l: "כותרת" },
      { k: "about.text", l: "טקסט", t: "textarea", full: 1, rows: 7 },
      { k: "about.image", l: "תמונה", t: "image", full: 1 },
      { k: "about.features", l: "נקודות חוזק (שורה לכל נקודה)", t: "strlist", full: 1 },
    ] }],
    services: [{ card: "שירותים", fields: [
      { k: "services.eyebrow", l: "כותרת קטנה" }, { k: "services.title", l: "כותרת" },
      { k: "services.items", l: "שירות", t: "list", full: 1, item: { title: "", text: "" }, fields: [{ k: "title", l: "שם השירות" }, { k: "text", l: "תיאור", t: "textarea" }] },
    ] }],
    collection: [{ card: "קולקציה", fields: [
      { k: "collection.eyebrow", l: "כותרת קטנה" }, { k: "collection.title", l: "כותרת" },
      { k: "collection.subtitle", l: "תיאור", t: "textarea", full: 1 },
      { k: "collection.items", l: "פריט", t: "list", full: 1, item: { title: "", text: "", image: "" }, fields: [{ k: "title", l: "כותרת" }, { k: "text", l: "תיאור קצר" }, { k: "image", l: "תמונה", t: "image", full: 1 }] },
    ] }],
    brands: [{ card: "מותגים", hint: "הוסיפו את המותגים שנמכרים בחנות (שם ו/או לוגו). הסקשן מוצג רק אם יש מותגים ומופעל ב'צבעים ותצוגה'.", fields: [
      { k: "brands.title", l: "כותרת", full: 1 },
      { k: "brands.items", l: "מותג", t: "list", full: 1, item: { name: "", logo: "" }, fields: [{ k: "name", l: "שם המותג" }, { k: "logo", l: "לוגו (לא חובה)", t: "image", full: 1 }] },
    ] }],
    booking: [{ card: "טקסטים באזור קביעת התור", fields: [
      { k: "booking.eyebrow", l: "כותרת קטנה" }, { k: "booking.title", l: "כותרת" },
      { k: "booking.subtitle", l: "תיאור", t: "textarea", full: 1 },
      { k: "booking.image", l: "תמונה בצד", t: "image", full: 1 },
      { k: "booking.services", l: "סוגי שירות לבחירה (שורה לכל שירות)", t: "strlist", full: 1 },
      { k: "booking.labels.step1", l: "שלב 1" }, { k: "booking.labels.step2", l: "שלב 2" }, { k: "booking.labels.step3", l: "שלב 3" },
      { k: "booking.labels.loading", l: "הודעת טעינה" }, { k: "booking.labels.noSlots", l: "אין תורים" },
      { k: "booking.labels.name", l: "שדה שם" }, { k: "booking.labels.phone", l: "שדה טלפון" },
      { k: "booking.labels.email", l: "שדה אימייל" }, { k: "booking.labels.notes", l: "שדה הערות" },
      { k: "booking.labels.successTitle", l: "כותרת הצלחה" }, { k: "booking.labels.successText", l: "טקסט הצלחה" },
      { k: "booking.labels.googleBadge", l: "תגית סנכרון גוגל" },
    ] }],
    payment: [{ card: "תשלומים", hint: "האתר לא אוסף פרטי אשראי. הדביקו כאן קישור לעמוד תשלום של ספק סליקה (למשל Grow/משולם, Tranzila, PayPal, קישור תשלום של ביט עסקי) ו/או מספר לביט/פייבוקס. אמצעי בלי קישור ובלי מספר לא יוצג.", fields: [
      { k: "payment.eyebrow", l: "כותרת קטנה" }, { k: "payment.title", l: "כותרת" },
      { k: "payment.subtitle", l: "תיאור", t: "textarea", full: 1 },
      { k: "payment.options", l: "אמצעי תשלום", t: "list", full: 1, item: { title: "", text: "", buttonLabel: "לתשלום", url: "", phone: "" },
        fields: [{ k: "title", l: "שם" }, { k: "buttonLabel", l: "טקסט הכפתור" }, { k: "text", l: "תיאור", full: 1 }, { k: "url", l: "קישור לתשלום (https://…)", t: "url" }, { k: "phone", l: "או מספר טלפון (ביט/פייבוקס)" }] },
      { k: "payment.fallback", l: "טקסט כשאין אמצעי תשלום פעיל", t: "textarea", full: 1 },
      { k: "payment.note", l: "הערת אבטחה", full: 1 },
    ] }],
    contact: [{ card: "פרטי העסק", fields: [
      { k: "contact.eyebrow", l: "כותרת קטנה" }, { k: "contact.title", l: "כותרת" },
      { k: "contact.phone", l: "טלפון" }, { k: "contact.whatsapp", l: "וואטסאפ (בפורמט 9725XXXXXXXX)" },
      { k: "contact.whatsappText", l: "הודעת פתיחה בוואטסאפ", full: 1 },
      { k: "contact.email", l: "אימייל" }, { k: "contact.address", l: "כתובת" },
      { k: "contact.mapQuery", l: "כתובת למפה / ניווט" }, { k: "contact.hoursNote", l: "הערה לשעות הפתיחה (למשל: בתיאום מראש)" },
      { k: "contact.instagram", l: "קישור אינסטגרם", t: "url" }, { k: "contact.facebook", l: "קישור פייסבוק", t: "url" },
    ] }, { card: "טופס יצירת קשר", fields: [
      { k: "contact.formTitle", l: "כותרת הטופס", full: 1 }, { k: "contact.formName", l: "שדה שם" }, { k: "contact.formPhone", l: "שדה טלפון" },
      { k: "contact.formEmail", l: "שדה אימייל" }, { k: "contact.formMessage", l: "שדה הודעה" },
      { k: "contact.formSuccess", l: "הודעת תודה", full: 1 },
    ] }],
    footer: [{ card: "פוטר", fields: [{ k: "footer.text", l: "טקסט", full: 1 }, { k: "footer.copyright", l: "זכויות יוצרים" }] },
      { card: "SEO – איך האתר מופיע בגוגל", fields: [{ k: "seo.title", l: "כותרת הדף", full: 1 }, { k: "seo.description", l: "תיאור", t: "textarea", full: 1 }] }],
    theme: [{ card: "צבעים", fields: [
      { k: "theme.bg", l: "רקע", t: "color" }, { k: "theme.surface", l: "רקע כרטיסים", t: "color" },
      { k: "theme.text", l: "טקסט", t: "color" }, { k: "theme.muted", l: "טקסט משני", t: "color" },
      { k: "theme.accent", l: "צבע הדגשה (כסף)", t: "color" }, { k: "theme.accent2", l: "הדגשה משנית", t: "color" },
      { k: "theme.radius", l: "עיגול פינות (פיקסלים)", t: "number" },
    ] }, { card: "אילו חלקים להציג באתר", fields: [
      { k: "sections.marquee", l: "פס מילים נע", t: "toggle" }, { k: "sections.about", l: "אודות", t: "toggle" },
      { k: "sections.services", l: "שירותים", t: "toggle" }, { k: "sections.collection", l: "קולקציה", t: "toggle" },
      { k: "sections.brands", l: "מותגים", t: "toggle" }, { k: "sections.booking", l: "קביעת תור", t: "toggle" },
      { k: "sections.payment", l: "תשלום", t: "toggle" }, { k: "sections.contact", l: "צור קשר", t: "toggle" },
      { k: "sections.whatsappFloat", l: "כפתור וואטסאפ צף", t: "toggle" },
    ] }],
  };

  function fieldHTML(f, path) {
    const v = getP(path);
    const cls = "f" + (f.full ? " full" : "");
    const lab = `<label>${esc(f.l)}</label>`;
    switch (f.t) {
      case "textarea": return `<div class="${cls}">${lab}<textarea data-k="${path}" rows="${f.rows || 3}">${esc(v)}</textarea></div>`;
      case "number": return `<div class="${cls}">${lab}<input type="number" step="${f.step || 1}" data-k="${path}" data-num value="${esc(v)}"></div>`;
      case "url": return `<div class="${cls}">${lab}<input type="url" dir="ltr" data-k="${path}" value="${esc(v)}" placeholder="https://"></div>`;
      case "color": return `<div class="${cls}">${lab}<div class="color-row"><input type="color" data-k="${path}" value="${esc(v)}"><input type="text" dir="ltr" data-k="${path}" value="${esc(v)}" style="max-width:120px"></div></div>`;
      case "toggle": return `<div class="${cls}"><label class="toggle"><input type="checkbox" data-k="${path}" data-bool ${v ? "checked" : ""}><span>${esc(f.l)}</span></label></div>`;
      case "strlist": return `<div class="${cls}">${lab}<textarea data-k="${path}" data-lines rows="${Math.max(4, (v || []).length + 1)}">${esc((v || []).join("\n"))}</textarea></div>`;
      case "image": return `<div class="${cls}">${lab}<div class="img-field"><div class="prev" style="background-image:url('${esc(v)}')"></div><div class="ctl">
        <input type="url" dir="ltr" data-k="${path}" value="${esc(v)}" placeholder="קישור לתמונה או העלאה מהמחשב">
        <div><label class="btn sm">העלאת תמונה<input type="file" accept="image/*" data-upload="${path}" hidden></label>${v ? `<button class="btn sm ghost" data-clear="${path}">הסרה</button>` : ""}</div></div></div></div>`;
      case "list": {
        const arr = v || [];
        return `<div class="${cls}">${arr.map((_, i) => `<div class="list-item"><div class="li-head"><span>${esc(f.l)} ${i + 1}</span><div>
          <button class="btn sm ghost" data-move="${path}|${i}|-1" title="למעלה">↑</button><button class="btn sm ghost" data-move="${path}|${i}|1" title="למטה">↓</button>
          <button class="btn sm danger" data-del="${path}|${i}">מחיקה</button></div></div>
          <div class="grid2">${f.fields.map((sf) => fieldHTML(sf, `${path}.${i}.${sf.k}`)).join("")}</div></div>`).join("")}
          <button class="btn" data-add="${path}" data-item='${esc(JSON.stringify(f.item))}'>+ הוספת ${esc(f.l)}</button></div>`;
      }
      default: return `<div class="${cls}">${lab}<input type="text" data-k="${path}" value="${esc(v)}"></div>`;
    }
  }
  function formPage(key) {
    return FORMS[key].map((c) => `<div class="card"><h3>${esc(c.card)}</h3>${c.hint ? `<p class="hint">${esc(c.hint)}</p>` : ""}<div class="grid2">${c.fields.map((f) => fieldHTML(f, f.k)).join("")}</div></div>`).join("")
      + `<p class="muted">טיפ: Ctrl+S לשמירה מהירה. השינויים מופיעים באתר מיד לאחר השמירה.</p>`;
  }

  // generic input binding
  $("#page").addEventListener("input", (e) => {
    const el = e.target, k = el.dataset.k; if (!k) return;
    let v = el.value;
    if ("bool" in el.dataset) v = el.checked;
    else if ("num" in el.dataset) v = v === "" ? "" : Number(v);
    else if ("lines" in el.dataset) v = v.split("\n").map((s) => s.trim()).filter(Boolean);
    setP(k, v);
    if (el.type === "color" || (el.closest(".color-row"))) el.closest(".color-row").querySelectorAll("input").forEach((x) => { if (x !== el) x.value = v; });
    const prev = el.closest(".img-field")?.querySelector(".prev"); if (prev) prev.style.backgroundImage = `url('${v}')`;
  });
  $("#page").addEventListener("change", async (e) => {
    const el = e.target;
    if (el.dataset.upload) {
      const file = el.files[0]; if (!file) return;
      if (file.size > 6e6) return toast("הקובץ גדול מ-6MB", true);
      toast("מעלה תמונה…");
      try {
        const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(file); });
        const j = await api("/admin/upload", { filename: file.name, contentType: file.type, base64: b64 });
        setP(el.dataset.upload, j.url); renderPage(); toast("התמונה הועלתה – לחצו 'שמירת שינויים'");
      } catch (err) { toast(err.message, true); }
    }
    if (el.dataset.calendar !== undefined) { setP("booking.calendarId", el.value); toast("בחירת היומן תיכנס לתוקף אחרי שמירה"); }
  });
  $("#page").addEventListener("click", async (e) => {
    const t = e.target.closest("button,[data-act]"); if (!t) return;
    const ds = t.dataset;
    if (ds.add) { const arr = getP(ds.add) || []; arr.push(JSON.parse(ds.item)); setP(ds.add, arr); renderPage(); }
    if (ds.del) { const [p, i] = ds.del.split("|"); if (!confirm("למחוק את הפריט?")) return; const arr = getP(p); arr.splice(+i, 1); setP(p, arr); renderPage(); }
    if (ds.move) { const [p, i, d] = ds.move.split("|"); const arr = getP(p), j = +i + +d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; setP(p, arr); renderPage(); }
    if (ds.clear) { setP(ds.clear, ""); renderPage(); }
    if (ds.f) { apptFilter = ds.f; renderPage(); }
    if (ds.cancel) {
      if (!confirm("לבטל את התור? הוא יימחק גם מיומן גוגל.")) return;
      try { const j = await api("/admin/appointments/cancel", { id: ds.cancel }); const a = APPTS.find((x) => x.id === ds.cancel); if (a) a.status = "cancelled"; toast(j.googleRemoved ? "התור בוטל והוסר מהיומן" : "התור בוטל"); renderTabs(); renderPage(); } catch (err) { toast(err.message, true); }
    }
    if (ds.handled) {
      const m = MSGS.find((x) => x.id === ds.handled); m.handled = !m.handled;
      api("/admin/messages/update", { id: m.id, handled: m.handled }).catch((err) => toast(err.message, true)); renderTabs(); renderPage();
    }
    if (ds.delmsg) {
      if (!confirm("למחוק את ההודעה לצמיתות?")) return;
      await api("/admin/messages/update", { id: ds.delmsg, delete: true }).catch((err) => toast(err.message, true));
      MSGS = MSGS.filter((x) => x.id !== ds.delmsg); renderTabs(); renderPage();
    }
    if (ds.act === "gconnect") {
      if (JSON.stringify(D) !== saved && !confirm("יש שינויים שלא נשמרו ויאבדו במעבר לגוגל. להמשיך?")) return;
      try { const j = await api(`/admin/google/start-url?return=${encodeURIComponent(location.origin + location.pathname + "?tab=google")}`); saved = JSON.stringify(D); location.href = j.url; } catch (err) { toast(err.message, true); }
    }
    if (ds.act === "gdisconnect") {
      if (!confirm("לנתק את יומן גוגל? תורים חדשים לא ייכנסו ליומן עד לחיבור מחדש.")) return;
      await api("/admin/google/disconnect", {}).catch(() => {}); GOOGLE.connected = false; GOOGLE.email = null; renderPage(); toast("היומן נותק");
    }
    if (ds.act === "export") {
      const blob = new Blob([JSON.stringify(D, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `optika-silver-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    }
    if (ds.act === "import") $("#importFile").click();
    if (ds.act === "reset") { if (!confirm("לאפס את כל התוכן לברירת המחדל? (ייכנס לתוקף רק אחרי שמירה)")) return; D = JSON.parse(JSON.stringify(DEF)); markDirty(); toast("אופס – לחצו שמירה כדי לאשר"); }
    if (ds.act === "addClosed") { const v = $("#closedDate").value; if (!v) return; const arr = getP("booking.closedDates") || []; if (!arr.includes(v)) arr.push(v); arr.sort(); setP("booking.closedDates", arr); renderPage(); }
    if (ds.rmclosed) { setP("booking.closedDates", (getP("booking.closedDates") || []).filter((d) => d !== ds.rmclosed)); renderPage(); }
    if (ds.act === "refresh") { await boot(); toast("עודכן"); }
  });

  // ---------- pages ----------
  const fmtDate = (iso) => new Intl.DateTimeFormat("he-IL", { timeZone: TZ, weekday: "short", day: "numeric", month: "numeric", year: "2-digit" }).format(new Date(iso));
  const fmtTime = (iso) => new Intl.DateTimeFormat("he-IL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const dayKey = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
  const waLink = (p) => { let d = String(p).replace(/\D/g, ""); if (d.startsWith("0")) d = "972" + d.slice(1); return `https://wa.me/${d}`; };

  function apptRows(list) {
    if (!list.length) return `<p class="muted">אין תורים להצגה.</p>`;
    return `<table><thead><tr><th>תאריך</th><th>שעה</th><th>שירות</th><th>לקוח</th><th>טלפון</th><th>הערות</th><th>יומן גוגל</th><th></th></tr></thead><tbody>
      ${list.map((a) => `<tr class="${a.status === "cancelled" ? "cancelled" : ""}"><td>${fmtDate(a.starts_at)}</td><td>${fmtTime(a.starts_at)}</td><td>${esc(a.service)}</td>
      <td>${esc(a.name)}${a.email ? `<br><small class="muted">${esc(a.email)}</small>` : ""}</td>
      <td><a href="tel:${esc(a.phone)}" dir="ltr">${esc(a.phone)}</a><br><a class="muted" href="${waLink(a.phone)}" target="_blank" rel="noopener">וואטסאפ</a></td>
      <td>${esc(a.notes || "")}</td>
      <td>${a.google_event_id ? `<span class="pill ok">נשמר ביומן</span>` : `<span class="pill warn">רק באתר</span>`}</td>
      <td>${a.status === "confirmed" && Date.parse(a.ends_at) > Date.now() ? `<button class="btn sm danger" data-cancel="${a.id}">ביטול</button>` : a.status === "cancelled" ? `<span class="pill bad">בוטל</span>` : ""}</td></tr>`).join("")}</tbody></table>`;
  }

  function gStatusHTML() {
    if (!GOOGLE.configured) return `<div class="gstatus"><span class="dot" style="background:#e8c37a"></span> טרם הוגדרו פרטי אפליקציית גוגל בשרת – ראו הוראות למטה</div>`;
    if (!GOOGLE.connected) return `<div class="gstatus"><span class="dot" style="background:var(--bad)"></span> היומן לא מחובר <button class="btn primary" data-act="gconnect">התחברות עם Google</button></div>`;
    return `<div class="gstatus"><span class="dot" style="background:var(--ok)"></span> מחובר ליומן Google ${GOOGLE.email ? `(<b dir="ltr">${esc(GOOGLE.email)}</b>)` : ""}
      <button class="btn sm" data-act="gconnect">חיבור מחדש</button><button class="btn sm danger" data-act="gdisconnect">ניתוק</button></div>`;
  }

  async function loadCalendars() {
    const sel = $("#calSel"); if (!sel) return;
    try {
      const j = await api("/admin/google/calendars");
      const cur = getP("booking.calendarId") || "primary";
      sel.innerHTML = j.calendars.map((c) => `<option value="${esc(c.primary ? "primary" : c.id)}" ${(c.primary ? "primary" : c.id) === cur ? "selected" : ""}>${esc(c.name)}${c.primary ? " (ראשי)" : ""}</option>`).join("");
    } catch { sel.innerHTML = `<option>לא ניתן לטעון יומנים</option>`; }
  }

  function renderPage() {
    const title = (TABS.find((t) => t[0] === tab) || [])[1] || "";
    $("#pageTitle").textContent = title;
    const P = $("#page");
    const now = Date.now();
    const conf = APPTS.filter((a) => a.status === "confirmed");
    if (tab === "dash") {
      const today = dayKey(new Date().toISOString());
      const todays = conf.filter((a) => dayKey(a.starts_at) === today);
      const upcoming = conf.filter((a) => Date.parse(a.starts_at) > now);
      const unread = MSGS.filter((m) => !m.handled);
      P.innerHTML = `<div class="stats">
        <div class="stat"><b>${todays.length}</b><span>תורים היום</span></div>
        <div class="stat"><b>${upcoming.length}</b><span>תורים עתידיים</span></div>
        <div class="stat"><b>${unread.length}</b><span>הודעות חדשות</span></div>
        <div class="stat"><b style="font-size:1.2rem;margin:.6rem 0">${GOOGLE.connected ? "✓ מחובר" : "✗ לא מחובר"}</b><span>יומן Google</span></div></div>
        ${!GOOGLE.connected ? `<div class="card"><h3>חיבור יומן גוגל</h3>${gStatusHTML()}<p class="hint" style="margin-top:1rem">כל עוד היומן לא מחובר, התורים נשמרים במערכת האתר בלבד ונבדקים מול תורים אחרים שנקבעו באתר.</p></div>` : ""}
        <div class="card"><h3>התורים הקרובים</h3>${apptRows(upcoming.slice(0, 8))}</div>
        <div class="card"><h3>הודעות אחרונות</h3>${unread.slice(0, 5).map((m) => `<div class="msg-item"><div class="meta"><b>${esc(m.name)}</b><span>${fmtDate(m.created_at)} ${fmtTime(m.created_at)}</span></div><p>${esc(m.message)}</p></div>`).join("") || `<p class="muted">אין הודעות חדשות.</p>`}</div>
        <button class="btn" data-act="refresh">רענון נתונים</button>`;
    } else if (tab === "appts") {
      const f = { upcoming: conf.filter((a) => Date.parse(a.ends_at) > now), past: conf.filter((a) => Date.parse(a.ends_at) <= now).reverse(), cancelled: APPTS.filter((a) => a.status === "cancelled").reverse(), all: [...APPTS].reverse() };
      const L = { upcoming: "עתידיים", past: "עברו", cancelled: "בוטלו", all: "הכל" };
      P.innerHTML = `<div class="card"><div class="filters">${Object.keys(L).map((k) => `<button class="btn sm ${apptFilter === k ? "on" : ""}" data-f="${k}">${L[k]} (${f[k].length})</button>`).join("")}<button class="btn sm ghost" data-act="refresh">רענון ↻</button></div>${apptRows(f[apptFilter])}</div>`;
    } else if (tab === "msgs") {
      P.innerHTML = `<div class="card">${MSGS.map((m) => `<div class="msg-item ${m.handled ? "handled" : ""}"><div class="meta"><b>${esc(m.name)}</b>
        ${m.phone ? `<a href="tel:${esc(m.phone)}" dir="ltr">${esc(m.phone)}</a> · <a href="${waLink(m.phone)}" target="_blank" rel="noopener">וואטסאפ</a>` : ""}
        ${m.email ? `<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>` : ""}<span>${fmtDate(m.created_at)} ${fmtTime(m.created_at)}</span></div>
        <p>${esc(m.message)}</p><div class="acts"><button class="btn sm" data-handled="${m.id}">${m.handled ? "סמן כלא טופל" : "סמן כטופל ✓"}</button><button class="btn sm danger" data-delmsg="${m.id}">מחיקה</button></div></div>`).join("") || `<p class="muted">אין הודעות.</p>`}</div>`;
    } else if (tab === "google") {
      const h = getP("booking.hours");
      P.innerHTML = `<div class="card"><h3>חיבור ליומן Google</h3>${gStatusHTML()}
        ${GOOGLE.connected ? `<div class="grid2" style="margin-top:1.2rem"><div class="f"><label>היומן שבו נבדקת זמינות ונשמרים התורים</label><select id="calSel" data-calendar><option>טוען…</option></select></div></div>` : ""}
        <p class="hint" style="margin-top:1rem">כשלקוח בוחר יום, המערכת בודקת ביומן גוגל אילו שעות תפוסות (כל אירוע ביומן חוסם את השעה), ומציגה רק שעות פנויות. כשהתור נקבע – נוצר אירוע ביומן עם פרטי הלקוח.</p></div>
        <div class="card"><h3>שעות קבלת תורים</h3>
        <div class="hours-table"><b class="muted">יום</b><b class="muted">פעיל</b><b class="muted">משעה</b><b class="muted">עד שעה</b>
        ${DAYS.map((d, i) => `<span>${d}</span><label class="toggle"><input type="checkbox" data-k="booking.hours.${i}.enabled" data-bool ${h[i]?.enabled ? "checked" : ""}></label>
          <div class="f"><input type="time" data-k="booking.hours.${i}.open" value="${esc(h[i]?.open)}"></div><div class="f"><input type="time" data-k="booking.hours.${i}.close" value="${esc(h[i]?.close)}"></div>`).join("")}</div></div>
        <div class="card"><h3>הגדרות תורים</h3><div class="grid2">
          ${fieldHTML({ k: "booking.slotMinutes", l: "אורך תור (דקות)", t: "number" }, "booking.slotMinutes")}
          ${fieldHTML({ k: "booking.daysAhead", l: "כמה ימים קדימה אפשר לקבוע", t: "number" }, "booking.daysAhead")}
          ${fieldHTML({ k: "booking.minNoticeMinutes", l: "התראה מינימלית לפני תור (דקות)", t: "number" }, "booking.minNoticeMinutes")}
        </div></div>
        <div class="card"><h3>ימים סגורים (חגים, חופשות)</h3>
          <div style="display:flex;gap:.5rem;align-items:center;margin-bottom:1rem"><div class="f"><input type="date" id="closedDate"></div><button class="btn" data-act="addClosed">הוספה</button></div>
          <div style="display:flex;flex-wrap:wrap;gap:.5rem">${(getP("booking.closedDates") || []).map((d) => `<span class="pill">${esc(d)} <button class="btn sm ghost" style="padding:0 .3rem" data-rmclosed="${esc(d)}">✕</button></span>`).join("") || `<span class="muted">אין</span>`}</div></div>
        <div class="card"><h3>הגדרה חד-פעמית של אפליקציית Google (לטכנאי)</h3>
          <ol class="steps">
            <li>ב-<a href="https://console.cloud.google.com/" target="_blank" rel="noopener">Google Cloud Console</a> יוצרים פרויקט ומפעילים את <b>Google Calendar API</b>.</li>
            <li>OAuth consent screen: סוג External, מוסיפים את ה-scope של Calendar, ולוחצים <b>Publish app</b> (אחרת החיבור יפוג אחרי 7 ימים).</li>
            <li>Credentials → Create OAuth client ID → Web application. ב-Authorized redirect URIs מדביקים:<br><code>${esc(GOOGLE.redirectUri || "")}</code></li>
            <li>ב-Supabase → Edge Functions → Secrets מוסיפים <code>GOOGLE_CLIENT_ID</code> ו-<code>GOOGLE_CLIENT_SECRET</code>.</li>
            <li>חוזרים לכאן ולוחצים "התחברות עם Google" עם חשבון הגוגל של האופטיקה.</li>
          </ol></div>`;
      if (GOOGLE.connected) loadCalendars();
    } else if (tab === "backup") {
      P.innerHTML = `<div class="card"><h3>גיבוי</h3><p class="hint">הורדת קובץ עם כל התוכן וההגדרות של האתר.</p><button class="btn" data-act="export">הורדת גיבוי</button></div>
        <div class="card"><h3>שחזור</h3><p class="hint">טעינת קובץ גיבוי. התוכן ייטען לעורך – ייכנס לתוקף רק אחרי "שמירת שינויים".</p><button class="btn" data-act="import">טעינת קובץ גיבוי</button><input type="file" id="importFile" accept="application/json" hidden></div>
        <div class="card"><h3>איפוס</h3><p class="hint">החזרת כל הטקסטים והתמונות לברירת המחדל.</p><button class="btn danger" data-act="reset">איפוס לברירת מחדל</button></div>`;
      $("#importFile").onchange = async (e) => {
        try { const j = JSON.parse(await e.target.files[0].text()); D = optikaMerge(DEF, j); markDirty(); toast("הגיבוי נטען – לחצו שמירה"); } catch { toast("קובץ לא תקין", true); }
      };
    } else if (FORMS[tab]) {
      P.innerHTML = formPage(tab);
    }
  }

  boot();
})();
