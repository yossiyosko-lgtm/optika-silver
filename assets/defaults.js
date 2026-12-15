// ברירות מחדל לכל התוכן באתר. כל ערך כאן ניתן לדריסה מדף האדמין (נשמר בשרת).
window.OPTIKA_API = "https://ojqdmhbupvrnsmflthnj.supabase.co/functions/v1/optika-api";

(function () {
  const U = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
  window.OPTIKA_DEFAULTS = {
    brand: {
      name: "אופטיקה סילבר",
      nameLatin: "OPTIKA SILVER",
      tagline: "בוטיק משקפיים ובדיקות ראייה · ירושלים",
      logoUrl: "",
      logoHeight: 44,
      faviconUrl: "",
      showNameNextToLogo: true,
    },
    nav: {
      about: "אודות",
      services: "שירותים",
      collection: "קולקציה",
      booking: "קביעת תור",
      payment: "תשלום",
      contact: "צור קשר",
      cta: "לקביעת תור",
    },
    sections: { marquee: true, about: true, services: true, collection: true, brands: false, booking: true, payment: true, contact: true, whatsappFloat: true },
    hero: {
      eyebrow: "בוטיק אופטיקה · רמות, ירושלים",
      title: "לראות את העולם\nבאור של כסף",
      subtitle: "מסגרות מעוצבות, עדשות מדויקות ובדיקת ראייה מקצועית – בחוויה אישית ושקטה, בהתאמה מלאה אליכם.",
      image: U("photo-1625887022580-2949b9b97def", 2200),
      primaryButton: "קביעת תור לבדיקת ראייה",
      secondaryButton: "לצפייה בקולקציה",
      overlay: 0.62,
    },
    marquee: ["מסגרות טיטניום", "אצטט בעבודת יד", "עדשות פרימיום", "בדיקות ראייה ממוחשבות", "משקפי שמש", "עדשות מגע", "התאמה אישית"],
    about: {
      eyebrow: "הסיפור שלנו",
      title: "אופטיקה בגישה של בוטיק",
      text: "באופטיקה סילבר כל זוג משקפיים מתחיל בשיחה. אנחנו מקדישים זמן להבין את אורח החיים, את צורת הפנים ואת הצרכים שלכם – ורק אז ממליצים על מסגרת ועדשה.\n\nהחנות פועלת בשעות הערב, באווירה רגועה ובלי לחץ, כדי שתוכלו לבחור בנחת.",
      image: U("photo-1616560787909-d43a377625d5", 1400),
      features: ["ייעוץ אישי בבחירת מסגרת", "בדיקת ראייה מקצועית", "התאמת עדשות מדויקת", "שירות ותיקונים"],
    },
    services: {
      eyebrow: "מה אנחנו מציעים",
      title: "שירותים",
      items: [
        { title: "בדיקות ראייה", text: "בדיקת ראייה מקיפה ומדויקת לקביעת המרשם המתאים לכם." },
        { title: "משקפי ראייה", text: "מבחר מסגרות מעוצבות, עם התאמה אישית לצורת הפנים ולסגנון." },
        { title: "עדשות מולטיפוקל", text: "עדשות מתקדמות לראייה נוחה לכל המרחקים – עם התאמה מדויקת." },
        { title: "משקפי שמש", text: "משקפי שמש איכותיים, גם עם מרשם, להגנה מלאה ולמראה מושלם." },
        { title: "עדשות מגע", text: "התאמה, הדרכה ומעקב לעדשות מגע יומיות, חודשיות ומיוחדות." },
        { title: "תיקונים והתאמות", text: "כיוון, החלפת רכיבים ותיקונים קלים – כדי שהמשקפיים ישבו בדיוק." },
      ],
    },
    collection: {
      eyebrow: "הקולקציה",
      title: "נבחרו בקפידה",
      subtitle: "טעימה מהמסגרות שמחכות לכם בחנות. הקולקציה מתחלפת – בואו לראות מקרוב.",
      items: [
        { title: "קו הטיטניום", text: "קל, עמיד ומינימליסטי", image: U("photo-1616560787695-b94e54457037", 1000) },
        { title: "זהב מוברש", text: "קלאסיקה עם נגיעה חמה", image: U("photo-1585108570558-dced27973d0d", 1000) },
        { title: "משקפי שמש", text: "נוכחות חזקה, הגנה מלאה", image: U("photo-1641977957375-d1dae647ce17", 1000) },
        { title: "אצטט צב", text: "עבודת יד בגוונים עמוקים", image: U("photo-1788500657788-ddd329542124", 1000) },
        { title: "אביאטור כסוף", text: "אייקון נצחי", image: U("photo-1594005952008-53d5f34a83e4", 1000) },
        { title: "קולקציית ערב", text: "שחור על שחור", image: U("photo-1616560787699-7d1261c2675c", 1000) },
      ],
    },
    brands: { title: "המותגים בחנות", items: [] },
    booking: {
      eyebrow: "קביעת תור",
      title: "קבעו תור אונליין",
      subtitle: "בחרו שירות, יום ושעה – הזמינות נבדקת מול היומן שלנו בזמן אמת.",
      image: U("photo-1758656321505-95bf802f9a4c", 1400),
      services: ["בדיקת ראייה", "בחירת משקפיים", "התאמת עדשות מגע", "איסוף / תיקון משקפיים"],
      slotMinutes: 30,
      daysAhead: 30,
      minNoticeMinutes: 60,
      calendarId: "primary",
      closedDates: [],
      hours: {
        "0": { enabled: true, open: "19:00", close: "22:00" },
        "1": { enabled: true, open: "19:00", close: "22:00" },
        "2": { enabled: true, open: "19:00", close: "22:00" },
        "3": { enabled: true, open: "19:00", close: "22:00" },
        "4": { enabled: true, open: "19:00", close: "22:00" },
        "5": { enabled: false, open: "09:00", close: "13:00" },
        "6": { enabled: false, open: "", close: "" },
      },
      labels: {
        step1: "בחירת שירות",
        step2: "בחירת יום ושעה",
        step3: "פרטים אישיים",
        noSlots: "אין תורים פנויים ביום זה – נסו יום אחר",
        loading: "בודקים זמינות ביומן…",
        name: "שם מלא",
        phone: "טלפון",
        email: "אימייל (לא חובה)",
        notes: "הערות (לא חובה)",
        submit: "אישור וקביעת התור",
        successTitle: "התור נקבע בהצלחה",
        successText: "נשמח לראותכם. לשינוי או ביטול – צרו קשר בטלפון.",
        googleBadge: "מסונכרן עם יומן Google",
        another: "קביעת תור נוסף",
      },
    },
    payment: {
      eyebrow: "תשלום",
      title: "תשלום מאובטח",
      subtitle: "ניתן להסדיר תשלום על הזמנה, מקדמה או יתרה בקלות – בחרו את אמצעי התשלום הנוח לכם.",
      options: [
        { title: "כרטיס אשראי", text: "תשלום מאובטח בעמוד סליקה מוצפן.", buttonLabel: "לתשלום בכרטיס אשראי", url: "", phone: "" },
        { title: "ביט", text: "העברה מהירה באפליקציית ביט.", buttonLabel: "תשלום בביט", url: "", phone: "" },
        { title: "PayPal", text: "תשלום דרך חשבון PayPal.", buttonLabel: "תשלום ב-PayPal", url: "", phone: "" },
      ],
      fallback: "לתשלום ניתן להתקשר אלינו או לשלם בחנות. אמצעי תשלום אונליין יתווספו בקרוב.",
      note: "לא נשמרים באתר פרטי אשראי – התשלום מתבצע אצל ספק התשלומים בלבד.",
    },
    contact: {
      eyebrow: "צור קשר",
      title: "נשמח לשמוע מכם",
      phone: "053-426-0591",
      whatsapp: "972534260591",
      whatsappText: "שלום, הגעתי מהאתר של אופטיקה סילבר ואשמח לפרטים",
      email: "",
      address: "שלום סיוון 18, ירושלים",
      mapQuery: "שלום סיוון 18, ירושלים",
      hoursNote: "",
      instagram: "",
      facebook: "",
      formTitle: "השאירו פרטים ונחזור אליכם",
      formName: "שם",
      formPhone: "טלפון",
      formEmail: "אימייל",
      formMessage: "במה נוכל לעזור?",
      formSubmit: "שליחה",
      formSuccess: "תודה! ההודעה התקבלה ונחזור אליכם בהקדם.",
      callLabel: "חייגו אלינו",
      whatsappLabel: "WhatsApp",
      wazeLabel: "ניווט ב-Waze",
      mapsLabel: "Google Maps",
    },
    footer: {
      text: "אופטיקה סילבר · בוטיק משקפיים ובדיקות ראייה · ירושלים",
      copyright: "כל הזכויות שמורות",
    },
    seo: {
      title: "אופטיקה סילבר | בוטיק משקפיים ובדיקות ראייה בירושלים",
      description: "אופטיקה סילבר – משקפי ראייה ושמש, עדשות מגע ובדיקות ראייה בשלום סיוון 18, ירושלים. קביעת תור אונליין.",
    },
    theme: {
      bg: "#0a0a0b",
      surface: "#131315",
      text: "#e9e9ec",
      muted: "#9a9ca3",
      accent: "#c9ccd3",
      accent2: "#8d9199",
      gold: "#c8b38a",
      radius: 2,
    },
  };

  window.optikaMerge = function merge(base, over) {
    if (Array.isArray(base) || Array.isArray(over)) return over !== undefined ? over : base;
    if (base && typeof base === "object" && over && typeof over === "object") {
      const out = { ...base };
      for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
      return out;
    }
    return over !== undefined && over !== null ? over : base;
  };
})();
