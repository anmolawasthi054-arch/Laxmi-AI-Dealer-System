export type WhiteLabelThemeName =
  | 'Forest Gold'
  | 'Titanium Pro'
  | 'Sapphire Luxe'
  | 'Copper Ember'
  | 'Ruby Velvet'
  | 'Amethyst Pro';

export type LockStatus = 'active' | 'expiring_soon' | 'soft_locked' | 'clock_tamper';
export type SheetSyncStatus = 'synced' | 'pending' | 'offline' | 'manual_check';
export type UnlockDuration = '30d' | '180d' | '1Yr';

export const WHITE_LABEL_THEMES: ReadonlyArray<{
  name: WhiteLabelThemeName;
  nameHi: string;
  swatch: string;
  accent: string;
}> = [
  { name: 'Forest Gold', nameHi: 'फॉरेस्ट गोल्ड', swatch: '#0d2b22', accent: '#e3a428' },
  { name: 'Titanium Pro', nameHi: 'टाइटेनियम प्रो', swatch: '#1e293b', accent: '#94a3b8' },
  { name: 'Sapphire Luxe', nameHi: 'सैफायर लक्स', swatch: '#0c1f4a', accent: '#38bdf8' },
  { name: 'Copper Ember', nameHi: 'कॉपर एम्बर', swatch: '#351b14', accent: '#ea580c' },
  { name: 'Ruby Velvet', nameHi: 'रूबी वेलवेट', swatch: '#3b0d1b', accent: '#f43f5e' },
  { name: 'Amethyst Pro', nameHi: 'अमेथिस्ट प्रो', swatch: '#271242', accent: '#c084fc' },
];

export interface VerifiedPlanSpec {
  id: 'monthly' | 'six_monthly' | 'addon_book' | 'annual_custom';
  label: string;
  labelHi: string;
  amount: number;
  durationDays: number;
  unlockDuration: UnlockDuration;
  isBook?: boolean;
  summary: string;
  summaryHi: string;
}

export const VERIFIED_PLANS: readonly VerifiedPlanSpec[] = [
  {
    id: 'monthly',
    label: 'Monthly Plan',
    labelHi: 'मासिक प्लान (Monthly)',
    amount: 499,
    durationDays: 30,
    unlockDuration: '30d',
    summary: '₹499 / 30 days · Offline 1-time unlock code + Seller PIN',
    summaryHi: '₹499 / 30 दिन · ऑफलाइन 1-टाइम अनलॉक कोड + Seller PIN',
  },
  {
    id: 'six_monthly',
    label: '6-Monthly Plan',
    labelHi: '6-महीने प्लान (6-Monthly)',
    amount: 2499,
    durationDays: 180,
    unlockDuration: '180d',
    summary: '₹2,499 / 180 days · Save ₹495 vs monthly · Sheet License Sync',
    summaryHi: '₹2,499 / 180 दिन · ₹495 की बचत · Sheet लाइसेंस सिंक',
  },
  {
    id: 'addon_book',
    label: 'Paid Add-On Book',
    labelHi: 'पेड ऐड-ऑन बुक (Add-On PDF)',
    amount: 299,
    durationDays: 3650,
    unlockDuration: '1Yr',
    isBook: true,
    summary: '₹299 one-time · Device-locked PDF code (BOOK-YYMMDD-XXXXXX)',
    summaryHi: '₹299 एक बार · डिवाइस-लॉक्ड कोड (BOOK-YYMMDD-XXXXXX)',
  },
  {
    id: 'annual_custom',
    label: 'Annual License (1Yr)',
    labelHi: 'वार्षिक लाइसेंस (1 वर्ष)',
    amount: 4499,
    durationDays: 365,
    unlockDuration: '1Yr',
    summary: '365 days · 1Yr offline unlock code (editable price)',
    summaryHi: '365 दिन · 1 साल ऑफलाइन अनलॉक कोड (कीमत बदल सकते हैं)',
  },
];

export const VERIFIED_PRODUCT_KB = {
  productName: 'SmartDukan Pro v2.0 (White-Label Mobile Shop APK)',
  shortProductName: 'SmartDukan Pro v2.0',
  platform: 'Android APK (Demo) + Google Play Store Clean AAB + Web Link',
  supportDeskLabel: 'Sarathi AI Official Support Desk',
  supportDeskLabelHi: 'सारथी AI आधिकारिक सपोर्ट डेस्क',
  defaultUpiPlaceholder: 'admin-upi@bank',

  trialAndLock: {
    trialDays: 10,
    alertThresholdDays: 3,
    deviceIdFormat: 'LMS-XXXX-XXXX',
    softLockMessage: 'Data 100% safe — soft-lock restricts access only until renewal.',
    softLockMessageHi: 'डेटा 100% सुरक्षित — रिन्यूअल होने तक केवल एक्सेस सॉफ्ट-लॉक होता है।',
    clockTamperProtection: 'HTTP Date header verification prevents device clock manipulation.',
    clockTamperProtectionHi: 'HTTP Date हेडर जांच से मोबाइल की तारीख बदलकर ट्रायल बढ़ाने से सुरक्षा।',
    remoteSheetSync: 'Google Sheet / Apps Script remote license verification.',
    refreshButtonLabel: 'Payment Status Check करें',
  },

  sellerAdminAndPlans: {
    monthlyPriceInr: 499,
    sixMonthlyPriceInr: 2499,
    sixMonthlyDays: 180,
    addonBookPriceInr: 299,
    offlineUnlockDurations: ['30d', '180d', '1Yr'] as const,
    pinSecurity: 'SHA-256 salted Seller PIN',
    playStoreNotice:
      'Never upload the Demo APK directly to Google Play Store. Always publish using the Clean Play Store AAB build with Firebase AI.',
    playStoreNoticeHi:
      'Demo APK को कभी भी सीधे Google Play Store पर अपलोड न करें। Play Store के लिए हमेशा Clean AAB बिल्ड (Firebase AI सहित) ही उपयोग करें।',
  },

  whiteLabelBranding: {
    logoPicker: 'Custom gallery logo picker (no storage permission required)',
    themes: WHITE_LABEL_THEMES,
    syncedSurfaces: [
      'Splash Screen',
      'OTP Login Screen',
      'Hindi TTS Welcome Voice',
      'AI Video Canvas & Watermark',
      'Golden Digital ID Card',
      'Printable ZXing QR Poster',
      'Customer AI Assistant Prompts',
    ],
  },

  dualPdfMonetization: {
    freePdf: 'Free Complete App Guide & Business Report PDF',
    freePdfHi: 'फ्री संपूर्ण ऐप गाइड और बिज़नेस रिपोर्ट PDF',
    paidBook: 'Paid Add-On Business Growth Book (₹299 default, device-locked code BOOK-YYMMDD-XXXXXX)',
    paidBookHi: 'पेड ऐड-ऑन बिज़नेस ग्रोथ बुक (₹299 डिफ़ॉल्ट, डिवाइस-लॉक्ड कोड BOOK-YYMMDD-XXXXXX)',
    bookCodeFormat: 'BOOK-YYMMDD-XXXXXX',
  },

  security: {
    noHardcodedKey: 'No hardcoded Gemini API key inside the Android APK.',
    playStoreAi: 'Play Store Clean AAB uses keyless Firebase AI Logic (App Check).',
    demoApkAi: 'Demo APK calls Secure Server AI Proxy URL.',
  },

  verifiedSummaryLines: [
    '1. 10-Day Free Demo Trial · Unique Device ID (LMS-XXXX-XXXX) · Live red countdown at ≤3 days · Automatic Soft-Lock (data 100% safe)',
    '2. Clock-Tamper Protection (HTTP Date header verification) · Remote Google Sheet / Apps Script license sync · Manual "Payment Status Check करें" button',
    '3. Plans: Monthly ₹499 (30d) · 6-Monthly ₹2,499 (180d) · Offline 1-time unlock code (30d / 180d / 1Yr) · SHA-256 salted Seller PIN',
    '4. 1-Tap White-Label Branding: Custom gallery logo (no storage permission) + 6 Premium Themes (Forest Gold, Titanium Pro, Sapphire Luxe, Copper Ember, Ruby Velvet, Amethyst Pro)',
    '5. Dynamic shop name/owner/phone/location/special offer synced across Splash, Login, TTS Welcome Voice, AI Video Watermark, Digital ID Card, QR Poster & AI Prompts',
    '6. Dual PDF Monetization: Free Complete App Guide & Business Report PDF + Paid Add-On Book (₹299, device-locked BOOK-YYMMDD-XXXXXX)',
    '7. 11 Customer Features: OTP Login & Voice Welcome, 0% EMI Banners, 7-Category Store, 4-Step Repair (18 brands/15 parts), Live AI Exchange, 20% Student Pass, Voice/Photo AI, Golden Card, Video Proof, VIP Profile, ZXing QR Poster',
    '8. 7 PIN-Locked Owner Tabs: Bookings, Digital IDs, Student Folder, Secret PDF Locker, Hisab-Kitab & AI Audit, Products/Parts/Videos Control, Settings & Google Drive/Sheet Auto-Sync',
    '9. Security & Play Store Rule: No hardcoded Gemini key in APK (Play Store Clean AAB uses Firebase AI; Demo APK uses Secure Server AI Proxy). Never upload Demo APK directly to Play Store.',
  ],
} as const;

export const VERIFIED_PRICING_TEXT =
  '10-Day Free Demo Trial (LMS-XXXX-XXXX, data-safe soft-lock) · Monthly ₹499 (30 days) · 6-Monthly ₹2,499 (180 days) · Paid Add-On Book ₹299 (BOOK-YYMMDD-XXXXXX) · Free Complete App Guide PDF included · Offline 1-time unlock code (30d/180d/1Yr) · Manual UPI Verification';

/**
 * Generates a unique Device ID in the exact `LMS-XXXX-XXXX` format.
 */
export function generateDeviceId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `LMS-${block()}-${block()}`;
}

/**
 * Generates a device-locked Add-On Book code in exact `BOOK-YYMMDD-XXXXXX` format.
 */
export function generateBookCode(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `BOOK-${yy}${mm}${dd}-${rand}`;
}

/**
 * Generates an offline 1-time unlock code tagged with duration (`30d` / `180d` / `1Yr`).
 */
export function generateUnlockCode(duration: UnlockDuration = '30d'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `ULK-${duration.toUpperCase()}-${part(4)}-${part(4)}`;
}

/**
 * Embeds/extracts compact structured metadata inside existing Firestore text fields
 * (`notes`, `trialActivity`, `verificationNotes`) so strict `firestore.rules`
 * `hasOnly([...])` validation stays 100% untouched while data persists cross-device.
 */
export interface RecordMeta {
  deviceId?: string;
  selectedTheme?: WhiteLabelThemeName | string;
  lockStatus?: LockStatus;
  sheetSyncStatus?: SheetSyncStatus;
  unlockCode?: string;
  bookCode?: string;
  playStoreAab?: boolean;
}

const META_REGEX = /\[\[META:([^\]]+)\]\]/;

export function parseRecordMeta(rawText?: string | null): { cleanText: string; meta: RecordMeta } {
  const input = rawText ?? '';
  const match = input.match(META_REGEX);
  if (!match) {
    return { cleanText: input.trim(), meta: {} };
  }
  const cleanText = input.replace(META_REGEX, '').trim();
  const meta: RecordMeta = {};
  match[1].split(';').forEach((pair) => {
    const eq = pair.indexOf('=');
    if (eq === -1) return;
    const key = pair.slice(0, eq).trim();
    const val = decodeURIComponent(pair.slice(eq + 1).trim());
    if (!val) return;
    if (key === 'deviceId') meta.deviceId = val;
    else if (key === 'theme') meta.selectedTheme = val;
    else if (
      key === 'lock' &&
      (val === 'active' || val === 'expiring_soon' || val === 'soft_locked' || val === 'clock_tamper')
    ) {
      meta.lockStatus = val;
    } else if (
      key === 'sync' &&
      (val === 'synced' || val === 'pending' || val === 'offline' || val === 'manual_check')
    ) {
      meta.sheetSyncStatus = val;
    } else if (key === 'unlockCode') meta.unlockCode = val;
    else if (key === 'bookCode') meta.bookCode = val;
    else if (key === 'aab') meta.playStoreAab = val === '1';
  });
  return { cleanText, meta };
}

export function serializeRecordMeta(cleanText: string, meta: RecordMeta, maxLen = 1950): string {
  const parts: string[] = [];
  if (meta.deviceId?.trim()) parts.push(`deviceId=${encodeURIComponent(meta.deviceId.trim())}`);
  if (meta.selectedTheme?.trim()) parts.push(`theme=${encodeURIComponent(meta.selectedTheme.trim())}`);
  if (meta.lockStatus) parts.push(`lock=${encodeURIComponent(meta.lockStatus)}`);
  if (meta.sheetSyncStatus) parts.push(`sync=${encodeURIComponent(meta.sheetSyncStatus)}`);
  if (meta.unlockCode?.trim()) parts.push(`unlockCode=${encodeURIComponent(meta.unlockCode.trim())}`);
  if (meta.bookCode?.trim()) parts.push(`bookCode=${encodeURIComponent(meta.bookCode.trim())}`);
  if (meta.playStoreAab) parts.push('aab=1');

  const tag = parts.length > 0 ? `[[META:${parts.join(';')}]]` : '';
  const body = cleanText.trim();
  if (!tag) return body.slice(0, maxLen);
  const avail = Math.max(0, maxLen - tag.length - 1);
  return body ? `${body.slice(0, avail)}\n${tag}` : tag;
}

/**
 * Computes live remaining days and auto-derived lock status (red alert at ≤3 days).
 */
export function computeTrialCountdown(endDate?: string, explicitLock?: LockStatus): {
  daysLeft: number | null;
  effectiveLock: LockStatus;
  isUrgent: boolean;
} {
  const daysLeft = endDate
    ? Math.ceil((new Date(`${endDate}T23:59:59`).getTime() - Date.now()) / 86_400_000)
    : null;

  if (explicitLock === 'clock_tamper') {
    return { daysLeft, effectiveLock: 'clock_tamper', isUrgent: true };
  }
  if (explicitLock === 'soft_locked') {
    return { daysLeft, effectiveLock: 'soft_locked', isUrgent: true };
  }
  if (daysLeft !== null && daysLeft < 0) {
    return { daysLeft, effectiveLock: 'soft_locked', isUrgent: true };
  }
  if (daysLeft !== null && daysLeft <= 3) {
    return { daysLeft, effectiveLock: 'expiring_soon', isUrgent: true };
  }
  return { daysLeft, effectiveLock: explicitLock ?? 'active', isUrgent: false };
}

/**
 * Checks HTTP Date header against local device clock to detect clock tampering.
 */
export async function checkServerClockDrift(): Promise<{
  ok: boolean;
  driftMinutes: number;
  serverTimeLabel: string;
}> {
  try {
    const res = await fetch('/api/health', { method: 'HEAD', cache: 'no-store' });
    const dateHdr = res.headers.get('Date');
    if (!dateHdr) {
      return { ok: true, driftMinutes: 0, serverTimeLabel: new Date().toLocaleTimeString() };
    }
    const serverMs = new Date(dateHdr).getTime();
    const diffMin = Math.round(Math.abs(Date.now() - serverMs) / 60_000);
    return {
      ok: diffMin <= 15,
      driftMinutes: diffMin,
      serverTimeLabel: new Date(serverMs).toLocaleString(),
    };
  } catch {
    return { ok: true, driftMinutes: 0, serverTimeLabel: 'Offline' };
  }
}

export interface SalesTemplateFields {
  shopName: string;
  deviceId: string;
  planPrice: string;
  unlockCode: string;
  bookCode: string;
  upiId: string;
}

export interface SalesTemplateTab {
  id: 'demo_pitch' | 'delivery_notice' | 'code_instructions';
  label: string;
  labelHi: string;
  body: (lang: 'hinglish' | 'hindi') => string;
}

export const SALES_TEMPLATE_TABS: readonly SalesTemplateTab[] = [
  {
    id: 'demo_pitch',
    label: 'Sales Demo Pitch',
    labelHi: 'सेल्स डेमो पिच',
    body: (lang) =>
      lang === 'hindi'
        ? `नमस्ते {shopName} जी! 🙏
अपनी मोबाइल शॉप को 1-टैप में White-Label डिजिटल ऐप बनाएं — *SmartDukan Pro v2.0*।

✅ *1-Tap White-Label Branding*: अपना लोगो + 6 प्रीमियम थीम्स (Forest Gold, Titanium Pro, Sapphire Luxe, Copper Ember, Ruby Velvet, Amethyst Pro) — Splash, Login, Hindi Welcome Voice, QR Poster और Digital Card में तुरंत सिंक।
✅ *10-Day Free Demo Trial*: डिवाइस ID {deviceId} | समय पूरा होने पर केवल Soft-Lock लगता है — *आपका डेटा 100% सुरक्षित रहता है*।
✅ *सरल प्लान्स*:
• Monthly: ₹499 (30 दिन)
• 6-Monthly: ₹2,499 (180 दिन — ₹495 बचत)
• Free Complete App Guide PDF शामिल
• Paid Add-On Book: ₹299 ({bookCode})

Demo APK लिंक के लिए इस मैसेज का जवाब दें!`
        : `Namaste {shopName} Ji! 🙏
Apni mobile shop ko 1-tap mein White-Label digital app banayein — *SmartDukan Pro v2.0*.

✅ *1-Tap White-Label Branding*: Custom gallery logo + 6 premium themes (Forest Gold, Titanium Pro, Sapphire Luxe, Copper Ember, Ruby Velvet, Amethyst Pro) — Splash, Login, Hindi Welcome Voice, QR Poster aur Digital ID Card mein auto-sync.
✅ *10-Day Free Demo Trial*: Device ID {deviceId} | Trial khatam hone par sirf Soft-Lock hota hai — *aapka data 100% safe rehta hai*.
✅ *Verified Plans*:
• Monthly: ₹499 (30 days)
• 6-Monthly: ₹2,499 (180 days — ₹495 bachat)
• Free Complete App Guide PDF included
• Paid Add-On Book: ₹299 ({bookCode})

10-day free Demo APK link paane ke liye reply karein!`,
  },
  {
    id: 'delivery_notice',
    label: 'Official Delivery & Support Notice',
    labelHi: 'आधिकारिक डिलीवरी व सपोर्ट नोटिस',
    body: (lang) =>
      lang === 'hindi'
        ? `📋 *आधिकारिक डिलीवरी और सपोर्ट नोटिस — SmartDukan Pro v2.0*

दुकान: {shopName}
Device ID: {deviceId}
चयनित प्लान: {planPrice}

• यह *Demo APK* 10-दिन के इन-बिल्ट ट्रायल, HTTP Date Clock-Tamper सुरक्षा और Remote Google Sheet सिंक के साथ आता है।
• *सुरक्षा नियम*: ऐप में कोई भी hardcoded Gemini API key नहीं है (Demo APK सुरक्षित Server AI Proxy से चलता है)।
• *Google Play Store नोटिस*: कृपया Demo APK को सीधे Play Store पर अपलोड न करें। Play Store पब्लिशिंग के लिए हमारा **Clean AAB Build (Firebase AI सहित)** ही उपयोग करें।
• *UPI भुगतान*: {upiId} पर भुगतान के बाद UTR नंबर भेजें। एडमिन सत्यापन के बाद ही अनलॉक सक्रिय होगा।

धन्यवाद — Sarathi AI सपोर्ट डेस्क।`
        : `📋 *Official Delivery & Support Notice — SmartDukan Pro v2.0*

Shop: {shopName}
Device ID: {deviceId}
Selected Plan: {planPrice}

• Yeh *Demo APK* 10-day built-in trial, HTTP Date clock-tamper protection aur remote Google Sheet license sync ke saath aata hai.
• *Security Note*: APK mein koi hardcoded Gemini API key nahi hai (Demo APK Secure Server AI Proxy se chalta hai).
• *Google Play Store Notice*: Demo APK ko kabhi bhi directly Play Store par upload na karein. Play Store publishing ke liye hamara **Clean AAB Build (with Firebase AI)** hi use karein.
• *UPI Payment*: {upiId} par payment ke baad UTR share karein. Manual admin verification ke baad hi license activate hoga.

Dhanyavaad — Sarathi AI Support Desk.`,
  },
  {
    id: 'code_instructions',
    label: 'Unlock / Book Code Instructions',
    labelHi: 'अनलॉक / बुक कोड निर्देश',
    body: (lang) =>
      lang === 'hindi'
        ? `🔐 *अनलॉक / बुक कोड सक्रिय करने के निर्देश*

दुकान: {shopName}
Device ID: {deviceId}
प्लान / राशि: {planPrice}

1️⃣ *Offline 1-Time Unlock Code* (Plan Activation):
Code: *{unlockCode}*
→ App खोलें → Seller Admin (SHA-256 PIN) → License / Unlock → कोड डालें या *"Payment Status Check करें"* दबाएं।
(सॉफ्ट-लॉक हटने पर आपका पुराना सारा डेटा 100% सुरक्षित वापस मिल जाएगा।)

2️⃣ *Paid Add-On Book Code* (₹299 Device-Locked PDF):
Code: *{bookCode}*
→ App में Guide / Add-On Book खोलें → Device ID {deviceId} से लिंक्ड यह कोड डालकर किताब अनलॉक करें।

सहायता के लिए इसी WhatsApp चैट पर संपर्क करें।`
        : `🔐 *Unlock / Book Code Activation Instructions*

Shop: {shopName}
Device ID: {deviceId}
Plan / Price: {planPrice}

1️⃣ *Offline 1-Time Unlock Code* (30d / 180d / 1Yr):
Code: *{unlockCode}*
→ App kholein → Seller Admin (SHA-256 PIN) → License / Unlock → Code enter karein ya *"Payment Status Check करें"* dabayein.
(Soft-lock hatne par aapka saara purana data 100% safe rahega.)

2️⃣ *Paid Add-On Book Code* (₹299 Device-Locked PDF):
Code: *{bookCode}*
→ App mein Add-On Book section kholein → Device ID {deviceId} se linked yeh code daal kar PDF unlock karein.

Kisi bhi help ke liye isi WhatsApp chat par message karein.`,
  },
];

export function renderSalesTemplate(template: string, fields: SalesTemplateFields): string {
  return template
    .replace(/\{shopName\}/g, fields.shopName.trim() || 'Shop Owner')
    .replace(/\{deviceId\}/g, fields.deviceId.trim() || 'LMS-XXXX-XXXX')
    .replace(/\{planPrice\}/g, fields.planPrice.trim() || 'Monthly ₹499 / 6-Monthly ₹2,499')
    .replace(/\{unlockCode\}/g, fields.unlockCode.trim() || 'ULK-30D-XXXX-XXXX')
    .replace(/\{bookCode\}/g, fields.bookCode.trim() || 'BOOK-YYMMDD-XXXXXX')
    .replace(/\{upiId\}/g, fields.upiId.trim() || 'verified-upi@bank');
}

export function buildTrialReminderMessage(params: {
  lang: 'hinglish' | 'hindi';
  shopName: string;
  deviceId: string;
  daysLeft: number | null;
  lockStatus: LockStatus;
  upiId: string;
  planLabel?: string;
}): string {
  const { lang, shopName, deviceId, daysLeft, lockStatus, upiId, planLabel } = params;
  const chosenPlan = planLabel || 'Monthly ₹499 (30 days) / 6-Monthly ₹2,499 (180 days)';

  if (lang === 'hindi') {
    const statusLine =
      lockStatus === 'clock_tamper'
        ? '⚠️ सिस्टम में मोबाइल समय बदलाव (Clock-Tamper) अलर्ट मिला है। कृपया सही नेटवर्क तारीख सेट करके लाइसेंस सिंक करें।'
        : lockStatus === 'soft_locked' || (daysLeft !== null && daysLeft < 0)
          ? '🔒 आपका 10-दिन का ट्रायल पूरा हो चुका है (Soft-Lock चालू)। *आपका डेटा 100% सुरक्षित है*!'
          : `⏳ आपके 10-दिन के ट्रायल में केवल *${daysLeft ?? 0} दिन* बाकी हैं।`;
    return `नमस्ते ${shopName} जी! 🙏

${statusLine}
📱 Device ID: *${deviceId}*
💳 प्लान विकल्प: ${chosenPlan}
📲 UPI ID: *${upiId}*

भुगतान के बाद UTR नंबर भेजें — एडमिन सत्यापन होते ही आपको ऑफलाइन Unlock Code मिल जाएगा और ऐप में *"Payment Status Check करें"* दबाकर तुरंत चालू कर सकते हैं।

(नोट: ₹299 Paid Add-On Book भी उपलब्ध है — Free App Guide PDF बिल्कुल मुफ्त!)`;
  }

  const statusLine =
    lockStatus === 'clock_tamper'
      ? '⚠️ Device clock-tamper alert mila hai. Kripya auto-network date set karke license refresh karein.'
      : lockStatus === 'soft_locked' || (daysLeft !== null && daysLeft < 0)
        ? '🔒 Aapka 10-day demo trial complete ho chuka hai (Soft-Lock active). *Aapka data 100% safe hai*!'
        : `⏳ Aapke 10-day demo trial mein sirf *${daysLeft ?? 0} din* baaki hain.`;
  return `Namaste ${shopName} Ji! 🙏

${statusLine}
📱 Device ID: *${deviceId}*
💳 Plan Option: ${chosenPlan}
📲 UPI ID: *${upiId}*

Payment ke baad UTR reference bhejein — manual verification ke baad offline Unlock Code milega aur app mein *"Payment Status Check करें"* dabakar turant activate kar sakte hain.

(Note: ₹299 Paid Add-On Book bhi available hai — Free App Guide PDF bilkul free!)`;
}
