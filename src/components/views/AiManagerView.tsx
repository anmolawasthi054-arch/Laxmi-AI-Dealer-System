import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  Plus,
  AlertCircle,
  Zap,
  ArrowRight,
  Edit2,
  Clock,
  Coins,
  Film,
  MessageSquare,
  Cpu,
  ChevronLeft,
  ChevronRight,
  Pause,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  AgentRole,
  AiUsageMetrics,
  AutopilotPipelineResponse,
  CampaignRecord,
  ConversationRecord,
  DealerDataset,
  ManagerPlanResponse,
  NavSection,
} from '../../types';
import { SPECIALIST_AGENTS } from '../../lib/agents';
import { callAuthorizedApi, formatDateTime, todayISO } from '../../lib/utils';
import {
  approveCampaign,
  createRecord,
  deleteRecord,
  logActivity,
  updateRecord,
} from '../../lib/firestoreService';
import { scanDuplicateAndDummyDrafts } from '../../lib/draftCleanup';
import { useLanguage } from '../../lib/i18n';
import { SafetyStatusStrip } from '../ui/LaxmiEmblem';
import { AiDealerCommandBoard, type HubBatchFilter } from '../AiDealerCommandBoard';
import { AcquisitionPipelinePanel } from '../AcquisitionPipelinePanel';
import { CompactReelQueueCard } from '../CompactReelQueueCard';
import { LucknowBatchQueuePanel } from '../LucknowBatchQueuePanel';
import { sharePitchWithPhotos } from '../../lib/whatsappMediaStore';
import {
  FORBIDDEN_DEV_DEVICE_ID,
  buildExactWhatsAppPitch,
  containsForbiddenDeviceId,
} from '../../config/productFeatures';
import { APP_FEATURE_SLIDES } from '../../lib/showcaseData';
import {
  StatusText,
  Modal,
  Field,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
  btnDangerClass,
} from '../ui/Shared';

interface AiManagerViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
  onNavigate?: (next: NavSection) => void;
}

function getDaysUntil(isoDate: string): number {
  if (!isoDate) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 999;
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatUsageLine(usage: AiUsageMetrics): string {
  const mode = usage.source === 'api' ? 'API' : 'Est.';
  return `[AI Usage · ${mode}] Input: ${usage.inputTokens} tok · Output: ${usage.outputTokens} tok · Total: ${usage.totalTokens} tok · Cost: $${usage.estimatedCostUsd.toFixed(6)} (₹${usage.estimatedCostInr.toFixed(4)})`;
}

export function AiManagerView({ data, onChanged, onNavigate }: AiManagerViewProps) {
  const { lang, t, statusText, agentInfo } = useLanguage();

  // Animated background slide state for the AI Autopilot Command Center box
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroSlidePlaying, setHeroSlidePlaying] = useState(true);
  const heroTouchStartX = React.useRef<number | null>(null);
  useEffect(() => {
    if (!heroSlidePlaying) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % APP_FEATURE_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [heroSlidePlaying]);

  const handleHeroTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    heroTouchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleHeroTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (heroTouchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? heroTouchStartX.current;
    const delta = endX - heroTouchStartX.current;
    heroTouchStartX.current = null;
    if (Math.abs(delta) > 45) {
      setHeroSlideIdx((i) =>
        delta < 0
          ? (i + 1) % APP_FEATURE_SLIDES.length
          : (i - 1 + APP_FEATURE_SLIDES.length) % APP_FEATURE_SLIDES.length
      );
    }
  };

  // Autopilot Pipeline State
  const [runningPipeline, setRunningPipeline] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [pipelineResult, setPipelineResult] = useState<{
    data: AutopilotPipelineResponse;
    usage: AiUsageMetrics;
    flaggedTrials: number;
  } | null>(null);

  // Approval Queue Edit Modal State
  const [editItem, setEditItem] = useState<{
    kind: 'campaign' | 'conversation' | 'agent_run';
    id: string;
    title: string;
    body: string;
    campaignRef?: CampaignRecord;
    convoRef?: ConversationRecord;
  } | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Duplicate & Dummy Draft Cleanup State
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [cleaningDrafts, setCleaningDrafts] = useState(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);
  const [queueGateError, setQueueGateError] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  // Manual Goal Planner State
  const [goal, setGoal] = useState('');
  const [runningManager, setRunningManager] = useState(false);
  const [managerError, setManagerError] = useState<string | null>(null);
  const [managerPlan, setManagerPlan] = useState<ManagerPlanResponse | null>(null);
  const [managerUsage, setManagerUsage] = useState<AiUsageMetrics | null>(null);
  const [savingTaskIdx, setSavingTaskIdx] = useState<number | null>(null);

  // Specialist Runner State
  const [selectedAgent, setSelectedAgent] = useState<Exclude<AgentRole, 'ai_manager'> | null>(null);
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentLeadId, setAgentLeadId] = useState('');
  const [runningAgent, setRunningAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentOutput, setAgentOutput] = useState<string | null>(null);
  const [agentUsage, setAgentUsage] = useState<AiUsageMetrics | null>(null);

  // Live Queue calculations including trials expiring in <= 2 days
  const livePriorityQueue = useMemo(() => {
    const expiringInTwoDays = data.trials
      .filter((tr) => {
        if (tr.trialStatus === 'converted') return false;
        const d = getDaysUntil(tr.endDate);
        return tr.trialStatus === 'expiring_soon' || (d >= 0 && d <= 3);
      })
      .map((tr) => ({ ...tr, daysLeft: getDaysUntil(tr.endDate) }));

    const unscoredLeads = data.leads.filter(
      (l) => l.leadScore === 0 && l.followUpStatus !== 'lost' && l.followUpStatus !== 'do_not_contact'
    );

    const pendingPayments = data.payments.filter((p) => p.verificationStatus === 'pending');
    const openTickets = data.supportTickets.filter((tk) => tk.status === 'open');

    return { expiringInTwoDays, unscoredLeads, pendingPayments, openTickets };
  }, [data]);

  // Unified Approval Queue across campaigns, conversations, and agent_runs
  const approvalQueue = useMemo(() => {
    const campaigns = data.campaigns
      .filter((c) => c.approvalStatus === 'pending_approval' || c.approvalStatus === 'draft')
      .map((c) => ({
        kind: 'campaign' as const,
        id: c.id,
        title: c.title,
        subtitle: `${statusText(c.contentType)} · ${statusText(c.language)}`,
        body: c.body,
        createdAt: c.createdAt,
        campaignRef: c,
      }));

    const conversations = data.conversations
      .filter((cv) => cv.approvalStatus === 'pending_approval')
      .map((cv) => ({
        kind: 'conversation' as const,
        id: cv.id,
        title: cv.shopName,
        subtitle: `${statusText(cv.channel)} · ${cv.objectionTag || t('AI Pitch Draft', 'AI पिच ड्राफ्ट')}`,
        body: cv.messageText,
        createdAt: cv.createdAt,
        convoRef: cv,
      }));

    const runs = data.agentRuns
      .filter((r) => r.approvalStatus === 'pending')
      .map((r) => ({
        kind: 'agent_run' as const,
        id: r.id,
        title: agentInfo(r.agentRole).name,
        subtitle: r.inputSummary,
        body: r.outputText,
        createdAt: r.createdAt,
      }));

    return { campaigns, conversations, runs, total: campaigns.length + conversations.length + runs.length };
  }, [data.campaigns, data.conversations, data.agentRuns, statusText, t, agentInfo]);

  const cleanupScan = useMemo(() => scanDuplicateAndDummyDrafts(data), [data]);

  const agentStats = useMemo(() => {
    const map: Record<string, { runs: number; lastStatus: string; pending: number }> = {};
    for (const r of data.agentRuns) {
      const existing = map[r.agentRole];
      if (!existing) {
        map[r.agentRole] = {
          runs: 1,
          lastStatus: r.executionStatus,
          pending: r.approvalStatus === 'pending' ? 1 : 0,
        };
      } else {
        existing.runs += 1;
        if (r.approvalStatus === 'pending') existing.pending += 1;
      }
    }
    return map;
  }, [data.agentRuns]);

  // Run AI Pipeline (full queue OR hub-filtered batch): scores leads, drafts shop pitches + reel script, flags trials <=2 days, logs tokens/cost
  const handleRunAutopilot = async (hubFilter?: HubBatchFilter) => {
    setRunningPipeline(true);
    setPipelineError(null);
    setPipelineResult(null);

    const candidateLeads = hubFilter
      ? [
          ...hubFilter.matchedLeads.filter((l) => l.leadScore === 0),
          ...hubFilter.matchedLeads.filter((l) => l.leadScore > 0),
        ]
      : livePriorityQueue.unscoredLeads;
    const leadsBatch = candidateLeads.slice(0, 5);
    const trialsBatch = livePriorityQueue.expiringInTwoDays.slice(0, 5);

    if (leadsBatch.length === 0 && trialsBatch.length === 0) {
      setRunningPipeline(false);
      setPipelineError(
        t(
          'Pehle CRM mein kam se kam 1 asli dukan ki CSV dalein.',
          'पहले CRM में कम से कम 1 असली दुकान की CSV डालें।'
        )
      );
      return;
    }

    const hubTagSummary = hubFilter
      ? [hubFilter.state, hubFilter.city, hubFilter.hubTag].filter(Boolean).join(' · ')
      : '';

    try {
      const res = await callAuthorizedApi<{
        result: AutopilotPipelineResponse;
        usage: AiUsageMetrics;
      }>('/api/ai/autopilot', {
        unscoredLeads: leadsBatch.map((l) => ({
          id: l.id,
          shopName: l.shopName,
          ownerName: l.ownerName,
          city: l.city,
          area: l.area,
          shopCategory: l.shopCategory,
          repairingAvailable: l.repairingAvailable,
          mobileSellingAvailable: l.mobileSellingAvailable,
          consentStatus: l.consentStatus,
          notes: l.notes,
        })),
        expiringTrials: trialsBatch.map((tr) => ({
          id: tr.id,
          shopName: tr.shopName,
          endDate: tr.endDate,
          daysLeft: tr.daysLeft,
          onboardingStatus: tr.onboardingStatus,
        })),
        ...(hubFilter
          ? {
              hubContext: {
                state: hubFilter.state,
                city: hubFilter.city,
                hubTag: hubFilter.hubTag,
              },
            }
          : {}),
        productContext: data.productSettings,
        language: lang,
      });

      const validLeadIds = new Set(leadsBatch.map((l) => l.id));
      let scoredCount = 0;
      let pitchCount = 0;

      const existingPendingLeadKeys = new Set(
        data.conversations
          .filter((c) => c.direction === 'outbound_draft' && c.approvalStatus === 'pending_approval')
          .map((c) => (c.leadId || c.shopName).trim().toLowerCase())
      );

      for (const assessment of res.result.leadAssessments ?? []) {
        if (!assessment.leadId || !validLeadIds.has(assessment.leadId)) continue;
        const clampedScore = Math.max(0, Math.min(100, Math.round(Number(assessment.score) || 0)));
        await updateRecord('leads', assessment.leadId, { leadScore: clampedScore });
        scoredCount += 1;

        const leadKey = assessment.leadId.trim().toLowerCase();
        const shopKey = (assessment.shopName || 'Mobile Shop').trim().toLowerCase();
        const alreadyPending = existingPendingLeadKeys.has(leadKey) || existingPendingLeadKeys.has(shopKey);

        if (!alreadyPending) {
          const matchedLead = leadsBatch.find((l) => l.id === assessment.leadId);
          const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];
          const activeApkUrl =
            activeApk?.downloadUrl && /^https:\/\//i.test(activeApk.downloadUrl.trim())
              ? activeApk.downloadUrl.trim()
              : undefined;
          const exactMessage = buildExactWhatsAppPitch({
            ownerName: matchedLead?.ownerName,
            shopName: matchedLead?.shopName || assessment.shopName,
            area: matchedLead?.area,
            city: matchedLead?.city,
            demoApkUrl: activeApkUrl,
          });
          await createRecord('conversations', {
            leadId: assessment.leadId,
            shopName: (matchedLead?.shopName || assessment.shopName || 'Mobile Shop').slice(0, 160),
            channel: 'whatsapp',
            direction: 'outbound_draft',
            messageText: exactMessage.slice(0, 4000),
            objectionTag: `Message 1 · Score ${clampedScore}/100 · 3923→3925→3926`.slice(0, 80),
            approvalStatus: 'pending_approval',
          });
          existingPendingLeadKeys.add(leadKey);
          existingPendingLeadKeys.add(shopKey);
          pitchCount += 1;
        }
      }

      // Save Instagram Reel Storyboards (up to 3 daily) to Approval Queue (campaigns) — skip duplicates
      const existingCampaignTitles = new Set(
        data.campaigns
          .filter((c) => c.approvalStatus === 'pending_approval' || c.approvalStatus === 'draft')
          .map((c) => c.title.trim().toLowerCase())
      );
      const storyboards =
        res.result.reelStoryboards && res.result.reelStoryboards.length > 0
          ? res.result.reelStoryboards.slice(0, 3)
          : res.result.reelScript?.body
            ? [res.result.reelScript]
            : [];
      for (const reel of storyboards) {
        const cleanTitle = (reel.title || t('AI Pipeline Reel Script', 'AI पाइपलाइन रील स्क्रिप्ट')).slice(0, 180);
        if (existingCampaignTitles.has(cleanTitle.trim().toLowerCase())) continue;
        const reelBody = `${t('Hook', 'हुक')}:\n${reel.hook}\n\n${t('Script', 'स्क्रिप्ट')}:\n${reel.body}\n\n${t('Call To Action', 'CTA')}:\n${reel.cta}`;
        await createRecord('campaigns', {
          title: cleanTitle,
          contentType: 'instagram_reel',
          language: lang,
          targetAudience: t('Mobile retail aur repair shop owners', 'मोबाइल रिटेल और रिपेयर शॉप मालिक'),
          body: reelBody.slice(0, 8000),
          approvalStatus: 'pending_approval',
          generatedByAgent: 'marketing_content',
        });
        existingCampaignTitles.add(cleanTitle.trim().toLowerCase());
      }

      // Flag trials expiring in <= 3 days directly in Firestore (red alert)
      let flaggedTrials = 0;
      const reminderByTrialId = new Map(
        (res.result.trialReminders ?? []).map((r) => [r.trialId, r.messageDraft])
      );

      for (const tr of trialsBatch) {
        if (tr.daysLeft <= 3) {
          const nextActivity = reminderByTrialId.get(tr.id);
          await updateRecord('trials', tr.id, {
            trialStatus: 'expiring_soon',
            reminderStatus: 'expiry_draft',
            ...(nextActivity
              ? {
                  trialActivity: `${tr.trialActivity ? `${tr.trialActivity}\n` : ''}[AI Expiry Draft] ${nextActivity}`.slice(0, 2000),
                }
              : {}),
          });
          flaggedTrials += 1;
        }
      }

      const usageLine = formatUsageLine(res.usage);
      const summaryText = `${usageLine}\n\n${res.result.executiveSummary}\n\n${t(
        `Summary: ${scoredCount} Lead Scored · ${pitchCount} Shop Pitch Drafted · ${storyboards.length} Reel Storyboard Drafted · ${flaggedTrials} Trial Flagged (<=3 days)`,
        `सारांश: ${scoredCount} लीड स्कोर · ${pitchCount} शॉप पिच ड्राफ्ट · ${storyboards.length} रील स्टोरीबोर्ड ड्राफ्ट · ${flaggedTrials} ट्रायल रेड अलर्ट (<=3 दिन)`
      )}`;

      await createRecord('agent_runs', {
        agentRole: 'ai_manager',
        inputSummary: hubTagSummary
          ? t(
              `Hub Batch Run [${hubTagSummary}] (${leadsBatch.length} Lead, ${trialsBatch.length} Trial)`,
              `हब बैच रन [${hubTagSummary}] (${leadsBatch.length} लीड, ${trialsBatch.length} ट्रायल)`
            )
          : t(
              `AI Autopilot Pipeline (${leadsBatch.length} Lead, ${trialsBatch.length} Trial)`,
              `AI ऑटोपायलट पाइपलाइन (${leadsBatch.length} लीड, ${trialsBatch.length} ट्रायल)`
            ),
        outputText: summaryText.slice(0, 12000),
        executionStatus: 'awaiting_approval',
        humanApprovalRequired: true,
        approvalStatus: 'pending',
      });

      await logActivity({
        actorType: 'ai_manager',
        actorName: agentInfo('ai_manager').name,
        action: t('AI Pipeline Run Complete', 'AI पाइपलाइन पूर्ण'),
        entityType: 'agent_runs',
        summary: `${scoredCount} scored, ${pitchCount} pitches, 1 reel, ${flaggedTrials} trials flagged · ${res.usage.totalTokens} tokens · ₹${res.usage.estimatedCostInr.toFixed(4)}`,
        status: 'awaiting_approval',
      });

      setPipelineResult({ data: res.result, usage: res.usage, flaggedTrials });
      await onChanged();
    } catch (err) {
      setPipelineError(err instanceof Error ? err.message : t('AI Pipeline run fail ho gaya.', 'AI पाइपलाइन विफल हो गई।'));
    } finally {
      setRunningPipeline(false);
    }
  };

  // Manual Goal Planner
  const executeManagerPlan = async (goalText: string) => {
    setRunningManager(true);
    setManagerError(null);
    setManagerPlan(null);
    setManagerUsage(null);

    const metrics = {
      totalLeads: data.leads.length,
      newLeads: data.leads.filter((l) => l.followUpStatus === 'new').length,
      unscoredLeads: livePriorityQueue.unscoredLeads.length,
      qualifiedLeads: data.leads.filter((l) => l.followUpStatus === 'qualified').length,
      activeTrials: data.trials.filter((tr) => tr.trialStatus === 'active').length,
      trialExpiring: livePriorityQueue.expiringInTwoDays.length,
      paidCustomers: data.subscriptions.filter((s) => s.renewalStatus === 'active').length,
      pendingPayments: livePriorityQueue.pendingPayments.length,
      openTickets: livePriorityQueue.openTickets.length,
    };

    try {
      const res = await callAuthorizedApi<{ result: ManagerPlanResponse; usage: AiUsageMetrics }>(
        '/api/ai/manager',
        {
          goal: goalText,
          metrics,
          liveQueue: {
            unscoredLeads: livePriorityQueue.unscoredLeads.slice(0, 8).map((l) => l.shopName),
            expiringTrials: livePriorityQueue.expiringInTwoDays.slice(0, 8).map((tr) => `${tr.shopName} (${tr.daysLeft}d)`),
            pendingPayments: livePriorityQueue.pendingPayments.length,
            openTickets: livePriorityQueue.openTickets.length,
          },
          productContext: data.productSettings,
          language: lang,
        }
      );
      setManagerPlan(res.result);
      setManagerUsage(res.usage);

      await createRecord('agent_runs', {
        agentRole: 'ai_manager',
        inputSummary: goalText.slice(0, 3000),
        outputText: `${formatUsageLine(res.usage)}\n\n${JSON.stringify(res.result, null, 2)}`.slice(0, 12000),
        executionStatus: 'awaiting_approval',
        humanApprovalRequired: true,
        approvalStatus: 'pending',
      });
      await logActivity({
        actorType: 'ai_manager',
        actorName: agentInfo('ai_manager').name,
        action: t('Multi-Agent Plan Banaya', 'मल्टी-एजेंट योजना बनाई'),
        entityType: 'agent_runs',
        summary: `${res.result.plan.length} tasks · ${res.usage.totalTokens} tokens · ₹${res.usage.estimatedCostInr.toFixed(4)}`,
        status: 'awaiting_approval',
      });
      await onChanged();
    } catch (err) {
      setManagerError(err instanceof Error ? err.message : t('Plan nahi ban paya.', 'योजना नहीं बन पाई।'));
    } finally {
      setRunningManager(false);
    }
  };

  const handleQueueTask = async (idx: number) => {
    if (!managerPlan) return;
    const step = managerPlan.plan[idx];
    setSavingTaskIdx(idx);
    try {
      await createRecord('tasks', {
        title: step.taskTitle.slice(0, 180),
        assignedAgent: step.agentRole,
        relatedEntityType: 'general',
        dueDate: todayISO(),
        priority: step.priority,
        status: step.requiresHumanApproval ? 'awaiting_approval' : 'pending',
        notes: `Input: ${step.expectedInput}\nOutput: ${step.recommendedOutput}`.slice(0, 1500),
      });
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Task Queue Mein Joda', 'टास्क कतार में जोड़ा'),
        entityType: 'tasks',
        summary: `${step.taskTitle} → ${agentInfo(step.agentRole).name}`,
        status: 'info',
      });
      await onChanged();
    } finally {
      setSavingTaskIdx(null);
    }
  };

  const handleRunSpecialist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !agentPrompt.trim()) return;
    setRunningAgent(true);
    setAgentError(null);
    setAgentOutput(null);
    setAgentUsage(null);

    const linkedLead = data.leads.find((l) => l.id === agentLeadId);
    const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];

    const context: Record<string, unknown> = {};
    if (linkedLead) {
      context.lead = {
        shopName: linkedLead.shopName,
        ownerName: linkedLead.ownerName,
        city: linkedLead.city,
        area: linkedLead.area,
        shopCategory: linkedLead.shopCategory,
        repairingAvailable: linkedLead.repairingAvailable,
        mobileSellingAvailable: linkedLead.mobileSellingAvailable,
        consentStatus: linkedLead.consentStatus,
        notes: linkedLead.notes,
      };
    }
    if (selectedAgent === 'demo_onboarding' && activeApk) {
      context.activeApk = {
        version: activeApk.version,
        downloadUrl: activeApk.downloadUrl,
        releaseDate: activeApk.releaseDate,
      };
    }

    try {
      const res = await callAuthorizedApi<{
        outputText: string;
        humanApprovalRequired: boolean;
        usage: AiUsageMetrics;
      }>(`/api/ai/agent/${selectedAgent}`, {
        prompt: agentPrompt.trim(),
        context,
        productContext: data.productSettings,
        language: lang,
      });
      setAgentOutput(res.outputText);
      setAgentUsage(res.usage);

      await createRecord('agent_runs', {
        agentRole: selectedAgent,
        inputSummary: agentPrompt.trim().slice(0, 3000),
        outputText: `${formatUsageLine(res.usage)}\n\n${res.outputText}`.slice(0, 12000),
        executionStatus: res.humanApprovalRequired ? 'awaiting_approval' : 'completed',
        humanApprovalRequired: res.humanApprovalRequired,
        approvalStatus: res.humanApprovalRequired ? 'pending' : 'not_required',
        ...(linkedLead ? { relatedEntityId: linkedLead.id } : {}),
      });
      await logActivity({
        actorType: 'specialist_agent',
        actorName: agentInfo(selectedAgent).name,
        action: t('Specialist Agent Chala', 'स्पेशलिस्ट एजेंट चला'),
        entityType: 'agent_runs',
        ...(linkedLead ? { entityId: linkedLead.id } : {}),
        summary: `${agentPrompt.trim().slice(0, 120)} · ${res.usage.totalTokens} tokens`,
        status: res.humanApprovalRequired ? 'awaiting_approval' : 'completed',
      });
      await onChanged();
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : t('Agent run fail ho gaya.', 'एजेंट रन विफल हो गया।'));
    } finally {
      setRunningAgent(false);
    }
  };

  // Approval Queue Actions (Approve / Reject / Edit) with Hard Security Gate
  const getQueueBlockReason = (item: {
    kind: 'campaign' | 'conversation' | 'agent_run';
    title: string;
    body?: string;
    convoRef?: ConversationRecord;
  }): string | null => {
    const body = (item.body ?? '').trim();
    if (!body) {
      return t('Empty message blocked', 'खाली संदेश ब्लॉक');
    }
    if (containsForbiddenDeviceId(body)) {
      return t(
        `Security block: ${FORBIDDEN_DEV_DEVICE_ID} forbidden`,
        `सुरक्षा ब्लॉक: ${FORBIDDEN_DEV_DEVICE_ID} मना है`
      );
    }
    if (item.kind === 'conversation' && item.convoRef?.channel === 'whatsapp') {
      const lead = item.convoRef.leadId
        ? data.leads.find((l) => l.id === item.convoRef?.leadId)
        : data.leads.find(
            (l) => l.shopName.trim().toLowerCase() === item.convoRef?.shopName.trim().toLowerCase()
          );
      const digits = (lead?.normalizedContact || lead?.contactNumber || '').replace(/\D/g, '');
      if (!lead || digits.length < 10) {
        return t('Missing/invalid phone blocked', 'फ़ोन नंबर गायब/अमान्य — ब्लॉक');
      }
    }
    return null;
  };

  const handleQueueDecision = async (
    item: {
      kind: 'campaign' | 'conversation' | 'agent_run';
      id: string;
      title: string;
      body?: string;
      convoRef?: ConversationRecord;
    },
    decision: 'approved' | 'rejected'
  ) => {
    setQueueGateError(null);
    if (decision === 'approved') {
      const blockReason = getQueueBlockReason(item);
      if (blockReason) {
        setQueueGateError(`${item.title}: ${blockReason}`);
        return;
      }
    }
    if (item.kind === 'campaign') {
      await approveCampaign(item.id, decision);
    } else if (item.kind === 'conversation') {
      await updateRecord('conversations', item.id, { approvalStatus: decision });
    } else {
      await updateRecord('agent_runs', item.id, {
        approvalStatus: decision,
        executionStatus: decision === 'approved' ? 'completed' : 'failed',
      });
    }
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action:
        decision === 'approved'
          ? t('AI Draft Approved', 'AI ड्राफ्ट स्वीकृत')
          : t('AI Draft Rejected', 'AI ड्राफ्ट अस्वीकृत'),
      entityType: item.kind === 'campaign' ? 'campaigns' : item.kind === 'conversation' ? 'conversations' : 'agent_runs',
      entityId: item.id,
      summary: item.title.slice(0, 180),
      status: 'completed',
    });
    await onChanged();
  };

  const handleDeleteQueueItem = async (item: {
    kind: 'campaign' | 'conversation' | 'agent_run';
    id: string;
    title: string;
  }) => {
    const key = `${item.kind}:${item.id}`;
    setDeletingKey(key);
    try {
      const col =
        item.kind === 'campaign'
          ? 'campaigns'
          : item.kind === 'conversation'
            ? 'conversations'
            : 'agent_runs';
      await deleteRecord(col, item.id);
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('AI Draft Deleted', 'AI ड्राफ्ट हटाया गया'),
        entityType: col,
        entityId: item.id,
        summary: item.title.slice(0, 180),
        status: 'completed',
      });
      await onChanged();
    } finally {
      setDeletingKey(null);
    }
  };

  const handleConfirmCleanup = async () => {
    if (cleanupScan.items.length === 0) return;
    setCleaningDrafts(true);
    setCleanupNotice(null);
    try {
      let deleted = 0;
      for (const item of cleanupScan.items) {
        await deleteRecord(item.collection, item.id);
        deleted += 1;
      }
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Empty/Duplicate/Dummy Drafts Removed', 'खाली/डुप्लीकेट/डमी ड्राफ्ट हटाए गए'),
        entityType: 'approval_queue',
        summary: `Removed ${deleted} draft(s): ${cleanupScan.emptyRunCount} empty run, ${cleanupScan.duplicateCount} duplicate, ${cleanupScan.dummyCount} dummy/placeholder.`,
        status: 'completed',
      });
      setCleanupNotice(
        t(
          `${deleted} draft hata diye gaye (${cleanupScan.emptyRunCount} empty, ${cleanupScan.duplicateCount} duplicate, ${cleanupScan.dummyCount} dummy). Har group ka sabse naya asli draft surakshit hai.`,
          `${deleted} ड्राफ्ट हटा दिए गए (${cleanupScan.emptyRunCount} खाली रन, ${cleanupScan.duplicateCount} डुप्लीकेट, ${cleanupScan.dummyCount} डमी)। हर समूह का सबसे नया ड्राफ्ट सुरक्षित है।`
        )
      );
      setCleanupModalOpen(false);
      await onChanged();
    } catch (err) {
      setCleanupNotice(
        err instanceof Error
          ? err.message
          : t('Cleanup fail ho gaya.', 'क्लीनअप विफल हो गया।')
      );
    } finally {
      setCleaningDrafts(false);
    }
  };

  const openEditModal = (item: {
    kind: 'campaign' | 'conversation' | 'agent_run';
    id: string;
    title: string;
    body: string;
    campaignRef?: CampaignRecord;
    convoRef?: ConversationRecord;
  }) => {
    setEditItem(item);
    setEditTitle(item.title);
    setEditBody(item.body);
  };

  const handleSaveQueueEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setSavingEdit(true);
    try {
      if (editItem.kind === 'campaign') {
        await updateRecord('campaigns', editItem.id, {
          title: editTitle.trim().slice(0, 180),
          body: editBody.trim().slice(0, 8000),
          approvalStatus: 'pending_approval',
        });
      } else if (editItem.kind === 'conversation') {
        await updateRecord('conversations', editItem.id, {
          messageText: editBody.trim().slice(0, 4000),
          approvalStatus: 'pending_approval',
        });
      } else {
        // agent_runs rule limits update keys — save edited text as an editable campaign draft awaiting approval
        await createRecord('campaigns', {
          title: (editTitle.trim() || t('Edited AI Output', 'संपादित AI आउटपुट')).slice(0, 180),
          contentType: 'whatsapp_message',
          language: lang,
          targetAudience: 'Mobile shop owners',
          body: editBody.trim().slice(0, 8000),
          approvalStatus: 'pending_approval',
          generatedByAgent: 'ai_manager',
        });
        await updateRecord('agent_runs', editItem.id, {
          approvalStatus: 'approved',
          executionStatus: 'completed',
        });
      }
      setEditItem(null);
      await onChanged();
    } finally {
      setSavingEdit(false);
    }
  };

  const managerMeta = agentInfo('ai_manager');

  return (
    <div className="space-y-6">
      {/* Verified 56 Lucknow Mobile-Shop Queue (Direct-Template Safe Mode) */}
      <LucknowBatchQueuePanel data={data} onChanged={onChanged} compact />

      {/* All-India AI Acquisition Pipeline (Phases 1–3 with 25/day cap & Approval Gate) */}
      <AcquisitionPipelinePanel data={data} onChanged={onChanged} onNavigate={onNavigate} />

      {/* Hub-and-Spoke AI Dealer Command Board */}
      <AiDealerCommandBoard
        data={data}
        pendingApprovalCount={approvalQueue.total}
        expiringTrialCount={livePriorityQueue.expiringInTwoDays.length}
        runningBatch={runningPipeline}
        onRunBatch={(filter) => void handleRunAutopilot(filter)}
        onSelectAgent={(role) => {
          setSelectedAgent(role);
          setAgentPrompt('');
          setAgentLeadId('');
          setAgentError(null);
          setAgentOutput(null);
          setAgentUsage(null);
        }}
        onNavigate={onNavigate}
      />

      {/* Seamlessly Blended Dark-Navy & Gold AI Autopilot Command Center with LIVE 3D Animated Feature Slides */}
      <section
        onTouchStart={handleHeroTouchStart}
        onTouchEnd={handleHeroTouchEnd}
        className="perspective-stage relative overflow-hidden touch-pan-y border border-gold-500/25 rounded-2xl bg-obsidian/80 backdrop-blur-md p-5 sm:p-8 shadow-xl"
      >
        {/* Live Crossfading Ken Burns Feature Photo Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {APP_FEATURE_SLIDES.map((slide, i) => {
            const isActive = i === heroSlideIdx;
            return (
              <img
                key={slide.id}
                src={slide.image}
                alt=""
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover object-center lg:object-right transition-opacity duration-1000 select-none ${
                  isActive ? 'opacity-65 lg:opacity-78' : 'opacity-0'
                } ${isActive && heroSlidePlaying ? slide.kbClass : ''}`}
              />
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050c1a]/88 via-[#071124]/60 to-[#071124]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050c1a]/88 via-transparent to-[#050c1a]/40"
        />

        <div className="relative z-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <SafetyStatusStrip />
              </div>
              {(() => {
                const activeHeroSlide = APP_FEATURE_SLIDES[heroSlideIdx];
                const isOwnerHero = activeHeroSlide.audience === 'owner';
                return (
                  <div key={activeHeroSlide.id} className="animate-card-3d-enter space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase rounded-full px-3 py-0.5 backdrop-blur-sm border ${
                          isOwnerHero
                            ? 'bg-amber-500/25 text-amber-100 border-amber-400/55'
                            : 'bg-emerald-500/25 text-emerald-100 border-emerald-400/55'
                        }`}
                      >
                        {isOwnerHero ? t('Dukandar', 'दुकानदार') : t('Customer', 'ग्राहक')}
                      </span>
                      <div className="inline-flex items-center gap-2 text-[11px] font-medium text-gold-200 bg-black/45 border border-gold-500/35 rounded-full px-3 py-0.5 backdrop-blur-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-pulse" />
                        <span>
                          {lang === 'hindi' ? activeHeroSlide.badgeHi : activeHeroSlide.badge}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono text-amber-200">
                          {lang === 'hindi' ? activeHeroSlide.metricHi : activeHeroSlide.metric}
                        </span>
                      </div>
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                      {lang === 'hindi' ? activeHeroSlide.titleHi : activeHeroSlide.title}
                    </h1>

                    {/* Ultra-compact 3-chip slide line */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="rounded-full border border-rose-400/40 bg-[#0b1325]/76 px-2.5 py-0.5 text-[11px] text-rose-200 backdrop-blur-sm">
                        {lang === 'hindi' ? activeHeroSlide.problemHi : activeHeroSlide.problem}
                      </span>
                      <span className="rounded-full border border-gold-400/45 bg-[#0b1325]/76 px-2.5 py-0.5 text-[11px] text-gold-200 backdrop-blur-sm">
                        {lang === 'hindi' ? activeHeroSlide.solutionHi : activeHeroSlide.solution}
                      </span>
                      <span className="rounded-full border border-emerald-400/45 bg-[#081b1b]/80 px-2.5 py-0.5 text-[11px] text-emerald-200 font-medium backdrop-blur-sm">
                        {lang === 'hindi' ? activeHeroSlide.growthHi : activeHeroSlide.growth}
                      </span>
                    </div>

                    {/* Progress Dots + Android/Desktop Slide Controls */}
                    <div className="flex items-center gap-3 pt-1 max-w-md">
                      <div className="flex items-center gap-1.5 flex-1">
                        {APP_FEATURE_SLIDES.map((s, i) => {
                          const isActive = i === heroSlideIdx;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              aria-label={`Slide ${i + 1}`}
                              onClick={() => setHeroSlideIdx(i)}
                              className="h-1.5 flex-1 rounded-full bg-white/20 overflow-hidden cursor-pointer"
                            >
                              <div
                                key={`${s.id}-${isActive && heroSlidePlaying ? 'on' : 'off'}-${heroSlideIdx}`}
                                className={`h-full ${
                                  s.audience === 'owner' ? 'bg-gold-400' : 'bg-emerald-400'
                                } ${
                                  isActive
                                    ? heroSlidePlaying
                                      ? 'w-full animate-scene-progress'
                                      : 'w-full'
                                    : 'w-0'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setHeroSlideIdx((i) => (i - 1 + APP_FEATURE_SLIDES.length) % APP_FEATURE_SLIDES.length)
                          }
                          aria-label={t('Pichhla slide', 'पिछला स्लाइड')}
                          className="p-1.5 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 text-white cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroSlidePlaying((p) => !p)}
                          aria-label={heroSlidePlaying ? t('Pause', 'रोकें') : t('Play', 'चलाएं')}
                          className="p-1.5 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 text-white cursor-pointer"
                        >
                          {heroSlidePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroSlideIdx((i) => (i + 1) % APP_FEATURE_SLIDES.length)}
                          aria-label={t('Agla slide', 'अगला स्लाइड')}
                          className="p-1.5 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 text-white cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
              <div className="text-xs font-mono tabular-nums text-slate-400">
                {data.agentRuns.length} {t('Runs', 'रन')} · {approvalQueue.total}{' '}
                {t('Approval Pending', 'अनुमोदन लंबित')}
              </div>
              <button
                type="button"
                disabled={runningPipeline}
                onClick={() => void handleRunAutopilot()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-gold-500 text-navy-950 hover:bg-gold-400 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                <span>
                  {runningPipeline
                    ? t('AI Pipeline Chal Raha Hai...', 'AI पाइपलाइन चल रही है...')
                    : t('Run AI Pipeline', 'AI पाइपलाइन चलाएं')}
                </span>
              </button>
              <span className="text-[11px] text-slate-400">
                {t(
                  'Scores leads · Pitches · Reel script · Flags trials <=2 days',
                  'लीड स्कोर · पिच · रील स्क्रिप्ट · ट्रायल <=2 दिन अलर्ट'
                )}
              </span>
            </div>
          </div>

          {/* Live Priority Snapshot */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-navy-950/85 border border-slate-800 px-3.5 py-2.5">
              <div className="text-xs text-slate-400">{t('Unscored Leads', 'बिना स्कोर लीड')}</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-gold-300 mt-0.5">
                {livePriorityQueue.unscoredLeads.length}
              </div>
            </div>
            <div className="rounded-lg bg-navy-950/85 border border-slate-800 px-3.5 py-2.5">
              <div className="text-xs text-slate-400">{t('Trials <=2 Days', 'ट्रायल <=2 दिन')}</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-rose-400 mt-0.5">
                {livePriorityQueue.expiringInTwoDays.length}
              </div>
            </div>
            <div className="rounded-lg bg-navy-950/85 border border-slate-800 px-3.5 py-2.5">
              <div className="text-xs text-slate-400">{t('Pending UPI', 'लंबित UPI')}</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-amber-300 mt-0.5">
                {livePriorityQueue.pendingPayments.length}
              </div>
            </div>
            <div className="rounded-lg bg-navy-950/85 border border-slate-800 px-3.5 py-2.5">
              <div className="text-xs text-slate-400">{t('Open Tickets', 'खुले टिकट')}</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-sky-300 mt-0.5">
                {livePriorityQueue.openTickets.length}
              </div>
            </div>
          </div>

          {pipelineError && (
            <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{pipelineError}</span>
            </div>
          )}

          {pipelineResult && (
            <div className="rounded-xl bg-navy-950/95 border border-gold-500/40 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="text-sm font-semibold text-gold-300">
                  {t('AI Pipeline Run Complete — Drafts Approval Queue Mein Bheje Gaye', 'AI पाइपलाइन पूर्ण — ड्राफ्ट अनुमोदन कतार में जोड़े गए')}
                </div>
                <div className="inline-flex items-center gap-2 text-xs font-mono tabular-nums text-slate-300">
                  <Coins className="w-3.5 h-3.5 text-gold-400" />
                  <span>
                    {pipelineResult.usage.totalTokens} tok · ${pipelineResult.usage.estimatedCostUsd.toFixed(6)} (₹{pipelineResult.usage.estimatedCostInr.toFixed(4)})
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{pipelineResult.data.executiveSummary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-obsidian border border-slate-800 p-3">
                  <div className="text-slate-400">{t('Leads Scored & Pitched', 'लीड स्कोर और पिच')}</div>
                  <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-slate-50">
                    {pipelineResult.data.leadAssessments.length}
                  </div>
                </div>
                <div className="rounded-lg bg-obsidian border border-slate-800 p-3">
                  <div className="text-slate-400">{t('Reel Script Drafted', 'रील स्क्रिप्ट ड्राफ्ट')}</div>
                  <div className="mt-1 text-sm font-medium text-gold-300 truncate">
                    {pipelineResult.data.reelScript?.title || '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-obsidian border border-slate-800 p-3">
                  <div className="text-slate-400">{t('Trials Flagged (<=3 Days)', 'अलर्ट ट्रायल (<=3 दिन)')}</div>
                  <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-rose-400">
                    {pipelineResult.flaggedTrials}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Custom Goal Planner Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (goal.trim()) void executeManagerPlan(goal.trim());
            }}
            className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-800/80"
          >
            <input
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={t(
                'Custom goal likhein (e.g., Lucknow ki mobile repair shops ke liye outreach aur demo plan)',
                'अपना लक्ष्य लिखें (उदाहरण: मोबाइल रिपेयर शॉप्स के लिए डेमो और फॉलो-अप योजना)'
              )}
              className="flex-1 rounded-lg bg-navy-950/90 border border-slate-700 text-slate-100 placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/30 focus:border-gold-500"
            />
            <button
              type="submit"
              disabled={runningManager || !goal.trim()}
              className={btnSecondaryClass}
            >
              <Play className="w-4 h-4 text-gold-400" />
              <span>
                {runningManager
                  ? t('Plan Ban Raha Hai...', 'योजना बन रही है...')
                  : t('Custom Plan Banayein', 'योजना बनाएं')}
              </span>
            </button>
          </form>

          {managerError && (
            <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{managerError}</span>
            </div>
          )}

          {managerPlan && (
            <div className="rounded-xl bg-navy-950 border border-slate-800 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-xs font-medium text-gold-400">{t('Plan Summary', 'योजना सारांश')}</div>
                {managerUsage && (
                  <div className="text-xs font-mono tabular-nums text-slate-400">
                    {managerUsage.totalTokens} tok · ₹{managerUsage.estimatedCostInr.toFixed(4)}
                  </div>
                )}
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{managerPlan.executiveSummary}</p>
              <div className="pt-3 border-t border-slate-800 space-y-3">
                {managerPlan.plan.map((step, idx) => (
                  <div
                    key={`${step.agentRole}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 py-3 border-b border-slate-800/70 last:border-b-0"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-100">{step.taskTitle}</div>
                      <div className="text-xs text-slate-400">
                        {agentInfo(step.agentRole).name}
                        <span aria-hidden="true"> · </span>
                        <StatusText status={step.priority} />
                      </div>
                      <p className="text-xs text-slate-400">
                        <strong className="text-slate-300">{t('Input', 'इनपुट')}:</strong> {step.expectedInput} —{' '}
                        <strong className="text-slate-300">{t('Output', 'आउटपुट')}:</strong> {step.recommendedOutput}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={savingTaskIdx === idx}
                      onClick={() => handleQueueTask(idx)}
                      className={btnSecondaryClass}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {savingTaskIdx === idx
                          ? t('Saving...', 'सेव हो रहा है...')
                          : t('Task Queue Karein', 'टास्क जोड़ें')}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Approval Queue — Approve / Edit / Reject */}
      <section className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              {t('Approval Queue (AI Drafts)', 'अनुमोदन कतार (AI ड्राफ्ट)')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {t(
                'Koi bhi AI pitch, reel script ya output bhejne se pehle Approve, Edit, Reject ya Delete karein.',
                'कोई भी AI पिच, रील स्क्रिप्ट या आउटपुट भेजने से पहले स्वीकृत, संपादित, अस्वीकृत या डिलीट करें।'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cleanupScan.items.length > 0 && (
              <button
                type="button"
                onClick={() => setCleanupModalOpen(true)}
                className={btnDangerClass}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {t(
                    `Clear Empty/Old Drafts (${cleanupScan.items.length})`,
                    `खाली/पुराने ड्राफ्ट साफ़ करें (${cleanupScan.items.length})`
                  )}
                </span>
              </button>
            )}
            <span className="text-xs font-mono tabular-nums text-gold-400">
              {approvalQueue.total} {t('Approval Pending', 'अनुमोदन लंबित')}
            </span>
          </div>
        </div>

        {cleanupNotice && (
          <div className="mx-5 mt-3 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-3">
            <span>{cleanupNotice}</span>
            <button
              type="button"
              onClick={() => setCleanupNotice(null)}
              className="text-emerald-300 hover:text-emerald-100 underline shrink-0"
            >
              {t('Band karein', 'बंद करें')}
            </button>
          </div>
        )}

        {queueGateError && (
          <div className="mx-5 mt-3 rounded-lg border border-rose-500/45 bg-rose-950/55 px-4 py-2.5 text-xs text-rose-100 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
              {queueGateError}
            </span>
            <button
              type="button"
              onClick={() => setQueueGateError(null)}
              className="text-rose-200 hover:text-white underline shrink-0 cursor-pointer"
            >
              {t('Band karein', 'बंद करें')}
            </button>
          </div>
        )}

        {approvalQueue.total === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-400">
            {t(
              'Koi pending draft nahi hai. Upar se "Import 56 Leads" karke Batch 1 queue karein ya "Start All-India Pipeline" dabayein.',
              'कोई लंबित ड्राफ्ट नहीं है। ऊपर से "56 लीड इम्पोर्ट करें" करके बैच 1 कतार में जोड़ें या "ऑल-इंडिया पाइपलाइन चलाएं" दबाएं।'
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {[
              ...approvalQueue.conversations,
              ...approvalQueue.campaigns,
              ...approvalQueue.runs,
            ].map((item) => {
              if (item.kind === 'campaign' && item.campaignRef?.contentType === 'instagram_reel') {
                return (
                  <CompactReelQueueCard
                    key={`${item.kind}-${item.id}`}
                    title={item.title}
                    subtitle={item.subtitle}
                    body={item.body}
                    createdAt={item.createdAt}
                    deleting={deletingKey === `${item.kind}:${item.id}`}
                    onApprove={() => handleQueueDecision(item, 'approved')}
                    onEdit={() => openEditModal(item)}
                    onReject={() => handleQueueDecision(item, 'rejected')}
                    onDelete={() => void handleDeleteQueueItem(item)}
                  />
                );
              }
              const Icon =
                item.kind === 'campaign' ? Film : item.kind === 'conversation' ? MessageSquare : Cpu;
              const blockReason = getQueueBlockReason(item);
              const isMessage1Media =
                item.kind === 'conversation' &&
                (item.convoRef?.objectionTag?.includes('Message 1') ||
                  item.body?.includes('Live Proof / Reference Shop'));
              return (
                <div
                  key={`${item.kind}-${item.id}`}
                  className={`px-5 py-4 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 ${
                    blockReason ? 'bg-rose-950/20' : ''
                  }`}
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <Icon className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                      <span className="font-semibold text-slate-100">{item.title}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.subtitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatDateTime(item.createdAt)}</span>
                      {isMessage1Media && (
                        <span className="px-2 py-0.5 rounded border border-gold-500/35 bg-gold-500/10 text-[10px] font-mono text-gold-300">
                          3923.png → 3925.png → 3926.png
                        </span>
                      )}
                      {blockReason && (
                        <span className="px-2 py-0.5 rounded border border-rose-500/45 bg-rose-500/15 text-[10px] font-medium text-rose-200">
                          {blockReason}
                        </span>
                      )}
                    </div>
                    <pre className="whitespace-pre-wrap text-xs text-slate-300 font-sans bg-obsidian border border-slate-800 rounded-lg p-3 max-h-40 overflow-y-auto leading-relaxed">
                      {item.body}
                    </pre>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(blockReason)}
                      onClick={() => handleQueueDecision(item, 'approved')}
                      className={`${btnPrimaryClass} disabled:opacity-45 disabled:cursor-not-allowed`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('Approve', 'स्वीकृत')}</span>
                    </button>
                    {item.kind === 'conversation' && item.convoRef?.channel === 'whatsapp' && !blockReason && (
                      <button
                        type="button"
                        onClick={async () => {
                          const matchedLead = item.convoRef?.leadId
                            ? data.leads.find((l) => l.id === item.convoRef?.leadId)
                            : data.leads.find(
                                (l) => l.shopName.trim().toLowerCase() === item.title.trim().toLowerCase()
                              );
                          const res = await sharePitchWithPhotos({
                            text: item.body,
                            phone: matchedLead?.contactNumber,
                            title: item.title,
                          });
                          if (res.mode === 'text_only') {
                            setCleanupNotice(
                              t(
                                'Pitch copy ho gaya! Photo bhi jodne ke liye upar "WhatsApp Pitch Photo Attach Kit" mein photo upload karein.',
                                'पिच कॉपी हो गया! फ़ोटो जोड़ने के लिए ऊपर "व्हाट्सएप पिच फ़ोटो अटैच किट" में फ़ोटो अपलोड करें।'
                              )
                            );
                          } else if (res.mode === 'desktop_fallback') {
                            setCleanupNotice(
                              t(
                                `${res.photoCount} photo download ho gaye aur pitch copy ho gaya! WhatsApp chat mein attach karke bhej dein.`,
                                `${res.photoCount} फ़ोटो डाउनलोड हो गए और पिच कॉपी हो गया! WhatsApp में अटैच करके भेजें।`
                              )
                            );
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-200 hover:bg-gold-500/25 cursor-pointer whitespace-nowrap"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>{t('Photo + Pitch', 'फ़ोटो + पिच')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className={btnSecondaryClass}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>{t('Edit', 'संपादित')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQueueDecision(item, 'rejected')}
                      className={btnSecondaryClass}
                    >
                      <XCircle className="w-4 h-4 text-rose-400" />
                      <span>{t('Reject', 'अस्वीकृत')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingKey === `${item.kind}:${item.id}`}
                      onClick={() => void handleDeleteQueueItem(item)}
                      aria-label={t('Delete draft', 'ड्राफ्ट हटाएं')}
                      title={t('Delete draft', 'ड्राफ्ट हटाएं')}
                      className={btnDangerClass}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Connected 7-Agent Visual Workflow Board */}
      <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
        <div className="pb-4 border-b border-slate-800/80">
          <h3 className="text-base font-semibold text-slate-100">
            {t('Visual AI Agent Workflow Board', 'विज़ुअल AI एजेंट वर्कफ़्लो बोर्ड')}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {t(
              'Kisi bhi agent par click karke usse direct task dein.',
              'किसी भी एजेंट पर क्लिक करके उसे सीधा कार्य दें।'
            )}
          </p>
        </div>
        <div className="mt-4 flex flex-col lg:flex-row lg:items-center gap-2 overflow-x-auto pb-2">
          {SPECIALIST_AGENTS.map((agent, idx) => {
            const meta = agentInfo(agent.role);
            const st = agentStats[agent.role];
            return (
              <React.Fragment key={agent.role}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAgent(agent.role as Exclude<AgentRole, 'ai_manager'>);
                    setAgentPrompt('');
                    setAgentLeadId('');
                    setAgentError(null);
                    setAgentOutput(null);
                    setAgentUsage(null);
                  }}
                  className="lg:min-w-[144px] flex-1 text-left rounded-lg border border-slate-800 bg-obsidian/70 hover:border-gold-500/50 hover:bg-navy-900 p-3 transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-mono text-gold-400">{meta.stage}</div>
                  <div className="mt-1 text-xs font-semibold text-slate-100 leading-snug">{meta.name}</div>
                  <div className="mt-2 text-[11px] text-slate-400 font-mono tabular-nums">
                    {st
                      ? `${st.runs} ${t('Runs', 'रन')}${st.pending > 0 ? ` · ${st.pending} ${t('Pending', 'लंबित')}` : ''}`
                      : t('Ready', 'तैयार')}
                  </div>
                </button>
                {idx < SPECIALIST_AGENTS.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-gold-500/50 hidden lg:block shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 7 Specialist Agent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {SPECIALIST_AGENTS.map((agent) => {
          const meta = agentInfo(agent.role);
          const st = agentStats[agent.role];
          return (
            <div
              key={agent.role}
              className="bg-navy-950 border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-gold-400 font-mono">{meta.stage}</span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {st ? `${st.runs} ${t('Runs', 'रन')}` : t('Ready', 'तैयार')}
                  </span>
                </div>
                <h4 className="mt-1.5 text-base font-semibold text-slate-100">{meta.name}</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">{meta.responsibility}</p>

                <dl className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
                  <div>
                    <dt className="text-slate-500">{t('Input', 'इनपुट')}</dt>
                    <dd className="text-slate-200">{meta.expectedInput}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t('Output', 'आउटपुट')}</dt>
                    <dd className="text-slate-200">{meta.expectedOutput}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t('Approval Rule', 'अनुमोदन नियम')}</dt>
                    <dd className="text-slate-300">{meta.approvalPolicy}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <div className="text-xs text-slate-400">
                  {st ? (
                    <>
                      <StatusText status={st.lastStatus} />
                      {st.pending > 0 && ` · ${st.pending} ${t('Pending', 'लंबित')}`}
                    </>
                  ) : (
                    t('Ready', 'तैयार')
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAgent(agent.role as Exclude<AgentRole, 'ai_manager'>);
                    setAgentPrompt('');
                    setAgentLeadId('');
                    setAgentError(null);
                    setAgentOutput(null);
                    setAgentUsage(null);
                  }}
                  className={btnSecondaryClass}
                >
                  <span>{t('Agent Chalayein', 'एजेंट चलाएं')}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Execution & Cost History */}
      <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              {t('Agent Execution & Token History', 'एजेंट कार्य व टोकन इतिहास')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {t('Har AI run ka token usage aur estimated cost yahan record hota hai.', 'हर AI रन का टोकन उपयोग और अनुमानित खर्च यहाँ दर्ज होता है।')}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {data.agentRuns.length} {t('Records', 'रिकॉर्ड')}
          </span>
        </div>

        {data.agentRuns.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-400">
            {t('Abhi koi agent run nahi hua hai.', 'अभी कोई एजेंट रन नहीं हुआ है।')}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {data.agentRuns.slice(0, 12).map((run) => (
              <div key={run.id} className="px-5 py-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-slate-100">{agentInfo(run.agentRole).name}</span>
                  <span aria-hidden="true">·</span>
                  <StatusText status={run.executionStatus} />
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('Approval', 'अनुमोदन')}: <StatusText status={run.approvalStatus} />
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDateTime(run.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-200">{run.inputSummary}</p>
                {run.errorMessage ? (
                  <p className="text-xs text-rose-400">{run.errorMessage}</p>
                ) : (
                  <pre className="whitespace-pre-wrap text-xs text-slate-300 font-sans bg-obsidian border border-slate-800 rounded-lg p-3 max-h-40 overflow-y-auto">
                    {run.outputText}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Draft Modal */}
      <Modal
        open={Boolean(editItem)}
        title={t('AI Draft Edit Karein', 'AI ड्राफ्ट संपादित करें')}
        onClose={() => setEditItem(null)}
      >
        <form onSubmit={handleSaveQueueEdit} className="space-y-4">
          {editItem?.kind !== 'conversation' && (
            <Field label={t('Title', 'शीर्षक')} required>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className={inputClass}
              />
            </Field>
          )}
          <Field label={t('Draft Text', 'ड्राफ्ट टेक्स्ट')} required>
            <textarea
              rows={9}
              required
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditItem(null)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={savingEdit} className={btnPrimaryClass}>
              {savingEdit ? t('Save Ho Raha Hai...', 'सेव हो रहा है...') : t('Save Changes', 'बदलाव सेव करें')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Empty / Duplicate / Dummy Draft Cleanup Confirmation Modal */}
      <Modal
        open={cleanupModalOpen}
        title={t('Clear Empty / Old Drafts', 'खाली/पुराने ड्राफ्ट साफ़ करें')}
        subtitle={t(
          `${cleanupScan.emptyRunCount} Empty Run · ${cleanupScan.duplicateCount} Duplicate · ${cleanupScan.dummyCount} Dummy/Placeholder mile. Har duplicate group ka sabse naya draft safe rahega.`,
          `${cleanupScan.emptyRunCount} खाली रन · ${cleanupScan.duplicateCount} डुप्लीकेट · ${cleanupScan.dummyCount} डमी/प्लेसहोल्डर मिले। हर डुप्लीकेट ग्रुप का सबसे नया ड्राफ्ट सुरक्षित रहेगा।`
        )}
        onClose={() => !cleaningDrafts && setCleanupModalOpen(false)}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg bg-obsidian border border-slate-800 p-2.5 text-center">
              <div className="text-slate-400">{t('Reels/Campaigns', 'रील/कैंपेन')}</div>
              <div className="font-mono text-base font-semibold text-gold-300 mt-0.5">{cleanupScan.byKind.campaign}</div>
            </div>
            <div className="rounded-lg bg-obsidian border border-slate-800 p-2.5 text-center">
              <div className="text-slate-400">{t('WhatsApp Drafts', 'व्हाट्सएप ड्राफ्ट')}</div>
              <div className="font-mono text-base font-semibold text-gold-300 mt-0.5">{cleanupScan.byKind.conversation}</div>
            </div>
            <div className="rounded-lg bg-obsidian border border-slate-800 p-2.5 text-center">
              <div className="text-slate-400">{t('Agent Runs', 'एजेंट रन')}</div>
              <div className="font-mono text-base font-semibold text-gold-300 mt-0.5">{cleanupScan.byKind.agent_run}</div>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-obsidian">
            {cleanupScan.items.map((item) => (
              <div key={`${item.kind}-${item.id}`} className="px-3 py-2.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-100 truncate">{item.title}</span>
                  <span
                    className={`shrink-0 font-mono text-[10px] uppercase px-2 py-0.5 rounded border ${
                      item.reason === 'dummy'
                        ? 'border-rose-500/40 bg-rose-950/60 text-rose-200'
                        : 'border-amber-500/40 bg-amber-950/60 text-amber-200'
                    }`}
                  >
                    {item.reason}
                  </span>
                </div>
                <div className="text-slate-400">{item.detail}</div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={cleaningDrafts}
              onClick={() => setCleanupModalOpen(false)}
              className={btnSecondaryClass}
            >
              {t('Cancel', 'रद्द करें')}
            </button>
            <button
              type="button"
              disabled={cleaningDrafts || cleanupScan.items.length === 0}
              onClick={() => void handleConfirmCleanup()}
              className={btnDangerClass}
            >
              <Trash2 className="w-4 h-4" />
              <span>
                {cleaningDrafts
                  ? t('Hat raha hai...', 'हटाया जा रहा है...')
                  : t(
                      `Haan, ${cleanupScan.items.length} Drafts Delete Karein`,
                      `हाँ, ${cleanupScan.items.length} ड्राफ्ट हटाएं`
                    )}
              </span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Specialist Agent Runner Modal */}
      <Modal
        open={selectedAgent !== null}
        title={selectedAgent ? agentInfo(selectedAgent).name : ''}
        subtitle={selectedAgent ? agentInfo(selectedAgent).approvalPolicy : ''}
        onClose={() => setSelectedAgent(null)}
      >
        {selectedAgent && (
          <form onSubmit={handleRunSpecialist} className="space-y-4">
            <Field label={t('Lead Select Karein (Optional)', 'लीड चुनें (वैकल्पिक)')}>
              <select
                value={agentLeadId}
                onChange={(e) => setAgentLeadId(e.target.value)}
                className={inputClass}
              >
                <option value="">{t('Koi specific lead nahi', 'कोई विशेष लीड नहीं')}</option>
                {data.leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.shopName} — {l.city || t('City Nahi', 'शहर नहीं')} ({l.contactNumber})
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t('Kaam / Input Details', 'कार्य / विवरण')} required>
              <textarea
                rows={4}
                required
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder={t(
                  `${agentInfo(selectedAgent).name} ko kya kaam dena hai likhein...`,
                  `${agentInfo(selectedAgent).name} को क्या कार्य देना है लिखें...`
                )}
                className={inputClass}
              />
            </Field>

            {agentError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
                {agentError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedAgent(null)} className={btnSecondaryClass}>
                {t('Band Karein', 'बंद करें')}
              </button>
              <button type="submit" disabled={runningAgent || !agentPrompt.trim()} className={btnPrimaryClass}>
                <Play className="w-4 h-4" />
                <span>{runningAgent ? t('Chal Raha Hai...', 'चल रहा है...') : t('Output Banayein', 'आउटपुट बनाएं')}</span>
              </button>
            </div>

            {agentOutput && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span>{t('Generated Output (Approval Pending)', 'तैयार आउटपुट (अनुमोदन लंबित)')}</span>
                  {agentUsage && (
                    <span className="font-mono tabular-nums text-gold-300">
                      {agentUsage.totalTokens} tok · ₹{agentUsage.estimatedCostInr.toFixed(4)}
                    </span>
                  )}
                </div>
                <pre className="whitespace-pre-wrap text-sm text-slate-200 font-sans bg-obsidian border border-slate-800 rounded-lg p-4 max-h-80 overflow-y-auto">
                  {agentOutput}
                </pre>
              </div>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}
