import type { AgentRole, ProductSettingsRecord } from '../types';
import { VERIFIED_PRICING_TEXT, VERIFIED_PRODUCT_KB } from '../config/productFeatures';

export interface AgentDefinition {
  role: AgentRole;
  name: string;
  stage: string;
  responsibility: string;
  expectedInput: string;
  expectedOutput: string;
  approvalPolicy: string;
}

export const AI_MANAGER_DEF: AgentDefinition = {
  role: 'ai_manager',
  name: 'Central AI Manager',
  stage: 'Orchestration',
  responsibility:
    'Coordinates all 7 specialist agents for the Mobile Shop APK sales journey, converts admin goals into prioritized agent tasks, and enforces human approval gates.',
  expectedInput: 'High-level business goal + live Firestore metrics + verified product sheet',
  expectedOutput: 'Structured multi-agent task plan with compliance and approval checkpoints',
  approvalPolicy: 'All external communications, pricing quotes, and payment verifications require admin sign-off.',
};

export const SPECIALIST_AGENTS: AgentDefinition[] = [
  {
    role: 'market_research',
    name: 'Market Research Agent',
    stage: '01. Research',
    responsibility:
      'Plans lawful public business research for mobile retail and repair shops by city, area, and category without fabricating leads.',
    expectedInput: 'Target city/area, shop category focus, public source criteria',
    expectedOutput: 'Research checklist, search templates, and qualification rubric',
    approvalPolicy: 'Admin reviews and manually verifies any publicly collected shop record before import.',
  },
  {
    role: 'lead_scoring',
    name: 'Lead Scoring Agent',
    stage: '02. Scoring',
    responsibility:
      'Scores real CRM leads (0–100) using repairing availability, mobile selling status, consent, source quality, and notes.',
    expectedInput: 'Real lead document from Firestore CRM',
    expectedOutput: 'Score (0–100), suggested stage, reasoning, and next best action',
    approvalPolicy: 'Admin approves score and status changes before updating follow-up pipeline.',
  },
  {
    role: 'marketing_content',
    name: 'Marketing Content Agent',
    stage: '03. Marketing',
    responsibility:
      'Drafts Instagram Reel scripts, Facebook posts, WhatsApp Business messages, demo scripts, headlines, and problem/solution copy.',
    expectedInput: 'Content format, language (EN/HI/Hinglish), audience, and verified product sheet',
    expectedOutput: 'Editable marketing draft marked pending approval',
    approvalPolicy: 'Mandatory human approval required before publishing or sending anywhere.',
  },
  {
    role: 'sales_assistant',
    name: 'Sales Assistant Agent',
    stage: '04. Sales',
    responsibility:
      'Handles customer Q&A, product explanations, and objection drafts using strictly verified Mobile Shop APK facts.',
    expectedInput: 'Customer inquiry/objection + conversation context + verified product facts',
    expectedOutput: 'Grounded reply draft flagging any unverified claim for admin review',
    approvalPolicy: 'Mandatory approval before manual sharing with customer.',
  },
  {
    role: 'demo_onboarding',
    name: 'Demo Onboarding Agent',
    stage: '05. Demo APK',
    responsibility:
      'Prepares installation guides, demo walkthrough scripts, and APK share messages pointing to the configured HTTPS download URL.',
    expectedInput: 'Configured APK version/URL + shop profile',
    expectedOutput: 'Step-by-step onboarding checklist and manual share draft',
    approvalPolicy: 'Admin manually shares the link; system logs distribution only when confirmed.',
  },
  {
    role: 'trial_renewal',
    name: 'Trial and Renewal Agent',
    stage: '06. Trial & Renewal',
    responsibility:
      'Drafts Day-3, Day-7, expiry, and renewal reminder messages mirroring the existing APK 10-day free trial.',
    expectedInput: 'Trial or subscription tracking record',
    expectedOutput: 'Polite follow-up draft and renewal checklist',
    approvalPolicy: 'Never claims a payment is verified or sends bulk unsolicited messages.',
  },
  {
    role: 'customer_support',
    name: 'Customer Support Agent',
    stage: '07. Support',
    responsibility:
      'Analyzes support tickets and drafts structured troubleshooting steps and resolution notes for shop owners.',
    expectedInput: 'Support ticket category, description, and customer context',
    expectedOutput: 'Diagnostic checklist and customer-ready resolution draft',
    approvalPolicy: 'Admin reviews resolution note and escalates any billing/UTR check manually.',
  },
];

export const ALL_AGENTS_MAP: Record<AgentRole, AgentDefinition> = {
  ai_manager: AI_MANAGER_DEF,
  market_research: SPECIALIST_AGENTS[0],
  lead_scoring: SPECIALIST_AGENTS[1],
  marketing_content: SPECIALIST_AGENTS[2],
  sales_assistant: SPECIALIST_AGENTS[3],
  demo_onboarding: SPECIALIST_AGENTS[4],
  trial_renewal: SPECIALIST_AGENTS[5],
  customer_support: SPECIALIST_AGENTS[6],
};

export const DEFAULT_PRODUCT_SETTINGS: ProductSettingsRecord = {
  productName: VERIFIED_PRODUCT_KB.productName,
  platform: VERIFIED_PRODUCT_KB.platform,
  trialDurationDays: VERIFIED_PRODUCT_KB.trialAndLock.trialDays,
  verifiedFeatures: VERIFIED_PRODUCT_KB.verifiedSummaryLines.join('\n'),
  verifiedPricing: VERIFIED_PRICING_TEXT,
  supportContact: `${VERIFIED_PRODUCT_KB.supportDeskLabel} | Booking Form & Verified WhatsApp`,
  upiInstructions:
    'Manual UPI payment + UTR verification required before activating 30d/180d/1Yr offline unlock code or ₹299 Paid Add-On Book code (BOOK-YYMMDD-XXXXXX). Strict Human Approval Gate.',
  boundariesNote:
    'Laxmi AI Dealer sells the white-label Laxmi Mobile Shop APK (no hardcoded Gemini API key; Demo APK uses Secure Server AI Proxy; Play Store publishing requires Clean AAB build with Firebase AI — never upload Demo APK directly to Play Store). Always keep soft-lock data-safe messaging and manual admin approval.',
};
