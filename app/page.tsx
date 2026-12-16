"use client";

import React, { useEffect, useState, useMemo } from "react";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const ADMIN_PIN = "rebwar@2026";

type MenuItem = {
  id: number;
  cat: string;
  ku: string;
  ar: string;
  desc_ku?: string | null;
  desc_ar?: string | null;
  price: number | string;
  sold_out?: boolean;
  photo_url?: string | null;
};

const CATEGORIES = [
  { id: "all", ku: "هەموو", ar: "الكل" },
  { id: "kebab", ku: "کەباب و مەقەڵی", ar: "كباب ومشويات" },
  { id: "qoozi", ku: "قۆزی و برنج", ar: "قوزي وأرز" },
  { id: "soup", ku: "شۆربا و پێشخواردن", ar: "شوربة ومقبلات" },
  { id: "drinks", ku: "خواردنەوەکان", ar: "المشروبات" },
];

const FALLBACK_ITEMS: MenuItem[] = [
  {
    id: 1,
    cat: "kebab",
    ku: "کەبابی تایبەتی ڕێبوار",
    ar: "كباب ريبوار الخاص",
    desc_ku: "کەبابی گۆشتی بەرخی تازە لەسەر خەڵووز لەگەڵ تەماتە و بیبەری برژاو",
    desc_ar: "كباب لحم غنم طازج مشوي على الفحم مع طماطم وفلفل مشوي",
    price: 8000,
    sold_out: false,
    photo_url: "",
  },
  {
    id: 2,
    cat: "kebab",
    ku: "تکەی گۆشت",
    ar: "تكة لحم",
    desc_ku: "پارچە گۆشتی نەرمی بەرخ بە بەهاراتی تایبەت",
    desc_ar: "قطع لحم غنم طرية بتتبيلة خاصة",
    price: 10000,
    sold_out: false,
    photo_url: "",
  },
  {
    id: 3,
    cat: "kebab",
    ku: "تکەی مریشک",
    ar: "تكة دجاج",
    desc_ku: "سنگی مریشکی تازە بە تامی لیمۆ و زعفران",
    desc_ar: "صدور دجاج طازجة متبلة بالليمون والزعفران",
    price: 7000,
    sold_out: false,
    photo_url: "",
  },
  {
    id: 4,
    cat: "qoozi",
    ku: "قۆزی بەرخ",
    ar: "قوزي لحم غنم",
    desc_ku: "قۆزی بەرخی نەرم لەگەڵ برنجی کوردی و شلەی فاسۆلیا یان بامیە",
    desc_ar: "قوزي لحم غنم طري مع أرز ومرق فاصوليا أو بامية",
    price: 14000,
    sold_out: false,
    photo_url: "",
  },
  {
    id: 5,
    cat: "soup",
    ku: "شۆربای نیسک",
    ar: "شوربة عدس",
    desc_ku: "شۆربای گەرمی نیسک بە لیمۆی تازە",
    desc_ar: "شوربة عدس ساخنة مع ليمون طازج",
    price: 2000,
    sold_out: false,
    photo_url: "",
  },
  {
    id: 6,
    cat: "drinks",
    ku: "دۆی خۆماڵی",
    ar: "شنينة / عيران بلدي",
    desc_ku: "دۆی سارد و تازەی خۆماڵی",
    desc_ar: "لبن عيران بلدي بارد وطازج",
    price: 1500,
    sold_out: false,
    photo_url: "",
  },
];

export default function RebwarMenuPage() {
  const [lang, setLang] = useState<"ku" | "ar">("ku");
  const [activeCat, setActiveCat] = useState<string>("all");
  const [items, setItems] = useState<MenuItem[]>(FALLBACK_ITEMS);
  const [loading, setLoading] = useState<boolean>(true);

  // Admin state
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  // Add / Edit item form state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formCat, setFormCat] = useState("kebab");
  const [formKu, setFormKu] = useState("");
  const [formAr, setFormAr] = useState("");
  const [formDescKu, setFormDescKu] = useState("");
  const [formDescAr, setFormDescAr] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formPhotoUrl, setFormPhotoUrl] = useState("");
  const [formSoldOut, setFormSoldOut] = useState(false);
  const [saving, setSaving] = useState(false);

  const restHeaders = useMemo(
    () => ({
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
    }),
    []
  );

  useEffect(() => {
    fetchMenu();
  }, []);

  async function fetchMenu() {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/menu_items?select=*&order=id.asc`,
        { headers: restHeaders, cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setItems(data);
        }
      }
    } catch {
      // Keep fallback items if offline
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = useMemo(() => {
    if (activeCat === "all") return items;
    return items.filter((item) => item.cat === activeCat);
  }, [items, activeCat]);

  function formatPrice(val: number | string) {
    const num = Number(val);
    if (isNaN(num)) return String(val);
    return num.toLocaleString("en-US") + " د.ع";
  }

  function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setIsAdmin(true);
      setShowPinModal(false);
      setPinInput("");
      setPinError("");
    } else {
      setPinError(lang === "ku" ? "وشەی نهێنی هەڵەیە" : "كلمة المرور غير صحيحة");
    }
  }

  function openNewForm() {
    setEditingItem({
      id: 0,
      cat: "kebab",
      ku: "",
      ar: "",
      desc_ku: "",
      desc_ar: "",
      price: "",
      sold_out: false,
      photo_url: "",
    });
    setFormCat("kebab");
    setFormKu("");
    setFormAr("");
    setFormDescKu("");
    setFormDescAr("");
    setFormPrice("");
    setFormPhotoUrl("");
    setFormSoldOut(false);
  }

  function openEditForm(item: MenuItem) {
    setEditingItem(item);
    setFormCat(item.cat || "kebab");
    setFormKu(item.ku || "");
    setFormAr(item.ar || "");
    setFormDescKu(item.desc_ku || "");
    setFormDescAr(item.desc_ar || "");
    setFormPrice(String(item.price || ""));
    setFormPhotoUrl(item.photo_url || "");
    setFormSoldOut(Boolean(item.sold_out));
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    if (!formKu.trim() || !formPrice) return;
    setSaving(true);

    const payload = {
      cat: formCat,
      ku: formKu.trim(),
      ar: formAr.trim() || formKu.trim(),
      desc_ku: formDescKu.trim() || null,
      desc_ar: formDescAr.trim() || null,
      price: Number(formPrice) || 0,
      photo_url: formPhotoUrl.trim() || null,
      sold_out: formSoldOut,
    };

    try {
      if (SUPABASE_URL && SUPABASE_KEY) {
        if (editingItem && editingItem.id > 0) {
          await fetch(
            `${SUPABASE_URL}/rest/v1/menu_items?id=eq.${editingItem.id}`,
            {
              method: "PATCH",
              headers: restHeaders,
              body: JSON.stringify(payload),
            }
          );
        } else {
          await fetch(`${SUPABASE_URL}/rest/v1/menu_items`, {
            method: "POST",
            headers: restHeaders,
            body: JSON.stringify(payload),
          });
        }
        await fetchMenu();
      } else {
        if (editingItem && editingItem.id > 0) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === editingItem.id ? { ...it, ...payload } : it
            )
          );
        } else {
          setItems((prev) => [...prev, { id: Date.now(), ...payload }]);
        }
      }
      setEditingItem(null);
    } finally {
      setSaving(false);
    }
  }

  async function toggleSoldOut(item: MenuItem) {
    const nextVal = !item.sold_out;
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, sold_out: nextVal } : it))
    );
    if (SUPABASE_URL && SUPABASE_KEY) {
      await fetch(`${SUPABASE_URL}/rest/v1/menu_items?id=eq.${item.id}`, {
        method: "PATCH",
        headers: restHeaders,
        body: JSON.stringify({ sold_out: nextVal }),
      });
    }
  }

  async function handleDeleteItem(id: number) {
    if (!window.confirm("دڵنیایت لە سڕینەوەی ئەم خواردنە؟")) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (SUPABASE_URL && SUPABASE_KEY) {
      await fetch(`${SUPABASE_URL}/rest/v1/menu_items?id=eq.${id}`, {
        method: "DELETE",
        headers: restHeaders,
      });
    }
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f7f2e8] text-[#2b261d] pb-28 selection:bg-[#9b3d1e] selection:text-white"
      style={{
        fontFamily:
          "'Noto Naskh Arabic', 'Noto Sans Arabic', system-ui, sans-serif",
      }}
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#e4dbc9] bg-[#f7f2e8]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#2b261d]">
              {lang === "ku"
                ? "چێشتخانە و کەبابی ڕێبوار"
                : "مطعم وكباب ريبوار"}
            </h1>
            <p className="text-xs text-[#6e6454]">
              {lang === "ku"
                ? "سلێمانی • شەقامی ڕزگاری • تەرایە کۆنەکە"
                : "السليمانية • شارع رزكاري"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="flex rounded-full border border-[#d6cbb8] bg-[#efe8d8] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("ku")}
                className={`rounded-full px-3 py-1 transition ${
                  lang === "ku"
                    ? "bg-[#3d4423] text-white shadow-sm"
                    : "text-[#5a5143]"
                }`}
              >
                کوردی
              </button>
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`rounded-full px-3 py-1 transition ${
                  lang === "ar"
                    ? "bg-[#3d4423] text-white shadow-sm"
                    : "text-[#5a5143]"
                }`}
              >
                عربي
              </button>
            </div>

            {/* Admin Lock Button */}
            <button
              type="button"
              onClick={() =>
                isAdmin ? setIsAdmin(false) : setShowPinModal(true)
              }
              aria-label="Admin Panel"
              className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs transition ${
                isAdmin
                  ? "border-[#9b3d1e] bg-[#9b3d1e] text-white"
                  : "border-[#d6cbb8] bg-[#efe8d8] text-[#6e6454]"
              }`}
            >
              {isAdmin ? "🔓" : "🔒"}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mx-auto flex max-w-2xl gap-2 overflow-x-auto px-4 pb-3 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#9b3d1e] text-white shadow-sm"
                    : "border border-[#d6cbb8] bg-[#fcf9f2] text-[#4a4236] hover:bg-[#efe8d8]"
                }`}
              >
                {lang === "ku" ? cat.ku : cat.ar}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 pt-5">
        {/* Hero Banner */}
        <section className="mb-6 rounded-3xl border border-[#dfd5c2] bg-gradient-to-br from-[#3d4423] to-[#2c3218] p-5 text-[#faf6ee] shadow-sm">
          <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold tracking-wide">
            {lang === "ku"
              ? "بەخێربێن بۆ چێشتخانەی ڕێبوار"
              : "أهلاً بكم في مطعم ريبوار"}
          </span>
          <h2 className="mt-2 text-lg font-extrabold leading-snug">
            {lang === "ku"
              ? "تامی ڕەسەنی کەبابی کوردی و خواردنی تازەی ڕۆژانە"
              : "أصالة الكباب الكوردي والأكلات الطازجة يومياً"}
          </h2>
          <p className="mt-1 text-xs text-[#e3decb]">
            {lang === "ku"
              ? "گۆشتی بەرخی تازەی خۆماڵی لەسەر خەڵووزی دار • چای سەماوەری بێبەرامبەر دوای نانخواردن"
              : "لحم غنم بلدي طازج على الفحم • شاي سماور مجاني بعد الوجبة"}
          </p>
        </section>

        {/* Admin Toolbar */}
        {isAdmin && (
          <section className="mb-5 flex items-center justify-between rounded-2xl border border-[#9b3d1e]/30 bg-[#fff8f5] p-3.5 shadow-sm">
            <div>
              <p className="text-sm font-bold text-[#9b3d1e]">
                {lang === "ku"
                  ? "بەشی بەڕێوەبردنی مێنوو"
                  : "لوحة إدارة القائمة"}
              </p>
              <p className="text-[11px] text-[#6e6454]">
                {lang === "ku"
                  ? "زیادکردن، گۆڕینی نرخ، یان نیشانکردنی تەواوبوون"
                  : "إضافة، تعديل الأسعار، أو تحديد نفاد الكمية"}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewForm}
              className="rounded-full bg-[#9b3d1e] px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
            >
              {lang === "ku" ? "+ خواردنی نوێ" : "+ طبق جديد"}
            </button>
          </section>
        )}

        {/* Menu Grid */}
        {loading ? (
          <div className="py-12 text-center text-sm text-[#6e6454]">
            {lang === "ku" ? "مێنوو ئامادە دەکرێت..." : "جاري تحميل القائمة..."}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
            {filteredItems.map((item) => {
              const title = lang === "ku" ? item.ku : item.ar || item.ku;
              const desc =
                lang === "ku" ? item.desc_ku : item.desc_ar || item.desc_ku;

              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-2xl border border-[#dfd5c2] bg-[#fcf9f2] shadow-sm transition ${
                    item.sold_out ? "opacity-65" : ""
                  }`}
                >
                  <div>
                    {/* Dish Image */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#efe8d8]">
                      {item.photo_url ? (
                        <img
                          src={item.photo_url}
                          alt={title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-3xl text-[#b6aa94]">
                          🍽️
                        </div>
                      )}

                      {item.sold_out && (
                        <span className="absolute top-2 right-2 rounded-full bg-red-700 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                          {lang === "ku" ? "تەواو بووە" : "نفدت الكمية"}
                        </span>
                      )}
                    </div>

                    {/* Dish Details */}
                    <div className="p-3">
                      <h3 className="text-sm font-extrabold leading-snug text-[#2b261d]">
                        {title}
                      </h3>
                      {desc && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#6e6454]">
                          {desc}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Price & Admin Actions */}
                  <div className="px-3 pb-3 pt-1">
                    <div className="flex items-center justify-between">
                      <span
                        dir="ltr"
                        className="rounded-full bg-[#efe8d8] px-2.5 py-1 text-xs font-extrabold text-[#3d4423]"
                      >
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    {isAdmin && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#e8decb] pt-2 text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="rounded-md bg-[#3d4423] px-2 py-1 text-white"
                        >
                          دەستکاری
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSoldOut(item)}
                          className="rounded-md bg-amber-700 px-2 py-1 text-white"
                        >
                          {item.sold_out ? "بەردەستە" : "تەواوبوو"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id)}
                          className="rounded-md bg-red-700 px-2 py-1 text-white"
                        >
                          سڕینەوە
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* FIXED RESPONSIVE BOTTOM CONTACT & SOCIAL PILL BAR */}
        <footer className="mt-10">
          <div className="mx-auto flex w-full max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-[#d6cbb8] bg-[#faf6ee] px-3 py-2 shadow-sm">
            {/* Phone Pill */}
            <a
              href="tel:07701997965"
              dir="ltr"
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#3d4423] px-3.5 text-xs font-bold text-white transition active:scale-95 sm:h-10 sm:px-4 sm:text-sm"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5 shrink-0"
              >
                <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.07 21 3 13.93 3 5a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z" />
              </svg>
              <span>0770 199 7965</span>
            </a>

            {/* Location Pill */}
            <a
              href="https://maps.google.com/?q=Sulaymaniyah+Rizgari+Street"
              target="_blank"
              rel="noreferrer"
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#9b3d1e] px-3.5 text-xs font-bold text-white transition active:scale-95 sm:h-10 sm:px-4 sm:text-sm"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5 shrink-0"
              >
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
              </svg>
              <span>{lang === "ku" ? "ناونیشان" : "الموقع"}</span>
            </a>

            {/* Social Media Circles (Fixed Proportions & Strict Inner Padding) */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {/* Facebook */}
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6cbb8] bg-white p-2 shadow-2xs transition active:scale-95 sm:h-10 sm:w-10"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 text-[#1877F2] sm:h-5 sm:w-5"
                  fill="currentColor"
                >
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6cbb8] bg-white p-2 shadow-2xs transition active:scale-95 sm:h-10 sm:w-10"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 text-[#E4405F] sm:h-5 sm:w-5"
                  fill="currentColor"
                >
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                </svg>
              </a>

              {/* TikTok */}
              <a
                href="https://www.tiktok.com"
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6cbb8] bg-white p-2 shadow-2xs transition active:scale-95 sm:h-10 sm:w-10"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 text-[#111111] sm:h-5 sm:w-5"
                  fill="currentColor"
                >
                  <path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
                </svg>
              </a>
            </div>
          </div>
        </footer>
      </main>

      {/* Admin PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handlePinSubmit}
            className="w-full max-w-xs rounded-2xl border border-[#dfd5c2] bg-[#fcf9f2] p-5 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-[#2b261d]">
              چوونەژوورەوەی بەڕێوەبەر
            </h3>
            <p className="mt-1 text-xs text-[#6e6454]">
              وشەی نهێنی بنووسە بۆ دەستکاریکردنی مێنوو
            </p>
            <input
              type="password"
              dir="ltr"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••••••••"
              className="mt-3 w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2 text-center text-sm outline-none focus:border-[#9b3d1e]"
              autoFocus
            />
            {pinError && (
              <p className="mt-1.5 text-center text-xs font-bold text-red-600">
                {pinError}
              </p>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#3d4423] py-2 text-xs font-bold text-white"
              >
                چوونەژوورەوە
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPinModal(false);
                  setPinError("");
                }}
                className="rounded-xl border border-[#d6cbb8] px-4 py-2 text-xs font-bold text-[#6e6454]"
              >
                داخستن
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveItem}
            className="w-full max-w-md rounded-2xl border border-[#dfd5c2] bg-[#fcf9f2] p-5 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-[#2b261d]">
              {editingItem.id > 0 ? "دەستکاریکردنی خواردن" : "زیادکردنی خواردنی نوێ"}
            </h3>

            <div className="mt-3 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">بەش</label>
                <select
                  value={formCat}
                  onChange={(e) => setFormCat(e.target.value)}
                  className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                >
                  {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.ku} / {c.ar}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-bold">ناو بە کوردی *</label>
                  <input
                    type="text"
                    required
                    value={formKu}
                    onChange={(e) => setFormKu(e.target.value)}
                    className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">الاسم بالعربي</label>
                  <input
                    type="text"
                    value={formAr}
                    onChange={(e) => setFormAr(e.target.value)}
                    className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold">پێکهاتە بە کوردی</label>
                <input
                  type="text"
                  value={formDescKu}
                  onChange={(e) => setFormDescKu(e.target.value)}
                  className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold">الوصف بالعربي</label>
                <input
                  type="text"
                  value={formDescAr}
                  onChange={(e) => setFormDescAr(e.target.value)}
                  className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-bold">نرخ (دینار) *</label>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="8000"
                    className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">لینکی وێنە (URL)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={formPhotoUrl}
                    onChange={(e) => setFormPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#d6cbb8] bg-white px-3 py-2"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 font-bold">
                <input
                  type="checkbox"
                  checked={formSoldOut}
                  onChange={(e) => setFormSoldOut(e.target.checked)}
                />
                <span>ئەم خواردنە تەواو بووە (Sold Out)</span>
              </label>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-xl bg-[#9b3d1e] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? "پاشەکەوت دەکرێت..." : "پاشەکەوتکردن"}
              </button>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-[#d6cbb8] px-4 py-2.5 text-xs font-bold text-[#6e6454]"
              >
                هەڵوەشاندنەوە
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
