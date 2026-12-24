import React, { useMemo, useState } from 'react';
import {
  MapPin,
  ShieldCheck,
  Zap,
  Users,
  Film,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Lock,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import type { DealerDataset, NavSection } from '../types';
import { useLanguage } from '../lib/i18n';
import { createRecord, logActivity, updateRecord } from '../lib/firestoreService';
import {
  DAILY_OUTBOUND_CAP,
  INDIA_TARGET_HUBS,
  auditActiveTrials,
  buildDailyReelStoryboards,
  buildVerifiedDemoPitch,
  countOutboundDraftsToday,
  deduplicateLeadsByPhone,
  hasOutboundDraftTodayForLead,
  scoreShopLead,
  type IndiaTargetHub,
} from '../lib/acquisitionPipeline';
import { VERIFIED_PRODUCT_KB } from '../config/productFeatures';
import { btnPrimaryClass, btnSecondaryClass } from './ui/Shared';

interface AcquisitionPipelinePanelProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
  onNavigate?: (section: NavSection) => void;
}

interface PipelineRunReport {
  timestamp: string;
  hubLabel: string;
  totalLeadsScanned: number;
  duplicatesFlagged: number;
  phonesNormalized: number;
  scoredHigh: number;
  scoredMedium: number;
  scoredLow: number;
  pitchesQueued: number;
  reelsQueued: number;
  trialsAudited: number;
  redAlertTrials: number;
  skippedForCap: number;
  skippedAlreadyQueued: number;
}

export function AcquisitionPipelinePanel({
  data,
  onChanged,
  onNavigate,
}: AcquisitionPipelinePanelProps) {
  const { t } = useLanguage();
  const [selectedHubId, setSelectedHubId] = useState<string>('all');
  const [running, setRunning] = useState(false);
  const [normalizing, setNormalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PipelineRunReport | null>(null);

  const selectedHub: IndiaTargetHub | null = useMemo(
    () => INDIA_TARGET_HUBS.find((h) => h.id === selectedHubId) ?? null,
    [selectedHubId]
  );

  // Live Phase 1 & Phase 2 analytics directly from real Firestore records
  const snapshot = useMemo(() => {
    const dedup = deduplicateLeadsByPhone(data.leads);
    const scoredAll = dedup.unique.map((cat) => scoreShopLead(cat));

    const hubCounts = new Map<string, { total: number; priority: number; high: number }>();
    for (const s of scoredAll) {
      const hId = s.cat.matchedHub?.id;
      if (!hId) continue;
      const cur = hubCounts.get(hId) ?? { total: 0, priority: 0, high: 0 };
      cur.total += 1;
      if (s.cat.isPriorityCategory) cur.priority += 1;
      if (s.band === 'High') cur.high += 1;
      hubCounts.set(hId, cur);
    }

    const filteredScored = selectedHub
      ? scoredAll.filter((s) => s.cat.matchedHub?.id === selectedHub.id)
      : scoredAll;

    const prioritized = [...filteredScored]
      .filter((s) => !s.blocked)
      .sort((a, b) => b.score - a.score);

    const highLeads = prioritized.filter((s) => s.band === 'High');
    const mediumLeads = prioritized.filter((s) => s.band === 'Medium');
    const lowLeads = prioritized.filter((s) => s.band === 'Low');

    const outboundToday = countOutboundDraftsToday(data.conversations);
    const remainingCap = Math.max(0, DAILY_OUTBOUND_CAP - outboundToday);

    const auditedTrials = auditActiveTrials(
      data.trials,
      data.productSettings.upiInstructions
        ? data.productSettings.upiInstructions.match(/[\w.\-]+@[\w.\-]+/)?.[0]
        : undefined
    );
    const redAlertTrials = auditedTrials.filter((tr) => tr.isRedAlert);
    const trialBuckets = {
      d1: auditedTrials.filter((tr) => tr.stage === 'Day 1').length,
      d5: auditedTrials.filter((tr) => tr.stage === 'Day 5').length,
      d8: auditedTrials.filter((tr) => tr.stage === 'Day 8').length,
      d10: auditedTrials.filter((tr) => tr.stage === 'Day 10').length,
    };

    const previewReels = buildDailyReelStoryboards(
      selectedHub ? `${selectedHub.city} (${selectedHub.state})` : 'All-India Mobile Markets'
    );

    return {
      dedup,
      scoredAll,
      hubCounts,
      prioritized,
      highLeads,
      mediumLeads,
      lowLeads,
      outboundToday,
      remainingCap,
      auditedTrials,
      redAlertTrials,
      trialBuckets,
      previewReels,
    };
  }, [data.leads, data.conversations, data.trials, data.productSettings.upiInstructions, selectedHub]);

  const handleNormalizePhonesOnly = async () => {
    if (snapshot.dedup.needsNormalization.length === 0) return;
    setNormalizing(true);
    setError(null);
    try {
      let updated = 0;
      for (const item of snapshot.dedup.needsNormalization.slice(0, 50)) {
        if (!item.normalizedDigits || item.normalizedDigits.length < 7) continue;
        await updateRecord('leads', item.lead.id, {
          contactNumber: item.normalizedDisplay.slice(0, 25),
          normalizedContact: item.normalizedDigits.slice(0, 20),
        });
        updated += 1;
      }
      await logActivity({
        actorType: 'specialist_agent',
        actorName: 'Market Research Agent',
        action: t('+91 Phone Normalization', '+91 फ़ोन नॉर्मलाइज़ेशन'),
        entityType: 'leads',
        summary: `${updated} leads normalized to +91 format · ${snapshot.dedup.duplicates.length} duplicate groups flagged.`,
        status: 'completed',
      });
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Phone normalize fail hua.', 'फ़ोन नॉर्मलाइज़ विफल।'));
    } finally {
      setNormalizing(false);
    }
  };

  const hasActionableRecords = data.leads.length > 0 || snapshot.redAlertTrials.length > 0 || snapshot.auditedTrials.length > 0;
  const [emptyGuardShown, setEmptyGuardShown] = useState(false);

  const handleRunFullPipeline = async () => {
    if (!hasActionableRecords) {
      setEmptyGuardShown(true);
      setError(null);
      setReport(null);
      return;
    }
    setEmptyGuardShown(false);
    setRunning(true);
    setError(null);
    setReport(null);

    try {
      const hubLabel = selectedHub
        ? `${selectedHub.city}, ${selectedHub.state}`
        : 'All-India Tier-1 & Tier-2 Hubs';

      // Phase 2.1: Normalize +91 phones on up to 50 leads that need formatting
      let phonesNormalized = 0;
      for (const item of snapshot.dedup.needsNormalization.slice(0, 50)) {
        if (!item.normalizedDigits || item.normalizedDigits.length < 7) continue;
        await updateRecord('leads', item.lead.id, {
          contactNumber: item.normalizedDisplay.slice(0, 25),
          normalizedContact: item.normalizedDigits.slice(0, 20),
        });
        phonesNormalized += 1;
      }

      // Phase 2.2: Score every unique non-blocked lead (High / Medium / Low) in Firestore
      let scoredHigh = 0;
      let scoredMedium = 0;
      let scoredLow = 0;
      for (const s of snapshot.prioritized) {
        if (s.band === 'High') scoredHigh += 1;
        else if (s.band === 'Medium') scoredMedium += 1;
        else scoredLow += 1;

        if (s.cat.lead.leadScore !== s.score) {
          await updateRecord('leads', s.cat.lead.id, { leadScore: s.score });
        }
      }

      // Phase 2.3: Generate 3 Daily Hinglish Reel Step-by-Step Storyboards → pending_approval
      const existingCampaignTitles = new Set(
        data.campaigns.map((c) => c.title.trim().toLowerCase())
      );
      let reelsQueued = 0;
      for (const reel of snapshot.previewReels) {
        if (existingCampaignTitles.has(reel.title.trim().toLowerCase())) continue;
        await createRecord('campaigns', {
          title: reel.title.slice(0, 180),
          contentType: 'instagram_reel',
          language: 'hinglish',
          targetAudience: `${hubLabel} · Repair + Sales & Repair-only mobile shops`.slice(0, 200),
          body: reel.bodyFormatted.slice(0, 8000),
          approvalStatus: 'pending_approval',
          generatedByAgent: 'marketing_content',
        });
        reelsQueued += 1;
      }

      // Phase 2.4: Draft Personalized Hinglish WhatsApp Demo Pitches for Top High-Priority shops (HARD 25/DAY CAP)
      const upiMatch = data.productSettings.upiInstructions?.match(/[\w.\-]+@[\w.\-]+/)?.[0];
      const candidatesForPitch = [
        ...snapshot.highLeads,
        ...snapshot.mediumLeads,
      ];
      let pitchesQueued = 0;
      let skippedAlreadyQueued = 0;
      let skippedForCap = 0;
      let remainingBudget = snapshot.remainingCap;

      for (const scored of candidatesForPitch) {
        if (hasOutboundDraftTodayForLead(data.conversations, scored.cat.lead.id, scored.cat.lead.shopName)) {
          skippedAlreadyQueued += 1;
          continue;
        }
        if (remainingBudget <= 0) {
          skippedForCap += 1;
          continue;
        }
        const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];
        const activeApkUrl =
          activeApk?.downloadUrl && /^https:\/\//i.test(activeApk.downloadUrl.trim())
            ? activeApk.downloadUrl.trim()
            : undefined;
        const pitchText = buildVerifiedDemoPitch(scored, upiMatch, activeApkUrl);
        await createRecord('conversations', {
          leadId: scored.cat.lead.id,
          shopName: scored.cat.lead.shopName.slice(0, 160),
          channel: 'whatsapp',
          direction: 'outbound_draft',
          messageText: pitchText.slice(0, 4000),
          objectionTag: `${scored.band} Priority · ${scored.cat.categoryTag}`.slice(0, 80),
          approvalStatus: 'pending_approval',
        });
        remainingBudget -= 1;
        pitchesQueued += 1;
      }

      // Phase 2.5: Audit all active 10-day trials (Day 1/5/8/10 reminders + Red Alert <=3d) → pending_approval
      let redAlertTrials = 0;
      for (const item of snapshot.auditedTrials) {
        if (item.isRedAlert) {
          redAlertTrials += 1;
          await updateRecord('trials', item.trial.id, {
            trialStatus: 'expiring_soon',
            reminderStatus: item.stage === 'Day 10' ? 'expiry_draft' : 'day_7_draft',
          });
        }
        const alreadyDrafted = hasOutboundDraftTodayForLead(
          data.conversations,
          '',
          item.trial.shopName
        );
        if (!alreadyDrafted && remainingBudget > 0) {
          await createRecord('conversations', {
            shopName: item.trial.shopName.slice(0, 160),
            channel: 'whatsapp',
            direction: 'outbound_draft',
            messageText: item.reminderDraft.slice(0, 4000),
            objectionTag: `${item.stage} Trial Reminder${item.isRedAlert ? ' (Red Alert)' : ''}`.slice(0, 80),
            approvalStatus: 'pending_approval',
          });
          remainingBudget -= 1;
          pitchesQueued += 1;
        } else if (!alreadyDrafted && remainingBudget <= 0) {
          skippedForCap += 1;
        }
      }

      const summary = [
        `[All-India AI Acquisition Pipeline · ${hubLabel}]`,
        `• Phase 2.1 Market Research: ${snapshot.dedup.unique.length} unique shops, ${snapshot.dedup.duplicates.length} duplicate phone groups flagged, ${phonesNormalized} phones normalized to +91.`,
        `• Phase 2.2 Lead Scoring: High ${scoredHigh} | Medium ${scoredMedium} | Low ${scoredLow}.`,
        `• Phase 2.3 Marketing & Reels: ${reelsQueued} daily Hinglish Reel Storyboards queued (pending_approval).`,
        `• Phase 2.4 Sales Agent: ${pitchesQueued} WhatsApp Demo/Trial drafts queued (pending_approval). Daily Cap: ${DAILY_OUTBOUND_CAP - remainingBudget}/${DAILY_OUTBOUND_CAP}.`,
        `• Phase 2.5 Trial & Retention: ${snapshot.auditedTrials.length} active trials audited (${redAlertTrials} Red Alert <=3d).`,
        '• Phase 3 Safety Gate: NO outbound messages sent automatically. NO UPI payment or Unlock/Book code auto-verified.',
      ].join('\n');

      await createRecord('agent_runs', {
        agentRole: 'ai_manager',
        inputSummary: `All-India AI Acquisition Pipeline [${hubLabel}]`,
        outputText: summary.slice(0, 12000),
        executionStatus: 'awaiting_approval',
        humanApprovalRequired: true,
        approvalStatus: 'pending',
      });

      await logActivity({
        actorType: 'ai_manager',
        actorName: 'All-India Acquisition Pipeline',
        action: t('Pipeline Executed (Approval Gated)', 'पाइपलाइन पूर्ण (मंजूरी लंबित)'),
        entityType: 'agent_runs',
        summary: `${hubLabel}: ${pitchesQueued} drafts, ${reelsQueued} reels, ${redAlertTrials} red-alert trials · cap ${DAILY_OUTBOUND_CAP - remainingBudget}/${DAILY_OUTBOUND_CAP}`,
        status: 'awaiting_approval',
      });

      setReport({
        timestamp: new Date().toLocaleTimeString(),
        hubLabel,
        totalLeadsScanned: data.leads.length,
        duplicatesFlagged: snapshot.dedup.duplicates.length,
        phonesNormalized,
        scoredHigh,
        scoredMedium,
        scoredLow,
        pitchesQueued,
        reelsQueued,
        trialsAudited: snapshot.auditedTrials.length,
        redAlertTrials,
        skippedForCap,
        skippedAlreadyQueued,
      });

      await onChanged();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('Acquisition pipeline run fail ho gaya.', 'अधिग्रहण पाइपलाइन विफल हो गई।')
      );
    } finally {
      setRunning(false);
    }
  };

  const capPct = Math.min(100, Math.round((snapshot.outboundToday / DAILY_OUTBOUND_CAP) * 100));
  const capReached = snapshot.remainingCap === 0;

  return (
    <section className="rounded-2xl border border-gold-500/35 bg-[#050c1a]/95 overflow-hidden shadow-xl">
      {/* Header + Phase 3 Safety Gates */}
      <div className="px-5 py-4 border-b border-slate-800 bg-navy-950/90 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="font-display text-lg font-semibold text-white">
              {t(
                'All-India AI Acquisition Pipeline (Laxmi Mobile Shop APK)',
                'ऑल-इंडिया AI अधिग्रहण पाइपलाइन (लक्ष्मी मोबाइल शॉप APK)'
              )}
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            {t(
              'Tier-1 & Tier-2 Student/Coaching & Repair Markets · Priority: Repair + Sales & Repair-only · 100% Real CRM Records',
              'टियर-1 और टियर-2 स्टूडेंट/कोचिंग व रिपेयर बाज़ार · प्राथमिकता: रिपेयर + सेल्स और केवल रिपेयर · 100% असली CRM डेटा'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium shrink-0">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/50 text-emerald-200 px-2.5 py-1">
            <Lock className="w-3.5 h-3.5" />
            {t('APK Lock Safe', 'APK लॉक सुरक्षित')}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-950/50 text-amber-200 px-2.5 py-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t('Manual UTR Gate', 'मैनुअल UTR गेट')}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono tabular-nums ${
              capReached
                ? 'border-rose-500/50 bg-rose-950/60 text-rose-200'
                : 'border-sky-500/40 bg-sky-950/50 text-sky-200'
            }`}
          >
            {t(`Daily Cap: ${snapshot.outboundToday}/${DAILY_OUTBOUND_CAP}`, `दैनिक सीमा: ${snapshot.outboundToday}/${DAILY_OUTBOUND_CAP}`)}
          </span>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Phase 1 — Target Hubs Grid */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              <span>{t('Phase 1 — India Target Hubs (10 Cities)', 'फ़ेज़ 1 — भारत टारगेट हब्स (10 शहर)')}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHubId('all')}
              className={`text-xs px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                selectedHubId === 'all'
                  ? 'border-gold-400 bg-gold-500/20 text-gold-200'
                  : 'border-slate-700 bg-obsidian text-slate-300 hover:border-gold-500/40'
              }`}
            >
              {t('All 10 Hubs', 'सभी 10 हब्स')}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {INDIA_TARGET_HUBS.map((hub) => {
              const stat = snapshot.hubCounts.get(hub.id) ?? { total: 0, priority: 0, high: 0 };
              const active = selectedHubId === hub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedHubId(active ? 'all' : hub.id)}
                  className={`text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'border-gold-400 bg-gold-500/15'
                      : 'border-slate-800 bg-navy-950/75 hover:border-gold-500/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-100 truncate">{hub.city}</span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{hub.tier}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {hub.state} · {hub.hubType}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono tabular-nums">
                    <span className={stat.total > 0 ? 'text-emerald-300' : 'text-slate-500'}>
                      {stat.total} {t('Shops', 'दुकान')}
                    </span>
                    <span className={stat.high > 0 ? 'text-gold-300' : 'text-slate-500'}>
                      {stat.high} {t('High', 'उच्च')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Phase 2 — 5 Autonomous Agent Live Status Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* 1. Market Research */}
          <div className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-sky-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {t('1. Research & Dedup', '1. रिसर्च व डीडुप')}
              </span>
            </div>
            <div className="font-mono text-sm text-white tabular-nums">
              {snapshot.dedup.unique.length} {t('Unique', 'यूनिक')}
            </div>
            <div className="text-[11px] text-slate-400">
              {snapshot.dedup.duplicates.length} {t('Duplicates', 'डुप्लीकेट')} ·{' '}
              {snapshot.dedup.needsNormalization.length} {t('+91 Fix', '+91 सुधार')}
            </div>
            {snapshot.dedup.needsNormalization.length > 0 && (
              <button
                type="button"
                disabled={normalizing}
                onClick={handleNormalizePhonesOnly}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-gold-300 hover:text-gold-200 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${normalizing ? 'animate-spin' : ''}`} />
                {t('Normalize +91', '+91 सही करें')}
              </button>
            )}
          </div>

          {/* 2. Lead Scoring */}
          <div className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-300">
              <Users className="w-3.5 h-3.5" />
              <span>{t('2. Lead Scoring', '2. लीड स्कोरिंग')}</span>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
              <span className="text-emerald-300 font-semibold">H:{snapshot.highLeads.length}</span>
              <span className="text-amber-300">M:{snapshot.mediumLeads.length}</span>
              <span className="text-slate-400">L:{snapshot.lowLeads.length}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              {t('Repair + Sales & Repair-only prioritized', 'Repair + Sales और Repair-only को प्राथमिकता')}
            </div>
          </div>

          {/* 3. Marketing & Reels */}
          <div className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Film className="w-3.5 h-3.5" />
              <span>{t('3. Daily Reels', '3. डेली रील्स')}</span>
            </div>
            <div className="font-mono text-sm text-white tabular-nums">
              3 {t('Hinglish Storyboards', 'हिंग्लिश स्टोरीबोर्ड')}
            </div>
            <div className="text-[11px] text-slate-400">
              {t('6 themes · 10d soft-lock · ₹499/₹2,499/₹299', '6 थीम्स · 10-दिन लॉक · ₹499/₹2,499/₹299')}
            </div>
          </div>

          {/* 4. Sales Agent */}
          <div className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t('4. Sales Demo Pitch', '4. सेल्स डेमो पिच')}</span>
            </div>
            <div className="font-mono text-sm text-white tabular-nums">
              {snapshot.remainingCap} / {DAILY_OUTBOUND_CAP} {t('slots left', 'स्लॉट बाकी')}
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${capReached ? 'bg-rose-500' : 'bg-emerald-400'}`}
                style={{ width: `${capPct}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400">
              LMS ID · Clock-Tamper · Sheet · AI Proxy
            </div>
          </div>

          {/* 5. Trial & Retention */}
          <div className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {t('5. Trial Audit', '5. ट्रायल ऑडिट')}
              </span>
              {snapshot.redAlertTrials.length > 0 && (
                <span className="text-[10px] font-mono bg-rose-500/20 border border-rose-500/40 text-rose-200 px-1.5 rounded">
                  {snapshot.redAlertTrials.length} ≤3d
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums text-slate-200">
              <span>D1:{snapshot.trialBuckets.d1}</span>
              <span>D5:{snapshot.trialBuckets.d5}</span>
              <span className="text-amber-300">D8:{snapshot.trialBuckets.d8}</span>
              <span className="text-rose-400">D10:{snapshot.trialBuckets.d10}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              {snapshot.auditedTrials.length} {t('active 10-day trials', 'सक्रिय 10-दिन ट्रायल')}
            </div>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <p className="text-xs text-slate-400">
            {t(
              `Ready: ${snapshot.prioritized.length} eligible shops · 3 daily Reel Storyboards · ${snapshot.auditedTrials.length} active trials. Zero fake shops; all drafts go to Approval Queue.`,
              `तैयार: ${snapshot.prioritized.length} योग्य दुकानें · 3 डेली रील स्टोरीबोर्ड · ${snapshot.auditedTrials.length} सक्रिय ट्रायल। कोई नकली डेटा नहीं; सभी ड्राफ्ट मंजूरी कतार में जाएंगे।`
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('leads')}
                className={btnSecondaryClass}
              >
                <span>{t('Import / View CRM', 'CRM देखें / इम्पोर्ट')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              disabled={running}
              onClick={() => void handleRunFullPipeline()}
              className={btnPrimaryClass}
            >
              <Zap className="w-4 h-4" />
              <span>
                {running
                  ? t('Running All 5 Agents...', 'सभी 5 एजेंट चल रहे हैं...')
                  : t('Start All-India Pipeline', 'ऑल-इंडिया पाइपलाइन चलाएं')}
              </span>
            </button>
          </div>
        </div>

        {(emptyGuardShown || !hasActionableRecords) && (
          <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                {t(
                  'Pehle CRM mein kam se kam 1 asli dukan ki CSV dalein (0 leads & 0 expiring trials par khali draft nahi banenge).',
                  'पहले CRM में कम से कम 1 असली दुकान की CSV डालें (0 लीड और 0 ट्रायल पर खाली ड्राफ्ट नहीं बनेंगे)।'
                )}
              </span>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('leads')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-3.5 py-2 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>{t('CRM Mein CSV Import Karein', 'CRM में CSV इम्पोर्ट करें')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-xs text-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {report && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-200 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {t(
                  `Pipeline Complete (${report.hubLabel}) — Held in Admin Approval Queue`,
                  `पाइपलाइन पूर्ण (${report.hubLabel}) — एडमिन मंजूरी कतार में सुरक्षित`
                )}
              </span>
              <span className="font-mono text-[11px] text-emerald-300">{report.timestamp}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-200 font-mono text-[11px] pt-1">
              <div className="rounded bg-obsidian/70 border border-slate-800 px-2.5 py-1.5">
                Leads: H:{report.scoredHigh} M:{report.scoredMedium} L:{report.scoredLow}
              </div>
              <div className="rounded bg-obsidian/70 border border-slate-800 px-2.5 py-1.5">
                Reels Queued: {report.reelsQueued}
              </div>
              <div className="rounded bg-obsidian/70 border border-slate-800 px-2.5 py-1.5">
                Pitches/Reminders: {report.pitchesQueued}
              </div>
              <div className="rounded bg-obsidian/70 border border-slate-800 px-2.5 py-1.5">
                Red Alert (≤3d): <span className="text-rose-300">{report.redAlertTrials}</span>
              </div>
            </div>
            {(report.skippedForCap > 0 || report.duplicatesFlagged > 0 || report.skippedAlreadyQueued > 0) && (
              <div className="text-[11px] text-slate-300">
                {report.duplicatesFlagged > 0 && `• ${report.duplicatesFlagged} duplicate phone group(s) merged in analysis. `}
                {report.skippedAlreadyQueued > 0 && `• ${report.skippedAlreadyQueued} shop(s) skipped (already drafted today). `}
                {report.skippedForCap > 0 && `• ${report.skippedForCap} shop(s) held for tomorrow (25/day spam cap reached).`}
              </div>
            )}
          </div>
        )}

        {/* Quick Preview of the 3 Verified Daily Hinglish Reel Storyboards */}
        <details className="rounded-xl border border-slate-800 bg-obsidian/70">
          <summary className="px-4 py-3 text-xs font-semibold text-gold-300 cursor-pointer select-none flex items-center justify-between gap-2">
            <span>
              {t(
                'Preview 3 Daily Hinglish Reel Storyboards (Ready for Approval Queue)',
                '3 डेली हिंग्लिश रील स्टोरीबोर्ड देखें (मंजूरी कतार के लिए तैयार)'
              )}
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {VERIFIED_PRODUCT_KB.shortProductName}
            </span>
          </summary>
          <div className="px-4 pb-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
            {snapshot.previewReels.map((reel) => (
              <div
                key={reel.id}
                className="rounded-lg border border-slate-800 bg-navy-950/90 p-3 space-y-2 text-[11px]"
              >
                <div className="font-semibold text-slate-100">{reel.title}</div>
                <div className="text-gold-300 font-medium">{reel.pillar}</div>
                <p className="text-slate-300 leading-relaxed">{reel.hook}</p>
                <ul className="space-y-1 text-slate-400 list-disc pl-4">
                  {reel.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ul>
                <p className="text-emerald-300 font-medium pt-1">{reel.cta}</p>
              </div>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}
