import type { ConversationRecord, LeadRecord, TrialRecord } from '../types';
import {
  VERIFIED_PRODUCT_KB,
  buildExactWhatsAppPitch,
  computeTrialCountdown,
  generateDeviceId,
  parseRecordMeta,
} from '../config/productFeatures';

export const DAILY_OUTBOUND_CAP = 25;

export interface IndiaTargetHub {
  id: string;
  city: string;
  state: string;
  tier: 'Tier-1' | 'Tier-2';
  hubType: 'Student / Coaching Hub' | 'Mobile Repair Market' | 'Student + Repair Hub';
  priorityTags: ReadonlyArray<'Repair + Sales' | 'Repair-only'>;
  aliases: string[];
}

export const INDIA_TARGET_HUBS: readonly IndiaTargetHub[] = [
  {
    id: 'prayagraj',
    city: 'Prayagraj',
    state: 'UP',
    tier: 'Tier-2',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['prayagraj', 'allahabad', 'civil lines', 'katra', 'teliyarganj'],
  },
  {
    id: 'lucknow',
    city: 'Lucknow',
    state: 'UP',
    tier: 'Tier-2',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['lucknow', 'hazratganj', 'naka hindola', 'aminabad', 'aliganj', 'gomti nagar'],
  },
  {
    id: 'kanpur',
    city: 'Kanpur',
    state: 'UP',
    tier: 'Tier-2',
    hubType: 'Mobile Repair Market',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['kanpur', 'kakadeo', 'gumti', 'naveen market', 'somdatt'],
  },
  {
    id: 'patna',
    city: 'Patna',
    state: 'Bihar',
    tier: 'Tier-2',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['patna', 'kankarbagh', 'boring road', 'dakbunglow', 'bakarganj', 'ashok rajpath'],
  },
  {
    id: 'indore',
    city: 'Indore',
    state: 'MP',
    tier: 'Tier-2',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['indore', 'bhawarkua', 'jail road', 'novelty', 'rajwada', 'vijay nagar'],
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    state: 'Rajasthan',
    tier: 'Tier-2',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['jaipur', 'raisar plaza', 'gopalpura', 'tonk road', 'mi road', 'malviya nagar'],
  },
  {
    id: 'kota',
    city: 'Kota',
    state: 'Rajasthan',
    tier: 'Tier-2',
    hubType: 'Student / Coaching Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['kota', 'talwandi', 'vigyan nagar', 'kunhari', 'gumanpura', 'landmark'],
  },
  {
    id: 'delhi_ncr',
    city: 'Delhi NCR',
    state: 'Delhi',
    tier: 'Tier-1',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['delhi', 'ncr', 'gaffar', 'karol bagh', 'nehru place', 'mukherjee nagar', 'laxmi nagar', 'noida', 'gurgaon', 'gurugram', 'ghaziabad', 'faridabad'],
  },
  {
    id: 'pune',
    city: 'Pune',
    state: 'Maharashtra',
    tier: 'Tier-1',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['pune', 'fc road', 'shivajinagar', 'wakad', 'pimpri', 'chinchwad', 'kothrud', 'sadashiv peth'],
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    tier: 'Tier-1',
    hubType: 'Student + Repair Hub',
    priorityTags: ['Repair + Sales', 'Repair-only'],
    aliases: ['bengaluru', 'bangalore', 'sp road', 'koramangala', 'jayanagar', 'indiranagar', 'btm', 'majestic'],
  },
];

export type ShopCategoryTag = 'Repair + Sales' | 'Repair-only' | 'Sales-only' | 'Other';
export type ScoreBand = 'High' | 'Medium' | 'Low';
export type TrialReminderStage = 'Day 1' | 'Day 5' | 'Day 8' | 'Day 10';

/**
 * Normalizes any Indian phone string into digits-only `91XXXXXXXXXX` (matches Firestore rule `^[0-9]+$`)
 * plus a readable `+91 XXXXX XXXXX` display string.
 */
export function normalizeIndianPhone(raw: string): {
  digits: string;
  display: string;
  isValid10Digit: boolean;
} {
  const onlyDigits = (raw ?? '').replace(/\D/g, '');
  let last10 = onlyDigits;
  if (onlyDigits.length === 12 && onlyDigits.startsWith('91')) {
    last10 = onlyDigits.slice(2);
  } else if (onlyDigits.length === 11 && onlyDigits.startsWith('0')) {
    last10 = onlyDigits.slice(1);
  } else if (onlyDigits.length > 10) {
    last10 = onlyDigits.slice(-10);
  }

  const isValid10Digit = last10.length === 10 && /^[6-9]/.test(last10);
  if (last10.length === 10) {
    return {
      digits: `91${last10}`,
      display: `+91 ${last10.slice(0, 5)} ${last10.slice(5)}`,
      isValid10Digit,
    };
  }
  return {
    digits: onlyDigits || raw.replace(/[^0-9]/g, ''),
    display: raw.trim(),
    isValid10Digit: false,
  };
}

export interface CategorizedLead {
  lead: LeadRecord;
  normalizedDigits: string;
  normalizedDisplay: string;
  needsPhoneNormalization: boolean;
  state: string;
  city: string;
  matchedHub: IndiaTargetHub | null;
  hubType: string;
  categoryTag: ShopCategoryTag;
  isPriorityCategory: boolean;
}

export function extractLeadState(lead: LeadRecord): string {
  const noteMatch = lead.notes.match(/\[State:\s*([^\]]+)\]/i);
  if (noteMatch?.[1]) return noteMatch[1].trim();
  const cityParts = lead.city.split(',').map((s) => s.trim()).filter(Boolean);
  if (cityParts.length >= 2) return cityParts[cityParts.length - 1];
  const matched = matchTargetHub(lead);
  return matched ? matched.state : '';
}

export function matchTargetHub(lead: LeadRecord): IndiaTargetHub | null {
  const hay = `${lead.city} ${lead.area} ${lead.notes}`.toLowerCase();
  for (const hub of INDIA_TARGET_HUBS) {
    if (hub.aliases.some((alias) => hay.includes(alias))) {
      return hub;
    }
  }
  return null;
}

export function detectCategoryTag(lead: LeadRecord): ShopCategoryTag {
  if (lead.repairingAvailable && lead.mobileSellingAvailable) return 'Repair + Sales';
  if (lead.repairingAvailable && !lead.mobileSellingAvailable) return 'Repair-only';
  if (!lead.repairingAvailable && lead.mobileSellingAvailable) return 'Sales-only';
  const hay = `${lead.shopCategory} ${lead.notes}`.toLowerCase();
  const hasRepair = /(repair|service|display|combo|chip|ic|folder|motherboard)/.test(hay);
  const hasSales = /(sale|selling|retail|5g|emi|accessories|store|showroom)/.test(hay);
  if (hasRepair && hasSales) return 'Repair + Sales';
  if (hasRepair) return 'Repair-only';
  if (hasSales) return 'Sales-only';
  return 'Other';
}

export function categorizeLeadForHub(lead: LeadRecord): CategorizedLead {
  const phone = normalizeIndianPhone(lead.contactNumber || lead.normalizedContact);
  const matchedHub = matchTargetHub(lead);
  const categoryTag = detectCategoryTag(lead);
  const city = lead.city.split(',')[0]?.trim() || matchedHub?.city || 'Unspecified';
  const state = extractLeadState(lead) || matchedHub?.state || 'India';
  const hay = `${lead.shopCategory} ${lead.area} ${lead.notes}`.toLowerCase();

  let hubType = matchedHub?.hubType ?? 'General Retail Market';
  if (!matchedHub) {
    if (/(student|college|university|campus|coaching|hostel)/.test(hay)) {
      hubType = 'Student / Coaching Hub';
    } else if (/(repair|service|plaza|market)/.test(hay)) {
      hubType = 'Mobile Repair Market';
    }
  }

  return {
    lead,
    normalizedDigits: phone.digits,
    normalizedDisplay: phone.display,
    needsPhoneNormalization:
      Boolean(phone.digits) &&
      (lead.normalizedContact !== phone.digits ||
        (phone.isValid10Digit && lead.contactNumber !== phone.display)),
    state,
    city,
    matchedHub,
    hubType,
    categoryTag,
    isPriorityCategory: categoryTag === 'Repair + Sales' || categoryTag === 'Repair-only',
  };
}

export interface DedupReport {
  unique: CategorizedLead[];
  duplicates: Array<{
    normalizedDigits: string;
    kept: CategorizedLead;
    dropped: CategorizedLead[];
  }>;
  needsNormalization: CategorizedLead[];
}

export function deduplicateLeadsByPhone(leads: LeadRecord[]): DedupReport {
  const byPhone = new Map<string, CategorizedLead[]>();
  const needsNormalization: CategorizedLead[] = [];

  for (const lead of leads) {
    const cat = categorizeLeadForHub(lead);
    if (cat.needsPhoneNormalization) needsNormalization.push(cat);
    const key = cat.normalizedDigits || lead.id;
    const list = byPhone.get(key) ?? [];
    list.push(cat);
    byPhone.set(key, list);
  }

  const unique: CategorizedLead[] = [];
  const duplicates: DedupReport['duplicates'] = [];

  for (const [normalizedDigits, group] of byPhone.entries()) {
    // Keep the record with highest completeness (existing score + notes + consent)
    const sorted = [...group].sort((a, b) => {
      const rank = (x: CategorizedLead) =>
        (x.lead.leadScore > 0 ? 10 : 0) +
        (x.lead.consentStatus === 'granted' ? 5 : 0) +
        (x.isPriorityCategory ? 4 : 0) +
        (x.lead.ownerName ? 2 : 0) +
        (x.lead.notes ? 1 : 0);
      return rank(b) - rank(a);
    });
    const [kept, ...dropped] = sorted;
    unique.push(kept);
    if (dropped.length > 0) {
      duplicates.push({ normalizedDigits, kept, dropped });
    }
  }

  return { unique, duplicates, needsNormalization };
}

export interface ScoredLeadResult {
  cat: CategorizedLead;
  score: number;
  band: ScoreBand;
  reasons: string[];
  blocked: boolean;
}

export function scoreShopLead(cat: CategorizedLead): ScoredLeadResult {
  const l = cat.lead;
  if (l.followUpStatus === 'do_not_contact' || l.consentStatus === 'opted_out') {
    return {
      cat,
      score: 0,
      band: 'Low',
      reasons: ['Opted out / Do-Not-Contact'],
      blocked: true,
    };
  }

  let score = 15;
  const reasons: string[] = [];
  const hay = `${l.shopCategory} ${l.area} ${l.city} ${l.notes}`.toLowerCase();

  // 1. Repair volume / priority category (max +35)
  if (cat.categoryTag === 'Repair + Sales') {
    score += 35;
    reasons.push('Repair + Sales (Top Priority)');
  } else if (cat.categoryTag === 'Repair-only') {
    score += 30;
    reasons.push('Repair-only specialist');
  } else if (cat.categoryTag === 'Sales-only') {
    score += 14;
    reasons.push('Sales-only shop');
  }

  if (/(high volume|busy|fast|combo|motherboard|chip|ic|express|counter|multi)/.test(hay)) {
    score += 8;
    reasons.push('High repair volume signal');
  }

  // 2. Student / coaching footfall & target hub city (max +22)
  if (cat.matchedHub) {
    score += 14;
    reasons.push(`Target Hub: ${cat.matchedHub.city} (${cat.matchedHub.tier})`);
  }
  if (/(student|college|university|campus|coaching|hostel|youth)/.test(hay)) {
    score += 8;
    reasons.push('High student / coaching footfall');
  }

  // 3. Missing digital / white-label app presence (max +18)
  const hasNoAppSignal = /(no app|no website|manual|register|copy|diary|offline|no digital|no qr)/.test(hay);
  const alreadyHasApp = /(has own app|already digital|using custom app|play store live)/.test(hay);
  if (hasNoAppSignal) {
    score += 18;
    reasons.push('Missing digital / white-label app');
  } else if (!alreadyHasApp) {
    score += 10;
    reasons.push('White-label app opportunity');
  }

  // 4. Consent & reachable +91 phone (+7 max)
  if (l.consentStatus === 'granted') {
    score += 5;
    reasons.push('Consent granted');
  }
  if (cat.normalizedDigits.length === 12) {
    score += 2;
    reasons.push('Valid +91 number');
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const band: ScoreBand = finalScore >= 70 ? 'High' : finalScore >= 45 ? 'Medium' : 'Low';
  return { cat, score: finalScore, band, reasons, blocked: false };
}

export interface DailyReelStoryboard {
  id: string;
  title: string;
  pillar: string;
  hook: string;
  steps: string[];
  cta: string;
  bodyFormatted: string;
}

export function buildDailyReelStoryboards(hubFocusLabel = 'All-India Mobile Markets'): DailyReelStoryboard[] {
  const m = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.monthlyPriceInr;
  const s = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.sixMonthlyPriceInr;
  const b = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.addonBookPriceInr;

  const reels: Omit<DailyReelStoryboard, 'bodyFormatted'>[] = [
    {
      id: 'reel_branding',
      title: `Reel #1: 1-Tap White-Label Branding (${hubFocusLabel})`,
      pillar: '6 Themes + Custom Logo',
      hook: '0–4s: "Dusron ka app kyu chalayein? Apni dukaan ka khud ka Branded App sirf 1-tap mein!"',
      steps: [
        '4–10s [Visual]: Gallery se apna shop logo pick karte hue (no storage permission required).',
        '10–18s [Theme Switch]: 6 premium themes demo — Forest Gold, Titanium Pro, Sapphire Luxe, Copper Ember, Ruby Velvet, Amethyst Pro.',
        '18–26s [Auto-Sync]: Splash screen, OTP Login, Hindi Welcome Voice, QR Poster aur Golden Digital ID Card par naam/logo turant sync.',
        '26–32s [Security]: SHA-256 salted Seller PIN + Secure Server AI Proxy (APK mein koi hardcoded Gemini key nahi).',
      ],
      cta: `32–38s: "10-Day Free Demo APK lene ke liye comment/DM karein 'DEMO' (${hubFocusLabel})."`,
    },
    {
      id: 'reel_trial_lock',
      title: `Reel #2: 10-Day Free Trial & Data-Safe Soft-Lock (${hubFocusLabel})`,
      pillar: 'Zero Risk Demo + LMS Device ID',
      hook: '0–4s: "Pehle 10 din bilkul FREE chalao — pasand aaye tabhi upgrade karo, data 100% safe!"',
      steps: [
        '4–11s [Device ID]: Har shop ko milta hai unique LMS-XXXX-XXXX Device ID aur live countdown pill (<=3 din par red alert).',
        '11–19s [Protection]: HTTP Date clock-tamper protection + Google Sheet remote license sync — zero fake trial abuse.',
        '19–27s [Soft-Lock]: Trial khatam hone par sirf soft-lock lagta hai — aapke customer, repair aur bill records 100% safe rehte hain.',
        '27–33s [Instant Refresh]: Payment ke baad sirf "Payment Status Check करें" dabayein ya 1-time offline unlock code lagayein.',
      ],
      cta: '33–38s: "Apna 10-Day Free Trial start karne ke liye WhatsApp par \'TRIAL\' likhein."',
    },
    {
      id: 'reel_plans_book',
      title: `Reel #3: ₹${m}/₹${s} Plans + ₹${b} Add-On Book (${hubFocusLabel})`,
      pillar: 'Affordable Pricing + Dual PDF',
      hook: `0–4s: "Apni poori mobile shop + repair business digital sirf ₹${m}/month mein!"`,
      steps: [
        `4–11s [Plans]: Monthly ₹${m} (30 days) aur 6-Monthly ₹${s} (180 days — ₹495 bachat).`,
        '11–19s [Free PDF]: Har demo user ko Free Complete App Guide & Business Report PDF bilkul muft.',
        `19–27s [Paid Add-On Book]: ₹${b} device-locked PDF business book (BOOK-YYMMDD-XXXXXX) extra growth tips ke liye.`,
        '27–33s [Play Store Notice]: Demo APK seedha Play Store par nahi — Play Store ke liye Clean AAB build (Firebase AI) uplabdh hai.',
      ],
      cta: `33–38s: "₹${m} Plan ya 10-Day Free Demo ke liye aaj hi DM karein 'PLAN'."`,
    },
  ];

  return reels.map((r) => ({
    ...r,
    bodyFormatted: [
      `[${r.pillar}]`,
      `Hook:\n${r.hook}`,
      `Step-by-Step Storyboard:\n${r.steps.map((st, idx) => `${idx + 1}. ${st}`).join('\n')}`,
      `Call To Action:\n${r.cta}`,
      'Safety Gate: Pending Admin Approval before posting/sharing.',
    ].join('\n\n'),
  }));
}

export function buildVerifiedDemoPitch(
  scored: ScoredLeadResult,
  _upiId?: string,
  demoApkUrl?: string
): string {
  return buildExactWhatsAppPitch({
    ownerName: scored.cat.lead.ownerName,
    shopName: scored.cat.lead.shopName,
    area: scored.cat.lead.area,
    city: scored.cat.city,
    demoApkUrl,
  });
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isTimestampToday(ts: { toDate?: () => Date } | null | undefined): boolean {
  if (!ts || typeof ts.toDate !== 'function') return false;
  const d = ts.toDate();
  if (Number.isNaN(d.getTime())) return false;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}` === getTodayKey();
}

export function countOutboundDraftsToday(conversations: ConversationRecord[]): number {
  return conversations.filter(
    (c) =>
      (c.direction === 'outbound_draft' || c.direction === 'outbound_manual_sent') &&
      isTimestampToday(c.createdAt)
  ).length;
}

export function hasOutboundDraftTodayForLead(
  conversations: ConversationRecord[],
  leadId: string,
  shopName: string
): boolean {
  return conversations.some(
    (c) =>
      c.direction === 'outbound_draft' &&
      isTimestampToday(c.createdAt) &&
      ((leadId && c.leadId === leadId) || c.shopName.toLowerCase() === shopName.toLowerCase())
  );
}

export interface AuditedTrialItem {
  trial: TrialRecord;
  deviceId: string;
  dayElapsed: number;
  daysLeft: number | null;
  stage: TrialReminderStage;
  isRedAlert: boolean;
  reminderDraft: string;
}

function computeElapsedDay(startDate: string): number {
  if (!startDate) return 1;
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1;
  return Math.max(1, diff);
}

export function auditActiveTrials(trials: TrialRecord[], upiId?: string): AuditedTrialItem[] {
  const m = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.monthlyPriceInr;
  const s = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.sixMonthlyPriceInr;
  const b = VERIFIED_PRODUCT_KB.sellerAdminAndPlans.addonBookPriceInr;

  return trials
    .filter((tr) => tr.trialStatus !== 'converted')
    .map((tr) => {
      const { meta } = parseRecordMeta(tr.trialActivity);
      const deviceId = meta.deviceId || generateDeviceId();
      const countdown = computeTrialCountdown(tr.endDate, meta.lockStatus);
      const dayElapsed = computeElapsedDay(tr.startDate);

      let stage: TrialReminderStage = 'Day 1';
      if (countdown.daysLeft !== null && countdown.daysLeft <= 0) stage = 'Day 10';
      else if (countdown.daysLeft !== null && countdown.daysLeft <= 3) stage = 'Day 8';
      else if (dayElapsed >= 8) stage = 'Day 8';
      else if (dayElapsed >= 5) stage = 'Day 5';
      else stage = 'Day 1';

      const isRedAlert =
        countdown.isUrgent ||
        tr.trialStatus === 'expiring_soon' ||
        (countdown.daysLeft !== null && countdown.daysLeft <= 3);

      const headerLine =
        stage === 'Day 1'
          ? `Day 1 Welcome — Aapka 10-Day Free Demo chalu hai!`
          : stage === 'Day 5'
            ? `Day 5 Check-In — Apni shop ki 6 themes & QR Poster try kiye?`
            : stage === 'Day 8'
              ? `🔴 Day 8 Alert — Sirf ${Math.max(0, countdown.daysLeft ?? 2)} din baaki hain!`
              : `🔴 Day 10 Expiry Notice — Trial complete / Soft-Lock active (Data 100% safe!)`;

      const reminderDraft = `Namaste ${tr.shopName} Ji! 🙏
${headerLine}

📱 Device ID: *${deviceId}*
🛡️ Security: HTTP Date Clock-Tamper protection + Google Sheet license sync active.
💾 *Data Guarantee*: Soft-lock lagne par bhi aapka poora data 100% safe rehta hai.

💳 Upgrade Plans: Monthly ₹${m} (30d) | 6-Monthly ₹${s} (180d) | Paid Add-On Book ₹${b}
📲 UPI: *${upiId || 'admin-verified-upi'}* — payment ke baad UTR bhejein. Manual admin verification ke baad hi Unlock Code (30d/180d/1Yr) release hoga.
App mein *"Payment Status Check करें"* dabakar refresh kar sakte hain.`;

      return {
        trial: tr,
        deviceId,
        dayElapsed,
        daysLeft: countdown.daysLeft,
        stage,
        isRedAlert,
        reminderDraft,
      };
    });
}
