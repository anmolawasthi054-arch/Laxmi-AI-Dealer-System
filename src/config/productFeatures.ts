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
  productName: 'Laxmi Mobile Shop APK',
  shortProductName: 'Laxmi Mobile Shop APK',
  platform: 'Android APK (Demo) + Google Play Store Clean AAB + Web Link',
  supportDeskLabel: 'Laxmi AI Dealer Official Support Desk',
  supportDeskLabelHi: 'लक्ष्मी AI डीलर आधिकारिक सपोर्ट डेस्क',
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

export const DEFAULT_DIRECT_APK_URL =
  'https://github.com/anmolawasthi054-arch/Anmol-Awasthi/releases/download/latest/Laxmi-Mobile-Shop.apk';
export const DEFAULT_LIVE_DEMO_URL =
  'https://anmolawasthi054-arch.github.io/Anmol-Awasthi/';
export const OFFICIAL_UPI_ID = '7310208896@nyes';
export const OFFICIAL_DEV_CONTACT = 'Anmol Awasthi (+917310208896)';
export const FORBIDDEN_DEV_DEVICE_ID = 'LMS-3787-B8E3';

export function containsForbiddenDeviceId(text?: string | null): boolean {
  if (!text) return false;
  return text.toUpperCase().includes(FORBIDDEN_DEV_DEVICE_ID);
}

export function assertNoForbiddenDeviceId(text: string): void {
  if (containsForbiddenDeviceId(text)) {
    throw new Error(
      `Security Block: Developer demo Device ID (${FORBIDDEN_DEV_DEVICE_ID}) client ko bhejna mana hai.`
    );
  }
}

export function sanitizeClientDeviceId(raw?: string | null): string {
  const trimmed = (raw ?? '').trim().toUpperCase();
  if (!trimmed || trimmed === FORBIDDEN_DEV_DEVICE_ID || containsForbiddenDeviceId(trimmed)) {
    return '';
  }
  return trimmed;
}

export const EXACT_WHATSAPP_PITCH = `Namaste Sir! 🙏
Apni Mobile / Electronics Shop ({shop_name}, {area}) ke liye apna khud ka Branded App + Website banwayein (*10 Din Bilkul FREE Trial* ke saath!).

✅ *Live Demo Link:*
https://anmolawasthi054-arch.github.io/Anmol-Awasthi/

📥 *Direct Android APK Download:*
https://github.com/anmolawasthi054-arch/Anmol-Awasthi/releases/download/latest/Laxmi-Mobile-Shop.apk

📍 *Live Proof / Reference Shop (Google Maps):*
Laxmi Mobile Shop — Lodheshwar Dham Mahadeva, Barabanki
(Search: "Laxmi Mobile Shop Mahadeva Barabanki" on Google Maps)

🚀 *App ke Main Features:*
• 18 Mobile Brands + 15 Spare Parts saaf rates & labor ke saath Repair Booking
• Branded Electronics Store + 0% Interest Finance & Fast Pickup Alerts
• Old Phone Exchange AI Estimator + Student Club (20% Off) + QR Scratch Digital Card
• Live Voice/Photo AI Assistant (Hindi + English)
• Owner Control Panel (Bookings, Stock, Ledger, PDF Locker, Google Sheet Backup)
• Scannable Shop App QR Poster (print karke dukan par lagayein)

🔒 *100% Private Zero-Access Owner Security (Koi Shak Nahi!):*
• App install karne ke baad apna *Device ID* WhatsApp par bhejein — hum aapko *1-Time Owner Setup Code* denge.
• Us code se aap *apna gupt Owner PIN khud banayenge* — wo code turant expire ho jayega.
• Aapke grahak ya *hum (Seller/Developer) bhi aapka Owner Panel aur hisaab-kitaab nahi khol sakte!*
• PIN bhoolne par naya 1-Time Reset Code mangwa kar PIN badal sakte hain.

🎁 *10 Din FREE Trial & Plans:*
• Monthly Plan: *₹499 / mahina* (30 din)
• 6-Monthly Plan: *₹2499 / 6 mahine* (180 din — Best Saving!)

Pasand aaye to confirmation ke liye bas reply mein bhejein:
1) Shop Name  2) Owner Name  3) WhatsApp Number
4) City / Google Maps Link  5) Plan (Monthly ya 6-Monthly)
6) Owner Panel chalu karne ke liye apna Device ID

*Developer Contact:* Anmol Awasthi (+917310208896)`;

export type SalesTemplateId = 'demo_pitch' | 'delivery_notice' | 'code_instructions';

const CUSTOM_SALES_TEMPLATES_KEY = 'laxmi_custom_whatsapp_templates_v1';

function readCustomTemplateMap(): Partial<Record<SalesTemplateId, string>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_SALES_TEMPLATES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Partial<Record<SalesTemplateId, string>>;
  } catch {
    return {};
  }
}

export function getCustomSalesTemplate(id: SalesTemplateId): string | null {
  const val = readCustomTemplateMap()[id];
  return typeof val === 'string' && val.trim().length > 0 ? val : null;
}

export function saveCustomSalesTemplate(id: SalesTemplateId, text: string): void {
  const trimmed = text.trim();
  if (!trimmed) {
    resetCustomSalesTemplate(id);
    return;
  }
  assertNoForbiddenDeviceId(trimmed);
  if (typeof window === 'undefined') return;
  const map = readCustomTemplateMap();
  map[id] = trimmed.slice(0, 4000);
  window.localStorage.setItem(CUSTOM_SALES_TEMPLATES_KEY, JSON.stringify(map));
}

export function resetCustomSalesTemplate(id: SalesTemplateId): void {
  if (typeof window === 'undefined') return;
  const map = readCustomTemplateMap();
  delete map[id];
  window.localStorage.setItem(CUSTOM_SALES_TEMPLATES_KEY, JSON.stringify(map));
}

export function buildExactWhatsAppPitch(opts?: {
  ownerName?: string;
  shopName?: string;
  area?: string;
  city?: string;
  demoApkUrl?: string;
  templateOverride?: string;
}): string {
  const cleanOwner = opts?.ownerName?.trim() || '';
  const isGenericOwner =
    !cleanOwner || /^(sir|sir\/ji|ji|owner|sir ji)$/i.test(cleanOwner);
  const cleanShop = opts?.shopName?.trim() || 'Aapki Dukan';
  const cleanCity = opts?.city?.trim() || 'Lucknow';
  const cleanArea = opts?.area?.trim() || cleanCity;
  const cleanApk =
    opts?.demoApkUrl && /^https:\/\//i.test(opts.demoApkUrl.trim())
      ? opts.demoApkUrl.trim()
      : DEFAULT_DIRECT_APK_URL;

  const baseTemplate =
    opts?.templateOverride?.trim() ||
    getCustomSalesTemplate('demo_pitch') ||
    EXACT_WHATSAPP_PITCH;

  let text = baseTemplate
    .replace(/\{shop_name\}/g, cleanShop)
    .replace(/\{shopName\}/g, cleanShop)
    .replace(/\{area\}/g, cleanArea)
    .replace(/\{city\}/g, cleanCity)
    .replace(/\{owner_name\}/g, isGenericOwner ? 'Sir' : cleanOwner)
    .replace(/\{demo_apk\}/g, cleanApk);

  if (!isGenericOwner) {
    text = text.replace('Namaste Sir! 🙏', `Namaste ${cleanOwner} Ji! 🙏`);
  }
  if (cleanApk !== DEFAULT_DIRECT_APK_URL) {
    text = text.replace(DEFAULT_DIRECT_APK_URL, cleanApk);
  }
  assertNoForbiddenDeviceId(text);
  return text;
}

export function buildOfficialDeliveryNotice(opts?: {
  shopName?: string;
  clientDeviceId?: string;
  planLabel?: string;
  upiId?: string;
}): string {
  const shop = opts?.shopName?.trim() || 'Your Shop';
  const safeDevice = sanitizeClientDeviceId(opts?.clientDeviceId);
  const deviceDisplay = safeDevice || '[CLIENT_DEVICE_ID]';
  const plan = opts?.planLabel?.trim() || 'Monthly ₹499 (30d) / 6-Monthly ₹2,499 (180d)';
  const upi = opts?.upiId?.trim() || OFFICIAL_UPI_ID;

  const customOverride = getCustomSalesTemplate('delivery_notice');
  if (customOverride) {
    const customText = customOverride
      .replace(/\{shopName\}/g, shop)
      .replace(/\{shop_name\}/g, shop)
      .replace(/\{deviceId\}/g, deviceDisplay)
      .replace(/\{planPrice\}/g, plan)
      .replace(/\{upiId\}/g, upi);
    assertNoForbiddenDeviceId(customText);
    return customText;
  }

  const text = `📋 *Official Delivery & Support Notice — Laxmi Mobile Shop APK*
(Sirf client confirmation ke baad bhejein)

Shop: *${shop}*
Client Device ID: *${deviceDisplay}*
Selected Plan: *${plan}*

🔒 *100% Private Zero-Access Owner Panel Rules:*
• Aapka Owner Panel *1-Time Owner Setup Code* se sirf aapke banaye gupt Owner PIN se khulega.
• Setup code istemal hote hi expire ho jata hai — grahak ya developer bhi aapka hisaab-kitaab nahi khol sakte.
• PIN bhoolne par hi naya 1-Time Reset Code WhatsApp par mangwayein.

🛡️ *Play Store & AI Assistant Notice:*
• Demo APK ko kabhi bhi directly Google Play Store par upload na karein.
• Play Store publishing ke liye hamesha *Clean AAB Build (Firebase AI Logic + App Check)* hi use karein.
• APK mein koi hardcoded API key nahi hai — Demo APK Secure AI Proxy se chalta hai.

⏳ *10-Day Free Trial Soft-Lock Rule (No Data Loss):*
• 10 din ka trial poora hone par sirf access soft-lock hota hai.
• *Aapka koi bhi data delete nahi hota* — renewal hote hi saara data 100% surakshit wapas mil jata hai.

💳 *Payment & Support Details:*
• Official UPI ID: *${upi}*
• Payment ke baad UTR number share karein (manual admin verification ke baad hi license unlock hoga).
• Developer Contact: *${OFFICIAL_DEV_CONTACT}*

Dhanyavaad — Laxmi AI Dealer Official Support Desk`;

  assertNoForbiddenDeviceId(text);
  return text;
}

export interface LucknowLeadMeta {
  leadId?: string;
  batch?: 'Batch_1' | 'Batch_2' | 'Batch_3' | '';
  deviceIdLms?: string;
  demoSentDate?: string;
  utrNumber?: string;
  licensePlan?: '' | '30d' | '180d' | '1Yr';
  unlockStatus?: 'locked' | 'unlocked';
  photosOrder?: string;
}

const LKO_TAG_RE = /\[(LeadID|Batch|DeviceID|DemoSent|UTR|Plan|Unlock|Media):\s*([^\]]*)\]/gi;

export function parseLucknowMeta(rawNotes?: string | null): {
  cleanNotes: string;
  meta: LucknowLeadMeta;
} {
  const input = rawNotes ?? '';
  const meta: LucknowLeadMeta = {};
  let match: RegExpExecArray | null;
  LKO_TAG_RE.lastIndex = 0;
  while ((match = LKO_TAG_RE.exec(input)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2].trim();
    if (key === 'leadid' && val) meta.leadId = val;
    else if (key === 'batch' && (val === 'Batch_1' || val === 'Batch_2' || val === 'Batch_3')) {
      meta.batch = val;
    } else if (key === 'deviceid') meta.deviceIdLms = sanitizeClientDeviceId(val);
    else if (key === 'demosent') meta.demoSentDate = val;
    else if (key === 'utr') meta.utrNumber = val;
    else if (key === 'plan' && (val === '30d' || val === '180d' || val === '1Yr')) {
      meta.licensePlan = val;
    } else if (key === 'unlock' && (val === 'locked' || val === 'unlocked')) {
      meta.unlockStatus = val;
    } else if (key === 'media' && val) meta.photosOrder = val;
  }
  const cleanNotes = input.replace(LKO_TAG_RE, '').replace(/\s{2,}/g, ' ').trim();
  return { cleanNotes, meta };
}

export function upsertLucknowMeta(
  rawNotes: string | null | undefined,
  patch: Partial<LucknowLeadMeta>,
  maxLen = 1950
): string {
  const { cleanNotes, meta } = parseLucknowMeta(rawNotes);
  const next: LucknowLeadMeta = {
    ...meta,
    ...patch,
  };
  if (next.deviceIdLms !== undefined) {
    next.deviceIdLms = sanitizeClientDeviceId(next.deviceIdLms);
  }
  const tags: string[] = [];
  if (next.leadId) tags.push(`[LeadID: ${next.leadId}]`);
  if (next.batch) tags.push(`[Batch: ${next.batch}]`);
  if (next.deviceIdLms !== undefined) tags.push(`[DeviceID: ${next.deviceIdLms}]`);
  if (next.demoSentDate !== undefined) tags.push(`[DemoSent: ${next.demoSentDate}]`);
  if (next.utrNumber !== undefined) tags.push(`[UTR: ${next.utrNumber}]`);
  if (next.licensePlan !== undefined) tags.push(`[Plan: ${next.licensePlan}]`);
  if (next.unlockStatus) tags.push(`[Unlock: ${next.unlockStatus}]`);
  if (next.photosOrder) tags.push(`[Media: ${next.photosOrder}]`);

  const tagBlock = tags.join(' ');
  const body = cleanNotes.trim();
  if (!tagBlock) return body.slice(0, maxLen);
  const avail = Math.max(0, maxLen - tagBlock.length - 1);
  return body ? `${tagBlock}\n${body.slice(0, avail)}` : tagBlock.slice(0, maxLen);
}

export const SALES_TEMPLATE_TABS: readonly SalesTemplateTab[] = [
  {
    id: 'demo_pitch',
    label: 'Message 1 — Initial WhatsApp Pitch',
    labelHi: 'मैसेज 1 — शुरुआती व्हाट्सएप पिच',
    body: () => EXACT_WHATSAPP_PITCH,
  },
  {
    id: 'delivery_notice',
    label: 'Message 2 — Official Delivery & Support Notice',
    labelHi: 'मैसेज 2 — आधिकारिक डिलीवरी व सपोर्ट नोटिस',
    body: (lang) =>
      lang === 'hindi'
        ? `📋 *आधिकारिक डिलीवरी और सपोर्ट नोटिस — Laxmi Mobile Shop APK*
(केवल क्लाइंट कन्फर्मेशन के बाद भेजें)

दुकान: {shopName}
Client Device ID: {deviceId}
चयनित प्लान: {planPrice}

🔒 *100% प्राइवेट Zero-Access ओनर पैनल नियम:*
• आपका ओनर पैनल 1-Time Setup Code से बने आपके गुप्त PIN से ही खुलेगा।
• कोड उपयोग होते ही एक्सपायर हो जाता है — ग्राहक या डेवलपर भी आपका हिसाब नहीं खोल सकते।

🛡️ *Play Store व AI Assistant नोटिस:*
• Demo APK को कभी भी सीधे Play Store पर अपलोड न करें।
• Play Store के लिए हमेशा Clean AAB Build (Firebase AI + App Check) ही उपयोग करें।

⏳ *10-दिन फ्री ट्रायल सॉफ्ट-लॉक नियम (कोई डेटा लॉस नहीं):*
• ट्रायल पूरा होने पर केवल एक्सेस सॉफ्ट-लॉक होता है। *आपका डेटा 100% सुरक्षित रहता है*।

💳 *भुगतान और सपोर्ट:*
• आधिकारिक UPI ID: *${OFFICIAL_UPI_ID}*
• भुगतान के बाद UTR नंबर भेजें (मैनुअल एडमिन सत्यापन के बाद ही अनलॉक सक्रिय होगा)।
• डेवलपर संपर्क: *${OFFICIAL_DEV_CONTACT}*

धन्यवाद — लक्ष्मी AI डीलर सपोर्ट डेस्क।`
        : buildOfficialDeliveryNotice({
            shopName: '{shopName}',
            clientDeviceId: '{deviceId}',
            planLabel: '{planPrice}',
            upiId: '{upiId}',
          }),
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
  const shop = fields.shopName.trim() || 'Shop Owner';
  return template
    .replace(/\{shopName\}/g, shop)
    .replace(/\{shop_name\}/g, shop)
    .replace(/\{area\}/g, 'Lucknow')
    .replace(/\{city\}/g, 'Lucknow')
    .replace(/\{owner_name\}/g, 'Sir')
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
