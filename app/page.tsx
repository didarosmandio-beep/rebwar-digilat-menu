'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';

type Lang = 'ku' | 'ar';
type CategoryKey = 'all' | 'main' | 'grill' | 'appetizer';
type DishCategory = Exclude<CategoryKey, 'all'>;

export interface MenuItem {
  id: string;
  cat: DishCategory;
  ku: string;
  ar: string;
  desc_ku?: string | null;
  desc_ar?: string | null;
  price: number;
  sold_out?: boolean;
  photo_url?: string | null;
  sort_order?: number;
}

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/$/, '');
const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

function getSupabaseHeaders(extra: Record<string, string> = {}) {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    ...extra,
  };
  if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

const FALLBACK_MENU: MenuItem[] = [
  { id: 'm1', cat: 'main', ku: 'سادە', ar: 'تمن و مرگ', desc_ku: 'برنجی کوردی لەگەڵ شلەی ڕۆژانە', desc_ar: 'رز مع مرق اليوم', price: 3500, sort_order: 1 },
  { id: 'm2', cat: 'main', ku: 'قەرەخەرمان', ar: 'قرخرمان', desc_ku: 'قەرەخەرمانی کوردی بە تامی ڕەسەن', desc_ar: 'قرخرمان كردي على الطريقة التقليدية', price: 3000, sort_order: 2 },
  { id: 'm3', cat: 'main', ku: 'ساوەر', ar: 'برغل', desc_ku: 'ساوەری کوردی بە ڕۆنی خۆماڵی', desc_ar: 'برغل مطبوخ بالسمن البلدي', price: 3000, sort_order: 3 },
  { id: 'm4', cat: 'main', ku: 'بریانی', ar: 'برياني', desc_ku: 'برنجی بریانی بە بادەم و کشمیش و بەهارات', desc_ar: 'رز برياني باللوز والزبيب والبهارات الخاصة', price: 4000, sort_order: 4 },
  { id: 'm5', cat: 'main', ku: 'بریانی مریشک', ar: 'برياني دجاج', desc_ku: 'نیو مریشکی برژاو لەسەر برنجی بریانی', desc_ar: 'نصف دجاجة محمرة مع رز البرياني والمكسرات', price: 7000, sort_order: 5 },
  { id: 'm6', cat: 'main', ku: 'تشریبی گۆشت', ar: 'تشريب لحم', desc_ku: 'گۆشتی بەرخی نەرم لەگەڵ نانی گەرم و سوور', desc_ar: 'لحم غنم طري مع خبز حار ومرق أحمر', price: 12000, sort_order: 6 },
  { id: 'm7', cat: 'main', ku: 'تشریبی مریشک', ar: 'تشريب دجاج', desc_ku: 'مریشکی کوڵاو لەگەڵ نانی تەڕکراو و ئاوی مریشک', desc_ar: 'دجاج مطبوخ مع خبز التشريب ومرق الدجاج', price: 5000, sort_order: 7 },
  { id: 'm8', cat: 'main', ku: 'مریشکی مەحشی', ar: 'دجاج محشي', desc_ku: 'مریشکی پڕکراو بە برنج و بەهاراتی تایبەت', desc_ar: 'دجاج محشي بالرز والمكسرات والبهارات', price: 7000, sort_order: 8 },
  { id: 'm9', cat: 'main', ku: 'مریشکی هەڵکزاو', ar: 'دجاج محمر', desc_ku: 'مریشکی سوورەوەکراوی بەتام لەگەڵ برنج', desc_ar: 'دجاج محمر بتتبيلة خاصة يقدم مع الرز', price: 7000, sort_order: 9 },
  { id: 'm10', cat: 'main', ku: 'مریشکی کوڵاو', ar: 'دجاج مسلوق', desc_ku: 'مریشکی تازەی کوڵاو لەگەڵ برنج و شلە', desc_ar: 'دجاج طازج مسلوق يقدم مع الرز والمرق', price: 7000, sort_order: 10 },
  { id: 'm11', cat: 'main', ku: 'مریشکی سوورەوەکراو', ar: 'دجاج مقلي', desc_ku: 'مریشکی برژاوی ڕەنگ ئاڵتوونی لەگەڵ برنج', desc_ar: 'دجاج مقلي مقرمش يقدم مع الرز', price: 7000, sort_order: 11 },
  { id: 'm12', cat: 'main', ku: 'مریشکی فڕن', ar: 'دجاج مشوي', desc_ku: 'مریشکی برژاو لە فڕندا بە بەهاراتی تایبەت', desc_ar: 'دجاج مشوي بالفرن بتتبيلة الشيف', price: 7000, sort_order: 12 },
  { id: 'm13', cat: 'main', ku: 'مریشکی ناشف', ar: 'دجاج ناشف', desc_ku: 'پارچە مریشکی سوورەوەکراو بە تەماتە و بیبەر', desc_ar: 'قطع دجاج محمسة مع الطماطم والفلفل', price: 4000, sort_order: 13 },
  { id: 'm14', cat: 'main', ku: 'مریشکی ئومەهات', ar: 'دجاج أمهات', desc_ku: 'مریشکی گەورەی خۆماڵی بە شلەی تایبەت و برنج', desc_ar: 'دجاج أمهات بلدي مطبوخ بعناية مع الرز', price: 10000, sort_order: 14 },
  { id: 'm15', cat: 'main', ku: 'کەڵەشێری کوردی', ar: 'ديك كردي', desc_ku: 'کەڵەشێری خۆماڵی کوڵاو بە شێوازی کوردەواری', desc_ar: 'ديك بلدي كردي مطبوخ على الطريقة التقليدية', price: 12000, sort_order: 15 },
  { id: 'm16', cat: 'main', ku: 'قەلیە', ar: 'قلية لحم', desc_ku: 'قەلیەی گۆشتی بەرخ بە ڕۆنی خۆماڵی', desc_ar: 'قلية لحم غنم طازج بالسمن البلدي', price: 10000, sort_order: 16 },
  { id: 'm17', cat: 'main', ku: 'قۆزی بەرخ', ar: 'قوزي غنم', desc_ku: 'گۆشتی بەرخی نەرم لەسەر برنجی بریانی و بادەم', desc_ar: 'لحم غنم طري مطهو ببطء على رز البرياني', price: 15000, sort_order: 17 },
  { id: 'm18', cat: 'main', ku: 'قۆزی ماینچە', ar: 'قوزي زند', desc_ku: 'ماینچەی بەرخی برژاو لەسەر برنجی بریانی', desc_ar: 'موزة غنم محمرة مع رز البرياني والمكسرات', price: 17000, sort_order: 18 },
  { id: 'm19', cat: 'main', ku: 'قازی کوردی', ar: 'وز كردي', desc_ku: 'قازی خۆماڵی کوڵاو و برژاو لەگەڵ برنج', desc_ar: 'وز بلدي كردي محمر يقدم مع الرز', price: 20000, sort_order: 19 },
  { id: 'm20', cat: 'main', ku: 'قەلی کوردی', ar: 'ديك رومي كردي', desc_ku: 'قەلی خۆماڵی بە برنجی کوردی و بادەم', desc_ar: 'ديك رومي بلدي يقدم مع الرز واللوز', price: 22000, sort_order: 20 },
  { id: 'g1', cat: 'grill', ku: 'کەباب', ar: 'كباب', desc_ku: 'کەبابی گۆشتی بەرخی تازە لەسەر خەڵووز', desc_ar: 'كباب لحم غنم طازج مشوي على الفحم', price: 4500, sort_order: 21 },
  { id: 'g2', cat: 'grill', ku: 'کەبابی مریشک', ar: 'كباب دجاج', desc_ku: 'کەبابی سنگی مریشک بە بەهاراتی تایبەت', desc_ar: 'كباب صدر دجاج متبل ومشوي على الفحم', price: 4000, sort_order: 22 },
  { id: 'g3', cat: 'grill', ku: 'تکەی مریشک', ar: 'شيش طاووق', desc_ku: 'پارچە سنگی مریشکی مەتبەل لەسەر خەڵووز', desc_ar: 'قطع صدر دجاج متبلة مشوية على الفحم', price: 4000, sort_order: 23 },
  { id: 'g4', cat: 'grill', ku: 'باڵ', ar: 'أجنحة دجاج', desc_ku: 'باڵی مریشکی برژاو بە تامی خەڵووز', desc_ar: 'أجنحة دجاج متبلة ومشوية على الفحم', price: 4000, sort_order: 24 },
  { id: 'g5', cat: 'grill', ku: 'تکەی گۆشت', ar: 'تكة لحم', desc_ku: 'پارچە گۆشتی بەرخی نەرم لەسەر خەڵووز', desc_ar: 'قطع لحم غنم طرية مشوية على الفحم', price: 5000, sort_order: 25 },
  { id: 'g6', cat: 'grill', ku: 'جگەر', ar: 'كبد (معلاق)', desc_ku: 'جگەری بەرخی تازە لەسەر خەڵووز', desc_ar: 'كبد غنم طازج مشوي على الفحم', price: 5000, sort_order: 26 },
  { id: 'g7', cat: 'grill', ku: 'تکەی ماسی', ar: 'تكة سمك', desc_ku: 'پارچە ماسی تازە بە بەهاراتی ماسی لەسەر خەڵووز', desc_ar: 'قطع سمك طازج متبلة ومشوية على الفحم', price: 5000, sort_order: 27 },
  { id: 'g8', cat: 'grill', ku: 'پەراسوو', ar: 'أضلاع غنم', desc_ku: 'پەراسووی بەرخی تازە لەسەر خەڵووز', desc_ar: 'ريش غنم طازجة مشوية على الفحم', price: 5000, sort_order: 28 },
  { id: 'g9', cat: 'grill', ku: 'پارچە پەراسوو', ar: 'طبق أضلاع', desc_ku: 'قاپێکی پڕ لە پەراسووی بەرخی برژاو', desc_ar: 'طبق كامل من أضلاع الغنم المشوية', price: 10000, sort_order: 29 },
  { id: 'g10', cat: 'grill', ku: 'دڵ', ar: 'قلوب خروف', desc_ku: 'دڵی بەرخی تازە برژاو لەسەر خەڵووز', desc_ar: 'قلوب غنم طازجة مشوية على الفحم', price: 3500, sort_order: 30 },
  { id: 'g11', cat: 'grill', ku: 'گورچیلە', ar: 'كلي', desc_ku: 'گورچیلەی بەرخی تازە لەسەر خەڵووز', desc_ar: 'كلاوي غنم طازجة مشوية على الفحم', price: 3500, sort_order: 31 },
  { id: 'g12', cat: 'grill', ku: 'کیلۆ باڵ', ar: 'كيلو أجنحة', desc_ku: 'یەک کیلۆ باڵی مریشکی برژاو لەگەڵ نانی گەرم', desc_ar: 'كيلو أجنحة دجاج مشوية مع خبز حار', price: 10000, sort_order: 32 },
  { id: 'g13', cat: 'grill', ku: 'کیلۆ کەبابی گۆشت', ar: 'كيلو كباب لحم', desc_ku: 'یەک کیلۆ کەبابی بەرخی تازە لەگەڵ تەماتە و پیاز', desc_ar: 'كيلو كباب لحم غنم طازج مع طماطم وبصل مشوي', price: 28000, sort_order: 33 },
  { id: 'g14', cat: 'grill', ku: 'سینی میوان', ar: 'صیني الضيوف', desc_ku: 'شیشی کەباب، پەراسوو، تکەی گۆشت و باڵ لەگەڵ نانی گەرم', desc_ar: 'تشكيلة كباب وريش وتكة لحم وأجنحة مع خبز حار', price: 25000, sort_order: 34 },
  { id: 'a1', cat: 'appetizer', ku: 'بیپسی', ar: 'بيبسي', desc_ku: 'خواردنەوەی گازی سارد', desc_ar: 'مشروب غازي بارد', price: 500, sort_order: 35 },
  { id: 'a2', cat: 'appetizer', ku: 'ماستاو', ar: 'لبن (شنينة)', desc_ku: 'ماستاوی خۆماڵی سارد و تازە', desc_ar: 'لبن شنينة بلدي بارد وطازج', price: 1000, sort_order: 36 },
  { id: 'a3', cat: 'appetizer', ku: 'موقەبیلاتی بچووک', ar: 'مقبلات صغيرة', desc_ku: 'هەڵبژاردەیەک لە زەڵاتە و موقەبیلاتی تازە', desc_ar: 'تشكيلة سلطات ومقبلات طازجة', price: 3000, sort_order: 37 },
  { id: 'a4', cat: 'appetizer', ku: 'موقەبیلاتی گەورە', ar: 'مقبلات كبيرة', desc_ku: 'سینیەکی گەورەی موقەبیلات و زەڵاتەی جۆراوجۆر', desc_ar: 'طبق كبير من المقبلات والسلطات المتنوعة', price: 5000, sort_order: 38 },
];

const COPY = {
  ku: {
    brand: 'چێشتخانە و کەبابی ڕێبوار',
    welcome: 'بەخێربێن — لیستی خواردنەکان',
    searchPlaceholder: 'گەڕان بەدوای خواردن...',
    all: 'هەمووی',
    main: 'خواردنە سەرەکییەکان',
    grill: 'برژاوەکان',
    appetizer: 'موقەبیلات و خواردنەوەکان',
    currency: 'د.ع',
    featuredTag: 'تایبەت',
    soldOut: 'تەواوبوو',
    addPhotoHint: 'وێنە',
    descKuPlaceholder: 'وەسفی خواردن (کوردی)...',
    descArPlaceholder: 'وصف الطبق (عربي)...',
    addressShort: 'سلێمانی - شەقامی ڕزگاری، تەرایە کۆنەکە',
    addressFull: 'سلێمانی - شەقامی ڕزگاری، تەرایە کۆنەکە، بەرامبەر چەرەساتی شیراز',
    locationBtn: 'ناونیشان',
    callBtn: '0770 199 7965',
    manageBtn: 'بەڕێوەبردن',
    adminTitle: 'بەڕێوەبردنی مینیۆ',
    pinPrompt: 'کۆدی نهێنی بنووسە',
    unlock: 'کردنەوە',
    addMain: '+ خواردنی سەرەکی',
    addGrill: '+ برژاو',
    addAppetizer: '+ موقەبیلات / خواردنەوە',
    newItemKu: 'بڕگەی نوێ',
    newItemAr: 'صنف جديد',
    confirmDelete: 'دڵنیایت لە سڕینەوەی ئەم بڕگەیە؟',
    deletedOk: 'سڕایەوە ✓',
    saveClose: 'پاشەکەوتکردنی هەمووی و داخستن',
    saving: 'پاشەکەوت دەکرێت...',
    savedOk: 'پاشەکەوت کرا ✓',
    noResults: 'هیچ خواردنێک نەدۆزرایەوە',
  },
  ar: {
    brand: 'مطعم وكباب ريبوار',
    welcome: 'أهلاً وسهلاً — قائمة الطعام',
    searchPlaceholder: 'ابحث عن طبق...',
    all: 'الكل',
    main: 'الأطباق الرئيسية',
    grill: 'المشاوي',
    appetizer: 'مقبلات و مشروبات',
    currency: 'د.ع',
    featuredTag: 'مميز',
    soldOut: 'نفذت الكمية',
    addPhotoHint: 'صورة',
    descKuPlaceholder: 'وصف الطبق (كردي)...',
    descArPlaceholder: 'وصف الطبق (عربي)...',
    addressShort: 'السليمانية - شارع رزكاري، تراية القديمة',
    addressFull: 'السليمانية - شارع رزكاري، تراية القديمة، مقابل مكسرات شيراز',
    locationBtn: 'العنوان',
    callBtn: '0770 199 7965',
    manageBtn: 'إدارة',
    adminTitle: 'إدارة القائمة',
    pinPrompt: 'أدخل الرمز السري',
    unlock: 'دخول',
    addMain: '+ طبق رئيسي',
    addGrill: '+ مشاوي',
    addAppetizer: '+ مقبلات / مشروبات',
    newItemKu: 'بڕگەی نوێ',
    newItemAr: 'صنف جديد',
    confirmDelete: 'هل أنت متأكد من حذف هذا الصنف؟',
    deletedOk: 'تم الحذف ✓',
    saveClose: 'حفظ الكل وإغلاق',
    saving: 'جاري الحفظ...',
    savedOk: 'تم الحفظ ✓',
    noResults: 'لم يتم العثور على أطباق',
  },
};

// Change this to your own secret password/PIN before committing
const ADMIN_PIN = 'rebwar@2026';

export default function RebwarDigitalMenuPage() {
  const [lang, setLang] = useState<Lang>('ku');
  const [activeCat, setActiveCat] = useState<CategoryKey>('all');
  const [adminFilterCat, setAdminFilterCat] = useState<CategoryKey>('all');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<MenuItem[]>(FALLBACK_MENU);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [syncError, setSyncError] = useState<string>('');
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const t = COPY[lang];

  useEffect(() => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;

    const loadLiveMenu = async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/rest/v1/menu_items?select=*&order=sort_order.asc`,
          {
            headers: getSupabaseHeaders(),
            cache: 'no-store',
          }
        );
        if (!res.ok) return;
        const data: MenuItem[] = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setItems(data);
        }
      } catch {
        // Keep fallback menu offline
      }
    };

    loadLiveMenu();
  }, []);

  const saveRowsToSupabase = async (rows: MenuItem[]): Promise<boolean> => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      setSyncError('Missing NEXT_PUBLIC_SUPABASE_URL or KEY in Vercel');
      return false;
    }
    setSyncStatus(t.saving);
    setSyncError('');
    try {
      const payload = rows.map((item) => ({
        id: item.id,
        cat: item.cat,
        ku: item.ku,
        ar: item.ar,
        desc_ku: item.desc_ku || '',
        desc_ar: item.desc_ar || '',
        price: item.price,
        sold_out: Boolean(item.sold_out),
        photo_url: item.photo_url || null,
        sort_order: item.sort_order ?? 0,
        updated_at: new Date().toISOString(),
      }));

      const res = await fetch(`${SUPABASE_URL}/rest/v1/menu_items`, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        }),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text();
        setSyncStatus('');
        setSyncError(`Save failed (${res.status}): ${errText.slice(0, 100)}`);
        return false;
      }

      setSyncStatus(t.savedOk);
      setTimeout(() => setSyncStatus(''), 2500);
      return true;
    } catch (err) {
      setSyncStatus('');
      setSyncError(`Save error: ${err instanceof Error ? err.message : 'failed'}`);
      return false;
    }
  };

  const deleteItemFromSupabase = async (itemId: string) => {
    if (!window.confirm(t.confirmDelete)) return;

    const previousItems = items;
    setItems((prev) => prev.filter((it) => it.id !== itemId));

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
    setSyncStatus(t.saving);
    setSyncError('');
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/menu_items?id=eq.${encodeURIComponent(itemId)}`,
        {
          method: 'DELETE',
          headers: getSupabaseHeaders(),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        setItems(previousItems);
        setSyncStatus('');
        setSyncError(`Delete failed (${res.status}): ${errText.slice(0, 100)}`);
        return;
      }

      setSyncStatus(t.deletedOk);
      setTimeout(() => setSyncStatus(''), 2500);
    } catch (err) {
      setItems(previousItems);
      setSyncStatus('');
      setSyncError(`Delete error: ${err instanceof Error ? err.message : 'failed'}`);
    }
  };

  const updateLocalItem = (id: string, patch: Partial<MenuItem>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch } : it))
    );
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat = activeCat === 'all' || item.cat === activeCat;
      const matchesQuery =
        !q ||
        item.ku.toLowerCase().includes(q) ||
        item.ar.toLowerCase().includes(q) ||
        (item.desc_ku || '').toLowerCase().includes(q) ||
        (item.desc_ar || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [items, activeCat, search]);

  const featuredItem = useMemo(() => {
    if (activeCat !== 'all' || search.trim() !== '') return null;
    return items.find((i) => i.id === 'g14') || items[0] || null;
  }, [items, activeCat, search]);

  const groupedSections = useMemo(() => {
    const order: DishCategory[] = ['main', 'grill', 'appetizer'];
    return order
      .map((catKey) => ({
        key: catKey,
        title: t[catKey],
        dishes: filteredItems.filter((i) => i.cat === catKey),
      }))
      .filter((sec) => sec.dishes.length > 0);
  }, [filteredItems, t]);

  const adminVisibleItems = useMemo(() => {
    if (adminFilterCat === 'all') return items;
    return items.filter((it) => it.cat === adminFilterCat);
  }, [items, adminFilterCat]);

  const handlePhotoSlotClick = (item: MenuItem) => {
    if (isUnlocked && isAdminOpen) {
      setUploadingItemId(item.id);
      fileInputRef.current?.click();
      return;
    }
    setSelectedItem(item);
  };

  const handleAdminPhotoClick = (itemId: string) => {
    if (!isUnlocked) return;
    setUploadingItemId(itemId);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingItemId) return;

    const targetId = uploadingItemId;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const targetSize = 480;
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

        canvas.toBlob(
          async (blob) => {
            if (!blob) return;
            setSyncStatus(t.saving);
            setSyncError('');
            const fileName = `${targetId}_${Date.now()}.webp`;

            if (SUPABASE_URL && SUPABASE_ANON_KEY) {
              const uploadRes = await fetch(
                `${SUPABASE_URL}/storage/v1/object/dish-photos/${fileName}`,
                {
                  method: 'POST',
                  headers: getSupabaseHeaders({
                    'Content-Type': 'image/webp',
                    'x-upsert': 'true',
                  }),
                  body: blob,
                }
              );

              if (!uploadRes.ok) {
                const errText = await uploadRes.text();
                setSyncStatus('');
                setSyncError(`Photo upload failed (${uploadRes.status}): ${errText.slice(0, 80)}`);
                setUploadingItemId(null);
                return;
              }

              const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/dish-photos/${fileName}`;
              const current = items.find((i) => i.id === targetId);
              if (current) {
                const updated = { ...current, photo_url: publicUrl };
                updateLocalItem(targetId, { photo_url: publicUrl });
                await saveRowsToSupabase([updated]);
              }
            }
            setUploadingItemId(null);
          },
          'image/webp',
          0.86
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === ADMIN_PIN) {
      setIsUnlocked(true);
      setPinError(false);
      setPinInput('');
    } else {
      setPinError(true);
    }
  };

  const handleAddItemInCategory = async (category: DishCategory) => {
    const newItem: MenuItem = {
      id: `${category}_${Date.now()}`,
      cat: category,
      ku: t.newItemKu,
      ar: t.newItemAr,
      desc_ku: '',
      desc_ar: '',
      price: category === 'appetizer' ? 1000 : 5000,
      sold_out: false,
      sort_order: 0,
    };
    setItems((prev) => [newItem, ...prev]);
    setAdminFilterCat(category);
    await saveRowsToSupabase([newItem]);
  };

  const handleSaveAllAndClose = async () => {
    const ok = await saveRowsToSupabase(items);
    if (ok) {
      setIsAdminOpen(false);
    }
  };

  const formatPrice = (val: number) => val.toLocaleString('en-US');

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        backgroundColor: '#F7F1E3',
        color: '#1C1712',
        fontFamily: "'Noto Naskh Arabic', 'Noto Sans Arabic', system-ui, sans-serif",
        paddingBottom: 92,
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {/* Centered Editorial Hero Header */}
      <header
        style={{
          maxWidth: 680,
          margin: '0 auto',
          padding: '14px 16px 12px',
          background: 'linear-gradient(180deg, #FCF8EF 0%, #F7F1E3 100%)',
        }}
      >
        {/* Top Utility Row: Address | Language Switcher | Call */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <a
            href="https://maps.app.goo.gl/nMCjjofb5biKh1vA8"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: '0.84rem',
              fontWeight: 700,
              color: '#3B3226',
              textDecoration: 'none',
              padding: '5px 10px',
              borderRadius: 999,
              backgroundColor: '#EFE6D1',
              border: '1px solid #DFCFAF',
            }}
          >
            <span>📍</span>
            <span>{t.locationBtn}</span>
          </a>

          <div
            style={{
              display: 'inline-flex',
              backgroundColor: '#EDE2C8',
              borderRadius: 999,
              padding: 3,
              border: '1px solid #D5BF94',
            }}
          >
            <button
              type="button"
              onClick={() => setLang('ku')}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '5px 14px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: lang === 'ku' ? '#464B26' : 'transparent',
                color: lang === 'ku' ? '#FFFDF7' : '#3B3226',
              }}
            >
              کوردی
            </button>
            <button
              type="button"
              onClick={() => setLang('ar')}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '5px 14px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: lang === 'ar' ? '#9C4321' : 'transparent',
                color: lang === 'ar' ? '#FFFDF7' : '#3B3226',
              }}
            >
              العربية
            </button>
          </div>

          <a
            href="tel:+9647701997965"
            dir="ltr"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#3B3226',
              textDecoration: 'none',
              padding: '5px 10px',
              borderRadius: 999,
              backgroundColor: '#EFE6D1',
              border: '1px solid #DFCFAF',
            }}
          >
            <span>📞</span>
            <span>0770 199 7965</span>
          </a>
        </div>

        {/* Centered Brand Logo & Title */}
        <div style={{ textAlign: 'center', marginBottom: 14 }}>
          <div
            style={{
              width: 96,
              height: 96,
              margin: '0 auto 10px',
              borderRadius: '50%',
              padding: 3,
              backgroundColor: '#FFFDF7',
              border: '2px solid #8E2B2B',
              boxShadow: '0 6px 18px rgba(45, 34, 24, 0.14)',
              overflow: 'hidden',
            }}
          >
            <img
              src="/rebwar-logo.png"
              alt="چێشتخانە و کەبابی ڕێبوار"
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: '1.52rem',
              fontWeight: 800,
              color: '#9C4321',
              letterSpacing: '-0.01em',
            }}
          >
            {t.brand}
          </h1>

          <p
            style={{
              margin: '4px 0 2px',
              fontSize: '0.9rem',
              fontWeight: 700,
              color: '#2B2218',
            }}
          >
            {t.welcome}
          </p>

          <p
            style={{
              margin: 0,
              fontSize: '0.78rem',
              color: '#6B5B47',
            }}
          >
            {t.addressShort}
          </p>
        </div>

        {/* Rounded Search Bar */}
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            style={{
              width: '100%',
              padding: '11px 16px 11px 38px',
              borderRadius: 999,
              border: '1.5px solid #D7C49E',
              backgroundColor: '#FFFDF8',
              fontSize: '0.92rem',
              color: '#1C1712',
              outline: 'none',
              boxSizing: 'border-box',
              boxShadow: '0 2px 8px rgba(45, 34, 24, 0.04)',
            }}
          />
          <span
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#8B775C',
              fontSize: '0.95rem',
              pointerEvents: 'none',
            }}
          >
            🔍
          </span>
        </div>
      </header>

      {/* Sticky Category Pill Chips */}
      <nav
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          backgroundColor: 'rgba(247, 241, 227, 0.95)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid #E3D3B2',
        }}
      >
        <div
          style={{
            maxWidth: 680,
            margin: '0 auto',
            padding: '10px 16px',
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
          }}
        >
          {(['all', 'grill', 'main', 'appetizer'] as CategoryKey[]).map((catKey) => {
            const active = activeCat === catKey;
            const activeBg =
              catKey === 'grill'
                ? '#9C4321'
                : catKey === 'main'
                ? '#464B26'
                : '#3E3828';
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setActiveCat(catKey)}
                style={{
                  whiteSpace: 'nowrap',
                  padding: '8px 16px',
                  borderRadius: 999,
                  border: active ? `1.5px solid ${activeBg}` : '1px solid #D5C199',
                  backgroundColor: active ? activeBg : '#EFE6D1',
                  color: active ? '#FFFDF7' : '#2D2419',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: active ? '0 3px 8px rgba(45, 34, 24, 0.16)' : 'none',
                }}
              >
                {t[catKey]}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Menu Area */}
      <main style={{ maxWidth: 680, margin: '0 auto', padding: '16px 16px 24px' }}>
        {/* Featured Wide Dish Showcase Card */}
        {featuredItem && (
          <div
            onClick={() => setSelectedItem(featuredItem)}
            style={{
              display: 'grid',
              gridTemplateColumns: '46% 54%',
              backgroundColor: '#FFFDF8',
              borderRadius: 18,
              border: '1.5px solid #DFCFAF',
              overflow: 'hidden',
              marginBottom: 22,
              boxShadow: '0 4px 14px rgba(45, 34, 24, 0.07)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                position: 'relative',
                minHeight: 156,
                backgroundColor: '#EFE4CA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {featuredItem.photo_url ? (
                <img
                  src={featuredItem.photo_url}
                  alt={lang === 'ku' ? featuredItem.ku : featuredItem.ar}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ textAlign: 'center', color: '#9C7A3C', padding: 12 }}>
                  <div style={{ fontSize: '1.8rem', marginBottom: 4 }}>🍽️</div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                    {t.brand}
                  </div>
                </div>
              )}

              <span
                dir="ltr"
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 10,
                  backgroundColor: '#9C4321',
                  color: '#FFFDF7',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  padding: '4px 10px',
                  borderRadius: 999,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.22)',
                }}
              >
                {formatPrice(featuredItem.price)} {t.currency}
              </span>
            </div>

            <div
              style={{
                padding: '13px 14px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <span
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#F3E7C8',
                  color: '#784222',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 9px',
                  borderRadius: 999,
                  border: '1px solid #DFCFAF',
                }}
              >
                ★ {t.featuredTag}
              </span>

              <div
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: '#1C1712',
                  lineHeight: 1.3,
                }}
              >
                {lang === 'ku' ? featuredItem.ku : featuredItem.ar}
              </div>

              {(lang === 'ku' ? featuredItem.desc_ku : featuredItem.desc_ar) && (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.8rem',
                    lineHeight: 1.45,
                    color: '#5C4D3B',
                  }}
                >
                  {lang === 'ku' ? featuredItem.desc_ku : featuredItem.desc_ar}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Category Sections with 2-Column Photo Grid */}
        {groupedSections.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '44px 16px',
              color: '#784222',
              fontWeight: 700,
            }}
          >
            {t.noResults}
          </div>
        ) : (
          groupedSections.map((sec) => (
            <section key={sec.key} style={{ marginBottom: 26 }}>
              {/* Editorial Section Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1.5px solid #DFCFAF',
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontSize: '1.08rem',
                    fontWeight: 800,
                    color: sec.key === 'grill' ? '#9C4321' : '#464B26',
                  }}
                >
                  {sec.title}
                </h2>
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: '#7A6852',
                    backgroundColor: '#EFE6D1',
                    padding: '2px 9px',
                    borderRadius: 999,
                  }}
                >
                  {sec.dishes.length}
                </span>
              </div>

              {/* 2-Column Dish Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 12,
                }}
              >
                {sec.dishes.map((item) => {
                  const primaryName = lang === 'ku' ? item.ku : item.ar;
                  const dishDesc = lang === 'ku' ? item.desc_ku : item.desc_ar;
                  return (
                    <article
                      key={item.id}
                      onClick={() => handlePhotoSlotClick(item)}
                      style={{
                        backgroundColor: '#FFFDF8',
                        borderRadius: 16,
                        border: '1.5px solid #E2D3B5',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '0 3px 10px rgba(45, 34, 24, 0.05)',
                        opacity: item.sold_out ? 0.6 : 1,
                        cursor: 'pointer',
                      }}
                    >
                      {/* Top Dish Image Container */}
                      <div
                        style={{
                          position: 'relative',
                          width: '100%',
                          aspectRatio: '4 / 3',
                          backgroundColor: '#F1E6CC',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        {item.photo_url ? (
                          <img
                            src={item.photo_url}
                            alt={primaryName}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          <svg
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#B09362"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="3" y="3" width="18" height="18" rx="3" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <path d="M21 15l-5-5L5 21" />
                          </svg>
                        )}

                        {/* Top-Left Price Pill */}
                        <span
                          dir="ltr"
                          style={{
                            position: 'absolute',
                            top: 8,
                            left: 8,
                            backgroundColor: '#9C4321',
                            color: '#FFFDF7',
                            fontWeight: 800,
                            fontSize: '0.75rem',
                            padding: '3px 9px',
                            borderRadius: 999,
                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
                          }}
                        >
                          {formatPrice(item.price)} {t.currency}
                        </span>

                        {/* Sold Out Badge */}
                        {item.sold_out && (
                          <span
                            style={{
                              position: 'absolute',
                              bottom: 8,
                              right: 8,
                              backgroundColor: 'rgba(28, 23, 18, 0.85)',
                              color: '#FFFDF7',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 6,
                            }}
                          >
                            {t.soldOut}
                          </span>
                        )}
                      </div>

                      {/* Bottom Dish Name & Description */}
                      <div
                        style={{
                          padding: '10px 11px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <h3
                          style={{
                            margin: 0,
                            fontSize: '0.96rem',
                            fontWeight: 800,
                            color: '#1C1712',
                            lineHeight: 1.35,
                            textDecoration: item.sold_out ? 'line-through' : 'none',
                          }}
                        >
                          {primaryName}
                        </h3>
                        {dishDesc && (
                          <p
                            style={{
                              margin: 0,
                              fontSize: '0.75rem',
                              lineHeight: 1.45,
                              color: '#6E5D48',
                            }}
                          >
                            {dishDesc}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}

        {/* Sub-Footer Full Address & Owner Admin Button */}
        <div
          style={{
            marginTop: 12,
            paddingTop: 16,
            borderTop: '1px dashed #D7C49E',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 12px',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#5C4D3B',
            }}
          >
            {t.addressFull}
          </p>

          <button
            type="button"
            onClick={() => setIsAdminOpen(true)}
            style={{
              background: '#EFE6D1',
              border: '1px dashed #B68E42',
              color: '#784222',
              borderRadius: 999,
              padding: '6px 14px',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ⚙️ {t.manageBtn}
          </button>
        </div>
      </main>

      {/* Floating Bottom Quick-Action & Social Dock */}
      <div
        style={{
          position: 'fixed',
          bottom: 12,
          left: 0,
          right: 0,
          zIndex: 30,
          padding: '0 12px',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            maxWidth: 640,
            width: '100%',
            boxSizing: 'border-box',
            margin: '0 auto',
            backgroundColor: 'rgba(255, 253, 248, 0.95)',
            backdropFilter: 'blur(10px)',
            border: '1.5px solid #D5BF94',
            borderRadius: 28,
            padding: '7px 12px',
            boxShadow: '0 8px 24px rgba(35, 26, 16, 0.16)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
            <a
              href="tel:+9647701997965"
              dir="ltr"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 999,
                backgroundColor: '#464B26',
                color: '#FFFDF7',
                fontWeight: 800,
                fontSize: '0.78rem',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <span>📞</span>
              <span>{t.callBtn}</span>
            </a>

            <a
              href="https://maps.app.goo.gl/nMCjjofb5biKh1vA8"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '7px 12px',
                borderRadius: 999,
                backgroundColor: '#9C4321',
                color: '#FFFDF7',
                fontWeight: 800,
                fontSize: '0.78rem',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <span>📍</span>
              <span>{t.locationBtn}</span>
            </a>
          </div>

          {/* Circular Social Media Icon Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <a
              href="https://www.facebook.com/share/1AELUCvyNY/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              style={{
                width: 34,
                height: 34,
                minWidth: 34,
                minHeight: 34,
                flexShrink: 0,
                boxSizing: 'border-box',
                overflow: 'hidden',
                borderRadius: '50%',
                backgroundColor: '#F7F1E3',
                border: '1px solid #D5BF94',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 6,
              }}
            >
              <img
                src="/facebook-logo.png"
                alt="Facebook"
                style={{
                  width: 20,
                  height: 20,
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </a>

            <a
              href="https://instagram.com/cheshtxana.kababi.rebwar"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              style={{
                width: 34,
                height: 34,
                minWidth: 34,
                minHeight: 34,
                flexShrink: 0,
                boxSizing: 'border-box',
                overflow: 'hidden',
                borderRadius: '50%',
                backgroundColor: '#F7F1E3',
                border: '1px solid #D5BF94',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 6,
              }}
            >
              <img
                src="/instagram-logo.png"
                alt="Instagram"
                style={{
                  width: 20,
                  height: 20,
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </a>

            <a
              href="https://www.tiktok.com/@cheshtxanaw.kababy.rebwar"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              style={{
                width: 34,
                height: 34,
                minWidth: 34,
                minHeight: 34,
                flexShrink: 0,
                boxSizing: 'border-box',
                overflow: 'hidden',
                borderRadius: '50%',
                backgroundColor: '#F7F1E3',
                border: '1px solid #D5BF94',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 6,
              }}
            >
              <img
                src="/tiktok-logo.png"
                alt="TikTok"
                style={{
                  width: 20,
                  height: 20,
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </a>
          </div>
        </div>
      </div>

      {/* Full-View Dish Lightbox Modal */}
      {selectedItem && (
        <div
          onClick={() => setSelectedItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(20, 15, 10, 0.78)',
            backdropFilter: 'blur(4px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 440,
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#FFFDF8',
              borderRadius: 22,
              border: '2px solid #D5BF94',
              overflow: 'hidden',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.35)',
              position: 'relative',
            }}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label="Close"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                zIndex: 2,
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.6)',
                backgroundColor: 'rgba(28, 23, 18, 0.72)',
                color: '#FFFDF7',
                fontSize: '1rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>

            {/* Full Photo Area */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '1 / 1',
                backgroundColor: '#EFE4CA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {selectedItem.photo_url ? (
                <img
                  src={selectedItem.photo_url}
                  alt={lang === 'ku' ? selectedItem.ku : selectedItem.ar}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <div style={{ textAlign: 'center', color: '#9C7A3C' }}>
                  <div style={{ fontSize: '3.2rem', marginBottom: 6 }}>🍽️</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                    {t.brand}
                  </div>
                </div>
              )}

              {/* Price Badge */}
              <span
                dir="ltr"
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 12,
                  backgroundColor: '#9C4321',
                  color: '#FFFDF7',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  padding: '6px 14px',
                  borderRadius: 999,
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                }}
              >
                {formatPrice(selectedItem.price)} {t.currency}
              </span>

              {selectedItem.sold_out && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: 12,
                    right: 12,
                    backgroundColor: 'rgba(28, 23, 18, 0.88)',
                    color: '#FFFDF7',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    padding: '5px 12px',
                    borderRadius: 8,
                  }}
                >
                  {t.soldOut}
                </span>
              )}
            </div>

            {/* Item Title & Description */}
            <div style={{ padding: '16px 18px 20px' }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: '1.28rem',
                  fontWeight: 800,
                  color: '#1C1712',
                  lineHeight: 1.35,
                  textDecoration: selectedItem.sold_out ? 'line-through' : 'none',
                }}
              >
                {lang === 'ku' ? selectedItem.ku : selectedItem.ar}
              </h2>

              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: '#8B775C',
                }}
              >
                {lang === 'ku' ? selectedItem.ar : selectedItem.ku}
              </p>

              {(lang === 'ku' ? selectedItem.desc_ku : selectedItem.desc_ar) && (
                <p
                  style={{
                    margin: '12px 0 0',
                    paddingTop: 12,
                    borderTop: '1px solid #EAE0CA',
                    fontSize: '0.94rem',
                    lineHeight: 1.6,
                    color: '#4E3F2E',
                  }}
                >
                  {lang === 'ku' ? selectedItem.desc_ku : selectedItem.desc_ar}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner Quick-Edit Modal */}
      {isAdminOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(25, 20, 15, 0.65)',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 620,
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#FFFDF7',
              borderRadius: 16,
              border: '2px solid #BC964B',
              padding: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#464B26' }}>
                  {t.adminTitle}
                </h2>
                {syncStatus && (
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2E7D32' }}>
                    {syncStatus}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsAdminOpen(false)}
                style={{
                  border: 'none',
                  background: '#EFE3C2',
                  borderRadius: 8,
                  padding: '6px 12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            {syncError && (
              <div
                dir="ltr"
                style={{
                  backgroundColor: '#FDE8E2',
                  border: '1px solid #C62828',
                  color: '#8E1919',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  marginBottom: 12,
                }}
              >
                {syncError}
              </div>
            )}

            {!isUnlocked ? (
              <form onSubmit={handleUnlock} style={{ textAlign: 'center', padding: '16px 0' }}>
                <p style={{ fontWeight: 700, marginBottom: 10 }}>{t.pinPrompt}</p>
                <input
                  type="password"
                  inputMode="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: pinError ? '2px solid #C62828' : '1.5px solid #C9A358',
                    textAlign: 'center',
                    fontSize: '1.1rem',
                    letterSpacing: 3,
                    marginBottom: 12,
                  }}
                />
                <br />
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#464B26',
                    color: '#FFF9E6',
                    border: 'none',
                    borderRadius: 10,
                    padding: '9px 22px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t.unlock}
                </button>
              </form>
            ) : (
              <div>
                {/* Per-Category Add Buttons */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleAddItemInCategory('main')}
                    style={{
                      backgroundColor: '#434724',
                      color: '#FFF9E6',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t.addMain}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddItemInCategory('grill')}
                    style={{
                      backgroundColor: '#9E4320',
                      color: '#FFF9E6',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t.addGrill}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddItemInCategory('appetizer')}
                    style={{
                      backgroundColor: '#784222',
                      color: '#FFF9E6',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t.addAppetizer}
                  </button>
                </div>

                {/* Category Filter Tabs inside Admin */}
                <div
                  style={{
                    display: 'flex',
                    gap: 6,
                    overflowX: 'auto',
                    paddingBottom: 10,
                    marginBottom: 8,
                    borderBottom: '1px solid #E8D7B0',
                  }}
                >
                  {(['all', 'main', 'grill', 'appetizer'] as CategoryKey[]).map((catKey) => {
                    const active = adminFilterCat === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setAdminFilterCat(catKey)}
                        style={{
                          whiteSpace: 'nowrap',
                          padding: '5px 11px',
                          borderRadius: 999,
                          border: active ? '1.5px solid #464B26' : '1px solid #C9A358',
                          backgroundColor: active ? '#464B26' : '#FAF3DC',
                          color: active ? '#FFF9E6' : '#2D2419',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {t[catKey]}
                      </button>
                    );
                  })}
                </div>

                {/* Editable Item Cards */}
                {adminVisibleItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '10px 0',
                      borderBottom: '1px solid #E8D7B0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    {/* Row 1: Photo + Kurdish Title + Arabic Title */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '44px 1fr 1fr',
                        gap: 6,
                        alignItems: 'center',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleAdminPhotoClick(item.id)}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 8,
                          border: '1px solid #C9A358',
                          backgroundColor: '#F4E7C3',
                          padding: 0,
                          overflow: 'hidden',
                          cursor: 'pointer',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                        }}
                      >
                        {item.photo_url ? (
                          <img
                            src={item.photo_url}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          `+${t.addPhotoHint}`
                        )}
                      </button>

                      <input
                        type="text"
                        value={item.ku}
                        onChange={(e) => updateLocalItem(item.id, { ku: e.target.value })}
                        style={{
                          padding: '7px 8px',
                          borderRadius: 6,
                          border: '1px solid #D3B473',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      />

                      <input
                        type="text"
                        value={item.ar}
                        onChange={(e) => updateLocalItem(item.id, { ar: e.target.value })}
                        style={{
                          padding: '7px 8px',
                          borderRadius: 6,
                          border: '1px solid #D3B473',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    {/* Row 2: Kurdish Description + Arabic Description */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 6,
                      }}
                    >
                      <input
                        type="text"
                        value={item.desc_ku || ''}
                        placeholder={t.descKuPlaceholder}
                        onChange={(e) =>
                          updateLocalItem(item.id, { desc_ku: e.target.value })
                        }
                        style={{
                          padding: '6px 8px',
                          borderRadius: 6,
                          border: '1px solid #E2CFA3',
                          backgroundColor: '#FFFDF9',
                          fontSize: '0.78rem',
                          color: '#4E3F2E',
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      />

                      <input
                        type="text"
                        value={item.desc_ar || ''}
                        placeholder={t.descArPlaceholder}
                        onChange={(e) =>
                          updateLocalItem(item.id, { desc_ar: e.target.value })
                        }
                        style={{
                          padding: '6px 8px',
                          borderRadius: 6,
                          border: '1px solid #E2CFA3',
                          backgroundColor: '#FFFDF9',
                          fontSize: '0.78rem',
                          color: '#4E3F2E',
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    {/* Row 3: Category + Price + Sold Out + Delete */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <select
                        value={item.cat}
                        onChange={(e) =>
                          updateLocalItem(item.id, {
                            cat: e.target.value as DishCategory,
                          })
                        }
                        style={{
                          padding: '6px 8px',
                          borderRadius: 6,
                          border: '1px solid #D3B473',
                          backgroundColor: '#FAF3DC',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#2B2218',
                        }}
                      >
                        <option value="main">{t.main}</option>
                        <option value="grill">{t.grill}</option>
                        <option value="appetizer">{t.appetizer}</option>
                      </select>

                      <input
                        type="number"
                        step={250}
                        value={item.price}
                        onChange={(e) =>
                          updateLocalItem(item.id, { price: Number(e.target.value) || 0 })
                        }
                        style={{
                          width: 95,
                          padding: '6px 8px',
                          borderRadius: 6,
                          border: '1px solid #D3B473',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                        }}
                      />

                      <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(item.sold_out)}
                          onChange={(e) =>
                            updateLocalItem(item.id, { sold_out: e.target.checked })
                          }
                        />{' '}
                        {t.soldOut}
                      </label>

                      <button
                        type="button"
                        onClick={() => deleteItemFromSupabase(item.id)}
                        title="Delete item"
                        style={{
                          backgroundColor: '#FDE8E2',
                          color: '#9C4321',
                          border: '1px solid #E5A99B',
                          borderRadius: 6,
                          padding: '5px 9px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}

                <div style={{ marginTop: 14, textAlign: 'left' }}>
                  <button
                    type="button"
                    onClick={handleSaveAllAndClose}
                    style={{
                      backgroundColor: '#9C4321',
                      color: '#FFF9E6',
                      border: 'none',
                      borderRadius: 10,
                      padding: '10px 20px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t.saveClose}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
