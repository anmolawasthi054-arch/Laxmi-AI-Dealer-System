import type { DealerDataset } from '../types';

export type CleanupItemKind = 'campaign' | 'conversation' | 'agent_run';
export type CleanupReason = 'duplicate' | 'dummy' | 'empty_run';

export interface CleanupCandidate {
  kind: CleanupItemKind;
  collection: 'campaigns' | 'conversations' | 'agent_runs';
  id: string;
  title: string;
  snippet: string;
  reason: CleanupReason;
  detail: string;
  createdAtMs: number;
}

export interface DraftCleanupScan {
  items: CleanupCandidate[];
  duplicateCount: number;
  dummyCount: number;
  emptyRunCount: number;
  byKind: {
    campaign: number;
    conversation: number;
    agent_run: number;
  };
}

const DUMMY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Old placeholder name', regex: /\brakesh\s*yadav\b/i },
  { label: 'Old placeholder phone', regex: /7607278574/ },
  { label: 'Unfilled bracket placeholder', regex: /\[\s*(insert|verified|feature|price|shop\s*name|your\s|add\s|enter\s|demo\s*url|upi\s*id|phone|number|city|state)\b[^\]]*\]/i },
  { label: 'Lorem ipsum text', regex: /lorem\s+ipsum/i },
  { label: 'Dummy / test marker', regex: /\b(dummy|mock\s+data|test\s+shop|sample\s+shop|demo\s+dummy|test\s+draft|placeholder)\b/i },
  { label: 'Placeholder phone number', regex: /\b(9999999999|0000000000|1234567890|9876543210)\b/ },
  { label: 'Placeholder domain', regex: /https?:\/\/(example\.com|test\.com|dummy\.com)/i },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]+/gu, '')
    .trim();
}

function toTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const t = Date.parse(val);
    return Number.isNaN(t) ? 0 : t;
  }
  if (typeof val === 'object') {
    const maybe = val as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return 0;
}

function detectDummyReason(text: string): string | null {
  for (const rule of DUMMY_PATTERNS) {
    if (rule.regex.test(text)) return rule.label;
  }
  return null;
}

/**
 * Scans ONLY pending/draft records across campaigns, conversations (outbound_draft),
 * and agent_runs (pending) for duplicate copies and leftover dummy/placeholder drafts.
 * Always keeps the newest record in every duplicate group.
 */
export function scanDuplicateAndDummyDrafts(data: DealerDataset): DraftCleanupScan {
  const flagged = new Map<string, CleanupCandidate>();

  const addCandidate = (candidate: CleanupCandidate) => {
    const key = `${candidate.kind}:${candidate.id}`;
    // If already marked dummy, keep dummy reason as stronger signal
    const existing = flagged.get(key);
    if (existing && existing.reason === 'dummy') return;
    flagged.set(key, candidate);
  };

  // 1) Campaigns (pending_approval or draft)
  const pendingCampaigns = data.campaigns
    .filter((c) => c.approvalStatus === 'pending_approval' || c.approvalStatus === 'draft')
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const seenCampaignKeys = new Set<string>();
  const seenCampaignBodies = new Set<string>();

  for (const c of pendingCampaigns) {
    const combined = `${c.title}\n${c.targetAudience}\n${c.body}`;
    const dummyLabel = detectDummyReason(combined);
    if (dummyLabel) {
      addCandidate({
        kind: 'campaign',
        collection: 'campaigns',
        id: c.id,
        title: c.title,
        snippet: c.body.slice(0, 120),
        reason: 'dummy',
        detail: dummyLabel,
        createdAtMs: toTimestampMs(c.createdAt),
      });
    }

    const titleKey = `${c.contentType}|${c.language}|${normalizeText(c.title)}`;
    const bodyKey = normalizeText(c.body).slice(0, 260);
    const isDupTitle = titleKey.length > 10 && seenCampaignKeys.has(titleKey);
    const isDupBody = bodyKey.length > 35 && seenCampaignBodies.has(bodyKey);

    if (isDupTitle || isDupBody) {
      addCandidate({
        kind: 'campaign',
        collection: 'campaigns',
        id: c.id,
        title: c.title,
        snippet: c.body.slice(0, 120),
        reason: 'duplicate',
        detail: isDupTitle ? 'Same title & type (older copy)' : 'Identical draft body (older copy)',
        createdAtMs: toTimestampMs(c.createdAt),
      });
    } else {
      if (titleKey.length > 10) seenCampaignKeys.add(titleKey);
      if (bodyKey.length > 35) seenCampaignBodies.add(bodyKey);
    }
  }

  // 2) Conversations (outbound_draft waiting for approval)
  const pendingDraftConvos = data.conversations
    .filter((cv) => cv.direction === 'outbound_draft' && cv.approvalStatus === 'pending_approval')
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const seenConvoKeys = new Set<string>();
  const seenConvoBodies = new Set<string>();

  for (const cv of pendingDraftConvos) {
    const combined = `${cv.shopName}\n${cv.objectionTag}\n${cv.messageText}`;
    const dummyLabel = detectDummyReason(combined);
    if (dummyLabel) {
      addCandidate({
        kind: 'conversation',
        collection: 'conversations',
        id: cv.id,
        title: cv.shopName || 'Draft Message',
        snippet: cv.messageText.slice(0, 120),
        reason: 'dummy',
        detail: dummyLabel,
        createdAtMs: toTimestampMs(cv.createdAt),
      });
    }

    const shopKey = (cv.leadId || normalizeText(cv.shopName)).trim();
    const tagKey = normalizeText(cv.objectionTag || '');
    const bodyKey = normalizeText(cv.messageText).slice(0, 220);
    const pairKey = `${shopKey}|${tagKey}|${cv.channel}`;
    const exactKey = `${shopKey}|${bodyKey}`;

    const isDupPair = shopKey.length > 1 && tagKey.length > 2 && seenConvoKeys.has(pairKey);
    const isDupBody = shopKey.length > 1 && bodyKey.length > 25 && seenConvoBodies.has(exactKey);

    if (isDupPair || isDupBody) {
      addCandidate({
        kind: 'conversation',
        collection: 'conversations',
        id: cv.id,
        title: cv.shopName || 'Draft Message',
        snippet: cv.messageText.slice(0, 120),
        reason: 'duplicate',
        detail: 'Duplicate outbound draft for same shop (older copy)',
        createdAtMs: toTimestampMs(cv.createdAt),
      });
    } else {
      if (shopKey.length > 1 && tagKey.length > 2) seenConvoKeys.add(pairKey);
      if (shopKey.length > 1 && bodyKey.length > 25) seenConvoBodies.add(exactKey);
    }
  }

  // 3) Agent Runs (pending)
  const pendingRuns = data.agentRuns
    .filter((r) => r.approvalStatus === 'pending')
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const seenRunKeys = new Set<string>();
  for (const r of pendingRuns) {
    const combined = `${r.inputSummary}\n${r.outputText}`;
    const isEmptyRun =
      /\(\s*0\s+Lead\s*,\s*0\s+Trial\s*\)/i.test(r.inputSummary) ||
      /0\s+unique\s+shops/i.test(r.outputText) ||
      /0\s+Lead\s+Scored\s*·\s*0\s+Shop\s+Pitch/i.test(r.outputText) ||
      r.outputText.trim().length < 25;

    if (isEmptyRun) {
      addCandidate({
        kind: 'agent_run',
        collection: 'agent_runs',
        id: r.id,
        title: r.inputSummary || r.agentRole,
        snippet: r.outputText.slice(0, 120),
        reason: 'empty_run',
        detail: 'Empty 0-lead / 0-trial run record',
        createdAtMs: toTimestampMs(r.createdAt),
      });
    }

    const dummyLabel = detectDummyReason(combined);
    if (dummyLabel) {
      addCandidate({
        kind: 'agent_run',
        collection: 'agent_runs',
        id: r.id,
        title: r.inputSummary || r.agentRole,
        snippet: r.outputText.slice(0, 120),
        reason: 'dummy',
        detail: dummyLabel,
        createdAtMs: toTimestampMs(r.createdAt),
      });
    }

    const key = `${r.agentRole}|${normalizeText(r.inputSummary)}|${normalizeText(r.outputText).slice(0, 180)}`;
    if (key.length > 20 && seenRunKeys.has(key)) {
      addCandidate({
        kind: 'agent_run',
        collection: 'agent_runs',
        id: r.id,
        title: r.inputSummary || r.agentRole,
        snippet: r.outputText.slice(0, 120),
        reason: 'duplicate',
        detail: 'Duplicate agent run summary (older copy)',
        createdAtMs: toTimestampMs(r.createdAt),
      });
    } else if (key.length > 20) {
      seenRunKeys.add(key);
    }
  }

  const items = Array.from(flagged.values()).sort((a, b) => {
    if (a.reason !== b.reason) return a.reason === 'dummy' ? -1 : 1;
    return b.createdAtMs - a.createdAtMs;
  });

  return {
    items,
    duplicateCount: items.filter((i) => i.reason === 'duplicate').length,
    dummyCount: items.filter((i) => i.reason === 'dummy').length,
    emptyRunCount: items.filter((i) => i.reason === 'empty_run').length,
    byKind: {
      campaign: items.filter((i) => i.kind === 'campaign').length,
      conversation: items.filter((i) => i.kind === 'conversation').length,
      agent_run: items.filter((i) => i.kind === 'agent_run').length,
    },
  };
}
