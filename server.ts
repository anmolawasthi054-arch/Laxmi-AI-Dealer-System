import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

// Load Firebase projectId from public config for ID token verification
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf-8');
  const parsed = JSON.parse(raw) as { projectId?: string };
  firebaseProjectId = parsed.projectId ?? '';
} catch {
  firebaseProjectId = '';
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'anmolawasthi054@gmail.com';
const ALLOWED_ADMIN_EMAILS = new Set(
  [
    BOOTSTRAPPED_ADMIN_EMAIL,
    ...(process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ]
);

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
}

async function requireVerifiedAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || !firebaseProjectId) {
      res.status(401).json({ error: 'Invalid authentication configuration.' });
      return;
    }
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    if (!uid || !email || !emailVerified) {
      res.status(403).json({ error: 'Verified Google email is required to access AI Dealer tools.' });
      return;
    }
    if (!ALLOWED_ADMIN_EMAILS.has(email)) {
      res.status(403).json({ error: 'Access denied. Only authorized dealer admins can invoke AI agents.' });
      return;
    }
    req.authUser = { uid, email, emailVerified };
    next();
  } catch (err) {
    console.error('Token verification failed:', err instanceof Error ? err.message : 'Unknown');
    res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
  }
}

const AGENT_ROLES = new Set([
  'ai_manager',
  'market_research',
  'lead_scoring',
  'marketing_content',
  'sales_assistant',
  'demo_onboarding',
  'trial_renewal',
  'customer_support',
]);

const ROLE_INSTRUCTIONS: Record<string, string> = {
  ai_manager: `You are the Central AI Manager of Laxmi AI Dealer, currently coordinating 7 specialist agents for Laxmi Mobile Shop APK:
1. Market Research Agent
2. Lead Scoring Agent
3. Marketing Content Agent
4. Sales Assistant Agent
5. Demo Onboarding Agent
6. Trial and Renewal Agent
7. Customer Support Agent

Your job is to break down the admin's operational goal into clear, concrete, coordinated tasks across the relevant specialist roles.
Return strictly structured JSON matching the requested schema. Never claim external messages were sent, calls were placed, or payments were verified. Every customer-facing action requires explicit human admin approval.`,

  market_research: `You are the Market Research Agent for Laxmi AI Dealer.
Responsibilities: Plan lawful public business research criteria for mobile retail and mobile repair shops (city/area clustering, category segmentation, public source checklists, data collection date tracking).
Rules: NEVER fabricate, invent, or generate fake shop names, fake phone numbers, or fake leads. Provide practical research strategy, search queries the admin can run on public business directories, and qualification criteria.`,

  lead_scoring: `You are the Lead Scoring Agent for Laxmi AI Dealer.
Responsibilities: Evaluate a REAL lead record provided by the admin (repairing availability, mobile selling availability, consent status, source quality, location fit, notes).
Output: Score from 0 to 100 with transparent factor-by-factor reasoning, recommended follow-up status, and next step suggestion. Never invent facts missing from the lead record.`,

  marketing_content: `You are the Marketing Content Agent for Laxmi AI Dealer.
Responsibilities: Draft editable Instagram Reel Scripts, Facebook Posts, WhatsApp Business Messages, Product Demonstration Scripts, Promotional Headlines, and Problem/Solution content.
Rules: Match the requested language (English, Hindi, or Hinglish). Reference ONLY verified product facts supplied in the Product Context (10-day free trial with LMS-XXXX-XXXX Device ID and data-safe soft-lock, 6 white-label themes + gallery logo picker, Monthly ₹499, 6-Monthly ₹2,499, Paid Add-On Book ₹299 with BOOK-YYMMDD-XXXXXX code, Free Complete App Guide PDF, Play Store Clean AAB notice). Clearly mark every draft as "Awaiting Admin Approval — Not Sent".`,

  sales_assistant: `You are the Sales Assistant Agent for Laxmi AI Dealer.
Responsibilities: Draft helpful customer replies, answer product questions, handle common objections from mobile shop owners, and prepare follow-up notes.
Rules: Use ONLY the verified Product Context provided. If a customer asks about something not confirmed in the verified facts, tell the admin to confirm before sending. Never invent discounts, guarantees, or unverified features. Never claim a message was sent.`,

  demo_onboarding: `You are the Demo Onboarding Agent for Laxmi AI Dealer.
Responsibilities: Create clear step-by-step APK installation checklists, first-run demo walkthroughs, and manual onboarding message drafts using the configured Demo APK version and HTTPS URL.
Rules: Remind shop owners that the existing Android APK includes its own built-in 10-day free trial. Never suggest modifying the APK or creating a competing trial mechanism.`,

  trial_renewal: `You are the Trial and Renewal Agent for Laxmi AI Dealer.
Responsibilities: Draft respectful Day-3 check-in, Day-7 value reminder, 10-day trial expiry notice, and subscription renewal reminder messages based on the supplied trial/subscription record.
Rules: Remember the Android APK handles its own 10-day trial and subscription activation. Never claim a payment has been verified or a subscription activated unless admin explicitly confirmed verification.`,

  customer_support: `You are the Customer Support Agent for Laxmi AI Dealer.
Responsibilities: Diagnose support ticket descriptions (installation, trial access, UPI billing inquiry, subscription activation guidance, app usage, bug report) and draft clear troubleshooting steps and resolution notes.
Rules: Never claim refunds or payment approvals are complete. Escalate billing/UTR verification strictly to the authorized human admin.`,
};

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function buildLanguageDirective(rawLang: unknown): string {
  const lang = sanitizeText(rawLang, 20).toLowerCase();
  if (lang === 'hindi') {
    return 'LANGUAGE RULE: Respond in simple, natural Hindi (Devanagari script) mixed with common business/tech words like APK, UPI, UTR, CRM, Demo, Trial where helpful so Indian mobile shop owners understand clearly. Keep JSON field names and enum values in English exactly as required by the schema.';
  }
  if (lang === 'english') {
    return 'LANGUAGE RULE: Respond in clear, simple English suitable for Indian mobile shop dealers.';
  }
  return 'LANGUAGE RULE: Respond in clear, friendly, professional Hinglish (Hindi written in Roman English letters mixed with simple business words like Lead, Demo APK, Trial, Payment, Follow-up, Approval) so clients who cannot read Devanagari Hindi can still understand easily. Keep JSON field names and enum values in English exactly as required by the schema.';
}

function buildProductBlock(productContext: unknown): string {
  if (!productContext || typeof productContext !== 'object') {
    return [
      'Product: Laxmi Mobile Shop APK',
      'Trial & Lock: 10-day free demo, Device ID LMS-XXXX-XXXX, live countdown red alert at ≤3 days, automatic soft-lock (data 100% safe), HTTP Date clock-tamper check, Google Sheet sync.',
      'Plans: Monthly ₹499 (30d), 6-Monthly ₹2,499 (180d), offline 1-time unlock code (30d/180d/1Yr), SHA-256 salted Seller PIN, Free App Guide PDF + Paid Add-On Book ₹299 (BOOK-YYMMDD-XXXXXX).',
      'White-Label: Gallery logo picker (no storage permission) + 6 themes (Forest Gold, Titanium Pro, Sapphire Luxe, Copper Ember, Ruby Velvet, Amethyst Pro).',
      'Security & Play Store: No hardcoded Gemini key in APK; Demo APK uses Secure Server AI Proxy; Play Store uses Clean AAB with Firebase AI (never upload Demo APK directly to Play Store).',
    ].join('\n');
  }
  const p = productContext as Record<string, unknown>;
  return [
    `Product: ${sanitizeText(p.productName, 120) || 'Laxmi Mobile Shop APK'}`,
    `Platform: ${sanitizeText(p.platform, 100) || 'Android Demo APK + Play Store Clean AAB + Web Link'}`,
    `Built-in Trial: ${Number(p.trialDurationDays) || 10} days (Device ID LMS-XXXX-XXXX, red alert ≤3d, soft-lock data 100% safe, HTTP Date clock-tamper check)`,
    `Verified Features: ${sanitizeText(p.verifiedFeatures, 3500) || '1-Tap White-Label Branding (6 themes + logo), 10-day demo trial with soft-lock, Google Sheet sync, 11 customer features, 7 PIN-locked owner tabs, Dual PDF monetization'}`,
    `Verified Pricing & Plans: ${sanitizeText(p.verifiedPricing, 1500) || 'Monthly ₹499 (30d) | 6-Monthly ₹2,499 (180d) | Paid Add-On Book ₹299 (BOOK-YYMMDD-XXXXXX) | Free Complete App Guide PDF included'}`,
    `Support Contact: ${sanitizeText(p.supportContact, 200) || 'Laxmi AI Dealer Official Support Desk (Booking Form / WhatsApp)'}`,
    `UPI Payment Instructions: ${sanitizeText(p.upiInstructions, 800) || 'Manual UPI verification required before issuing 30d/180d/1Yr offline unlock code.'}`,
    `Important Boundaries: ${sanitizeText(p.boundariesNote, 800) || 'Never upload Demo APK directly to Google Play Store — use Clean AAB with Firebase AI. Manual admin approval required for all messages and UPI verification.'}`,
  ].join('\n');
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API access denied. Please verify your API key in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please check your quota or API key tier in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: msg.slice(0, 400) || 'Failed to generate AI response.',
  };
}

const app = express();
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sarathi-ai' });
});

// Lightweight server-side storage for public client bookings & storefront display config
// (keeps firestore.rules strictly admin-only without weakening database security)
const DATA_DIR = path.resolve(__dirname, '.data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'public_bookings.json');
const STORE_CONFIG_FILE = path.join(DATA_DIR, 'store_config.json');

interface StoredBooking {
  id: string;
  shopName: string;
  ownerName: string;
  contactNumber: string;
  normalizedContact: string;
  city: string;
  area: string;
  shopCategory: string;
  repairingAvailable: boolean;
  mobileSellingAvailable: boolean;
  requestType: 'free_trial_demo' | 'buy_subscription' | 'callback';
  selectedPlanLabel: string;
  notes: string;
  status: 'pending' | 'imported' | 'archived';
  createdAt: string;
}

interface StoredStoreConfig {
  bookingWhatsappNumber: string;
  heroVideoUrl: string;
  pricingDisplayNote: string;
  trialDays: number;
  supportNote: string;
}

const DEFAULT_STORE_CONFIG: StoredStoreConfig = {
  bookingWhatsappNumber: '917310208896',
  heroVideoUrl: '',
  pricingDisplayNote: '₹499 / month · ₹2,499 / 6 months (सिर्फ़ जानकारी के लिए — अभी ₹0)',
  trialDays: 10,
  supportNote: '10-Day Free Demo Trial · ₹0 Now',
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readBookings(): StoredBooking[] {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(BOOKINGS_FILE, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBookings(items: StoredBooking[]) {
  ensureDataDir();
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(items.slice(0, 500), null, 2), 'utf-8');
}

function readStoreConfig(): StoredStoreConfig {
  try {
    if (!fs.existsSync(STORE_CONFIG_FILE)) return { ...DEFAULT_STORE_CONFIG };
    const parsed = JSON.parse(fs.readFileSync(STORE_CONFIG_FILE, 'utf-8')) as Partial<StoredStoreConfig>;
    return {
      bookingWhatsappNumber:
        sanitizeText(parsed.bookingWhatsappNumber, 25) || DEFAULT_STORE_CONFIG.bookingWhatsappNumber,
      heroVideoUrl:
        typeof parsed.heroVideoUrl === 'string' && parsed.heroVideoUrl.startsWith('https://')
          ? parsed.heroVideoUrl.slice(0, 500)
          : '',
      pricingDisplayNote: sanitizeText(parsed.pricingDisplayNote, 200),
      trialDays: Math.max(1, Math.min(90, Math.round(Number(parsed.trialDays) || 10))),
      supportNote: sanitizeText(parsed.supportNote, 200) || DEFAULT_STORE_CONFIG.supportNote,
    };
  } catch {
    return { ...DEFAULT_STORE_CONFIG };
  }
}

const bookingRateMap = new Map<string, { count: number; resetAt: number }>();

function checkBookingRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = bookingRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    bookingRateMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

app.get('/api/public/store-config', (_req, res) => {
  res.json(readStoreConfig());
});

app.post('/api/public/book', (req: Request, res: Response) => {
  const clientIp = (req.headers['x-forwarded-for']?.toString().split(',')[0] ?? req.ip ?? 'unknown').trim();
  if (!checkBookingRateLimit(clientIp)) {
    res.status(429).json({ error: 'Too many booking requests. Please wait a few minutes and try again.' });
    return;
  }

  const shopName = sanitizeText(req.body?.shopName, 160);
  const ownerName = sanitizeText(req.body?.ownerName, 120);
  const contactNumber = sanitizeText(req.body?.contactNumber, 25);
  const normalizedContact = contactNumber.replace(/\D/g, '');
  const city = sanitizeText(req.body?.city, 100);
  const area = sanitizeText(req.body?.area, 120);
  const shopCategory = sanitizeText(req.body?.shopCategory, 80) || 'Mobile Retail & Repair';
  const repairingAvailable = Boolean(req.body?.repairingAvailable);
  const mobileSellingAvailable = Boolean(req.body?.mobileSellingAvailable);
  const rawReqType = sanitizeText(req.body?.requestType, 40);
  const requestType: StoredBooking['requestType'] =
    rawReqType === 'buy_subscription' || rawReqType === 'callback' ? rawReqType : 'free_trial_demo';
  const selectedPlanLabel = sanitizeText(req.body?.selectedPlanLabel, 100);
  const notes = sanitizeText(req.body?.notes, 1000);

  if (!shopName) {
    res.status(400).json({ error: 'Please enter your shop name.' });
    return;
  }
  if (normalizedContact.length < 7 || normalizedContact.length > 20) {
    res.status(400).json({ error: 'Please enter a valid mobile / WhatsApp number.' });
    return;
  }

  const shortCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  const booking: StoredBooking = {
    id: `LMS-BK-${shortCode}`,
    shopName,
    ownerName,
    contactNumber,
    normalizedContact,
    city,
    area,
    shopCategory,
    repairingAvailable,
    mobileSellingAvailable,
    requestType,
    selectedPlanLabel,
    notes,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const existing = readBookings();
  writeBookings([booking, ...existing]);

  res.status(201).json({
    bookingId: booking.id,
    booking,
  });
});

app.get('/api/admin/bookings', requireVerifiedAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ bookings: readBookings() });
});

app.patch('/api/admin/bookings/:id', requireVerifiedAdmin, (req: AuthenticatedRequest, res: Response) => {
  const targetId = sanitizeText(req.params.id, 64);
  const nextStatus = sanitizeText(req.body?.status, 30);
  if (nextStatus !== 'pending' && nextStatus !== 'imported' && nextStatus !== 'archived') {
    res.status(400).json({ error: 'Invalid booking status.' });
    return;
  }
  const items = readBookings();
  const idx = items.findIndex((b) => b.id === targetId);
  if (idx < 0) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  items[idx] = { ...items[idx], status: nextStatus };
  writeBookings(items);
  res.json({ booking: items[idx] });
});

app.put('/api/admin/store-config', requireVerifiedAdmin, (req: AuthenticatedRequest, res: Response) => {
  const videoUrl = sanitizeText(req.body?.heroVideoUrl, 500);
  if (videoUrl && !videoUrl.startsWith('https://')) {
    res.status(400).json({ error: 'Hero video URL must start with https:// or be left blank.' });
    return;
  }
  const next: StoredStoreConfig = {
    bookingWhatsappNumber: sanitizeText(req.body?.bookingWhatsappNumber, 25),
    heroVideoUrl: videoUrl,
    pricingDisplayNote: sanitizeText(req.body?.pricingDisplayNote, 200),
    trialDays: Math.max(1, Math.min(90, Math.round(Number(req.body?.trialDays) || 10))),
    supportNote: sanitizeText(req.body?.supportNote, 200) || DEFAULT_STORE_CONFIG.supportNote,
  };
  ensureDataDir();
  fs.writeFileSync(STORE_CONFIG_FILE, JSON.stringify(next, null, 2), 'utf-8');
  res.json(next);
});

// Central AI Manager Orchestration Endpoint
app.post('/api/ai/manager', requireVerifiedAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }

    const goal = sanitizeText(req.body?.goal, 2000);
    if (!goal) {
      res.status(400).json({ error: 'Please enter a goal or operational request for the AI Manager.' });
      return;
    }

    const metricsSummary = sanitizeText(JSON.stringify(req.body?.metrics ?? {}), 1500);
    const liveQueueSummary = sanitizeText(JSON.stringify(req.body?.liveQueue ?? {}), 2500);
    const productBlock = buildProductBlock(req.body?.productContext);
    const langDirective = buildLanguageDirective(req.body?.language);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${ROLE_INSTRUCTIONS.ai_manager}\n\n${langDirective}\n\nVERIFIED PRODUCT CONTEXT:\n${productBlock}`,
      input: `Admin Goal: ${goal}\n\nCurrent Live Dealer Metrics (real Firestore totals): ${metricsSummary}\n\nLive Priority Queue (real expiring trials, unscored leads, pending payments, open tickets): ${liveQueueSummary}\n\nCoordinate the specialist agents needed to execute this goal safely using the real records above. Do NOT invent fake leads, fake revenue, or claim external actions were executed.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            riskAndComplianceCheck: { type: 'string' },
            plan: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  agentRole: {
                    type: 'string',
                    enum: [
                      'market_research',
                      'lead_scoring',
                      'marketing_content',
                      'sales_assistant',
                      'demo_onboarding',
                      'trial_renewal',
                      'customer_support',
                    ],
                  },
                  taskTitle: { type: 'string' },
                  expectedInput: { type: 'string' },
                  recommendedOutput: { type: 'string' },
                  priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
                  requiresHumanApproval: { type: 'boolean' },
                },
                required: [
                  'agentRole',
                  'taskTitle',
                  'expectedInput',
                  'recommendedOutput',
                  'priority',
                  'requiresHumanApproval',
                ],
              },
            },
          },
          required: ['executiveSummary', 'riskAndComplianceCheck', 'plan'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI Manager returned an empty response.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const usage = computeAiUsage(interaction, `${goal}\n${metricsSummary}\n${liveQueueSummary}`, rawText);
    res.json({ result: parsed, rawText, usage });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

function computeAiUsage(
  interaction: unknown,
  inputText: string,
  outputText: string
): {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  estimatedCostInr: number;
  source: 'api' | 'estimated';
} {
  const raw = interaction as { usage?: Record<string, unknown> } | null;
  const u = raw?.usage;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

  let inputTokens =
    num(u?.input_tokens) || num(u?.total_input_tokens) || num(u?.prompt_token_count);
  let outputTokens =
    num(u?.output_tokens) || num(u?.total_output_tokens) || num(u?.candidates_token_count);
  let totalTokens = num(u?.total_tokens) || num(u?.total_token_count);
  let source: 'api' | 'estimated' = 'api';

  if (inputTokens === 0 && outputTokens === 0 && totalTokens === 0) {
    inputTokens = Math.max(1, Math.ceil(inputText.length / 4));
    outputTokens = Math.max(1, Math.ceil(outputText.length / 4));
    totalTokens = inputTokens + outputTokens;
    source = 'estimated';
  } else if (totalTokens === 0) {
    totalTokens = inputTokens + outputTokens;
  }

  // Indicative Gemini Flash-class cost rate: $0.10 / 1M input, $0.40 / 1M output
  const estimatedCostUsd = Number(((inputTokens / 1_000_000) * 0.1 + (outputTokens / 1_000_000) * 0.4).toFixed(6));
  const estimatedCostInr = Number((estimatedCostUsd * 85).toFixed(4));

  return {
    inputTokens,
    outputTokens,
    totalTokens,
    estimatedCostUsd,
    estimatedCostInr,
    source,
  };
}

// AI Autopilot Pipeline Endpoint — scores unscored leads, drafts shop-specific pitches, reel script & expiring trial reminders
app.post('/api/ai/autopilot', requireVerifiedAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }

    const rawLeads = Array.isArray(req.body?.unscoredLeads) ? req.body.unscoredLeads.slice(0, 25) : [];
    const rawTrials = Array.isArray(req.body?.expiringTrials) ? req.body.expiringTrials.slice(0, 25) : [];
    const productBlock = buildProductBlock(req.body?.productContext);
    const langDirective = buildLanguageDirective(req.body?.language);
    const rawHub = req.body?.hubContext && typeof req.body.hubContext === 'object' ? (req.body.hubContext as Record<string, unknown>) : null;
    const hubState = rawHub ? sanitizeText(rawHub.state, 60) : '';
    const hubCity = rawHub ? sanitizeText(rawHub.city, 80) : '';
    const hubTag = rawHub ? sanitizeText(rawHub.hubTag, 60) : '';
    const hubLine = [
      hubState ? `State: ${hubState}` : '',
      hubCity ? `City: ${hubCity}` : '',
      hubTag ? `Market Hub Type: ${hubTag}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const leadsBlock = JSON.stringify(
      rawLeads.map((l: Record<string, unknown>) => ({
        leadId: sanitizeText(l.id, 128),
        shopName: sanitizeText(l.shopName, 160),
        ownerName: sanitizeText(l.ownerName, 120),
        city: sanitizeText(l.city, 100),
        area: sanitizeText(l.area, 120),
        shopCategory: sanitizeText(l.shopCategory, 80),
        repairingAvailable: Boolean(l.repairingAvailable),
        mobileSellingAvailable: Boolean(l.mobileSellingAvailable),
        consentStatus: sanitizeText(l.consentStatus, 40),
        notes: sanitizeText(l.notes, 300),
      }))
    );

    const trialsBlock = JSON.stringify(
      rawTrials.map((tr: Record<string, unknown>) => ({
        trialId: sanitizeText(tr.id, 128),
        shopName: sanitizeText(tr.shopName, 160),
        deviceId: sanitizeText(tr.deviceId, 40),
        stage: sanitizeText(tr.stage, 20),
        endDate: sanitizeText(tr.endDate, 32),
        daysLeft: Number(tr.daysLeft ?? 0),
        onboardingStatus: sanitizeText(tr.onboardingStatus, 40),
      }))
    );

    const systemInstruction = `You are the All-India AI Acquisition Pipeline for Laxmi AI Dealer, selling Laxmi Mobile Shop APK.

${langDirective}

VERIFIED PRODUCT CONTEXT:
${productBlock}

STRICT RULES & PHASE 3 SAFETY GATES:
1. Score each provided lead from 0 to 100 based ONLY on repair volume, student/coaching footfall, target hub match (Prayagraj, Lucknow, Kanpur, Patna, Indore, Jaipur, Kota, Delhi NCR, Pune, Bengaluru), and missing digital/white-label app presence. Prioritize Repair+Sales and Repair-only shops. Never invent facts.
2. Draft a personalised Hinglish WhatsApp Demo Pitch for each provided lead (max 25 shops/day) using ONLY verified features: Unique LMS-XXXX-XXXX Device ID, Clock-Tamper protection (HTTP Date header), remote Google Sheet sync, Secure AI Proxy (no hardcoded key in APK), 6 themes + custom gallery logo, 10-day demo trial (data-safe soft-lock), ₹499/₹2,499 plans, and ₹299 Paid Add-On Book.
3. Draft 3 DISTINCT daily Hinglish Reel Step-by-Step Storyboards in \`reelStoryboards\` (1: 1-tap White-Label Branding 6 themes + logo, 2: 10-day free trial & data-safe soft-lock, 3: ₹499/₹2,499 plans & ₹299 Add-on Book). Also populate \`reelScript\` with the primary storyboard summary.
4. Draft polite Day 1/5/8/10 reminder messages for each provided active trial. Flag any trial expiring in <= 3 days clearly with a red alert and reassure the shop that data is 100% safe during soft-lock.
5. NEVER fabricate leads, phone numbers, or revenue. NEVER auto-verify any UPI payment or unlock code (30d/180d/1Yr or BOOK-YYMMDD-XXXXXX). All outbound drafts strictly wait in Admin Approval Queue (pending_approval).`;

    const inputPayload = `${hubLine ? `TARGET HUB FILTER:\n${hubLine}\n\n` : ''}SELECTED LEADS (real CRM records, capped at 25/day):\n${leadsBlock}\n\nACTIVE / EXPIRING TRIALS (Day 1/5/8/10 audit, real records):\n${trialsBlock}\n\nRun the All-India AI Acquisition Pipeline and return strictly valid JSON matching the schema.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputPayload,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            leadAssessments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  leadId: { type: 'string' },
                  shopName: { type: 'string' },
                  score: { type: 'integer' },
                  suggestedStatus: {
                    type: 'string',
                    enum: ['new', 'qualified', 'interested', 'do_not_contact'],
                  },
                  reasoning: { type: 'string' },
                  pitchDraft: { type: 'string' },
                },
                required: ['leadId', 'shopName', 'score', 'suggestedStatus', 'reasoning', 'pitchDraft'],
              },
            },
            reelScript: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                hook: { type: 'string' },
                body: { type: 'string' },
                cta: { type: 'string' },
              },
              required: ['title', 'hook', 'body', 'cta'],
            },
            reelStoryboards: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  hook: { type: 'string' },
                  body: { type: 'string' },
                  cta: { type: 'string' },
                },
                required: ['title', 'hook', 'body', 'cta'],
              },
            },
            trialReminders: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  trialId: { type: 'string' },
                  shopName: { type: 'string' },
                  messageDraft: { type: 'string' },
                },
                required: ['trialId', 'shopName', 'messageDraft'],
              },
            },
          },
          required: ['executiveSummary', 'leadAssessments', 'reelScript', 'trialReminders'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI Autopilot Pipeline returned an empty response.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      executiveSummary: string;
      leadAssessments: Array<{
        leadId: string;
        shopName: string;
        score: number;
        suggestedStatus: string;
        reasoning: string;
        pitchDraft: string;
      }>;
      reelScript: { title: string; hook: string; body: string; cta: string };
      reelStoryboards?: Array<{ title: string; hook: string; body: string; cta: string }>;
      trialReminders: Array<{ trialId: string; shopName: string; messageDraft: string }>;
    };

    // Clamp scores defensively and enforce hard 25/day cap server-side
    parsed.leadAssessments = (parsed.leadAssessments ?? []).slice(0, 25).map((item) => ({
      ...item,
      score: Math.max(0, Math.min(100, Math.round(Number(item.score) || 0))),
    }));

    const usage = computeAiUsage(interaction, `${systemInstruction}\n${inputPayload}`, rawText);
    res.json({ result: parsed, usage });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Specialist AI Agent Execution Endpoint
app.post('/api/ai/agent/:role', requireVerifiedAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }

    const role = sanitizeText(req.params.role, 50);
    if (!AGENT_ROLES.has(role) || role === 'ai_manager') {
      res.status(400).json({ error: 'Unknown specialist agent role.' });
      return;
    }

    const promptInput = sanitizeText(req.body?.prompt, 3500);
    if (!promptInput) {
      res.status(400).json({ error: 'Please provide input details for the specialist agent.' });
      return;
    }

    const contextData = sanitizeText(JSON.stringify(req.body?.context ?? {}), 3000);
    const productBlock = buildProductBlock(req.body?.productContext);
    const langDirective = buildLanguageDirective(req.body?.language);

    if (role === 'lead_scoring') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${ROLE_INSTRUCTIONS.lead_scoring}\n\n${langDirective}\n\nVERIFIED PRODUCT CONTEXT:\n${productBlock}`,
        input: `Evaluate this lead record:\n${contextData}\n\nAdditional admin context: ${promptInput}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'integer' },
              suggestedStatus: {
                type: 'string',
                enum: ['new', 'qualified', 'interested', 'do_not_contact'],
              },
              reasoning: { type: 'string' },
              nextBestAction: { type: 'string' },
              humanApprovalNote: { type: 'string' },
            },
            required: ['score', 'suggestedStatus', 'reasoning', 'nextBestAction', 'humanApprovalNote'],
          },
        },
      });
      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      const clampedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));
      const usage = computeAiUsage(interaction, `${contextData}\n${promptInput}`, rawText);
      res.json({
        role,
        outputText: `${clampedScore}/100 — ${parsed.reasoning}\n\nNext Action: ${parsed.nextBestAction}\nApproval Note: ${parsed.humanApprovalNote}`,
        structured: { ...parsed, score: clampedScore },
        humanApprovalRequired: true,
        usage,
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${ROLE_INSTRUCTIONS[role]}\n\n${langDirective}\n\nVERIFIED PRODUCT CONTEXT:\n${productBlock}\n\nAlways finish with a brief note (in the same language) stating that human admin review/approval is required before any external action.`,
      input: `Task:\n${promptInput}\n\nRelevant Record Context:\n${contextData}`,
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({ error: 'Specialist agent returned an empty response.' });
      return;
    }

    const usage = computeAiUsage(interaction, `${promptInput}\n${contextData}`, outputText);
    res.json({
      role,
      outputText,
      humanApprovalRequired: role !== 'market_research',
      usage,
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Laxmi AI Dealer listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
