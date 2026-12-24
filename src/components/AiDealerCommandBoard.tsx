import React, { useMemo, useState } from 'react';
import {
  Cpu,
  MapPin,
  Users,
  Film,
  Handshake,
  ShieldAlert,
  Lock,
  ShieldCheck,
  UserCheck,
  Zap,
  ArrowUpRight,
  Filter,
  AlertTriangle,
} from 'lucide-react';
import type { AgentRole, DealerDataset, LeadRecord, NavSection } from '../types';
import { useLanguage } from '../lib/i18n';
import { DAILY_OUTBOUND_CAP, countOutboundDraftsToday } from '../lib/acquisitionPipeline';

export interface HubBatchFilter {
  state: string;
  city: string;
  hubTag: string;
  matchedLeads: LeadRecord[];
}

interface AiDealerCommandBoardProps {
  data: DealerDataset;
  pendingApprovalCount: number;
  expiringTrialCount: number;
  runningBatch: boolean;
  onRunBatch: (filter: HubBatchFilter) => void;
  onSelectAgent: (role: Exclude<AgentRole, 'ai_manager'>) => void;
  onNavigate?: (section: NavSection) => void;
}

const HUB_TAG_OPTIONS = [
  { id: 'all', label: 'All Hubs', labelHi: 'सभी हब' },
  { id: 'student_college', label: 'Student / College Hub', labelHi: 'स्टूडेंट / कॉलेज हब' },
  { id: 'repair_market', label: 'Repair Market', labelHi: 'रिपेयर मार्केट' },
  { id: 'main_bazaar', label: 'Main Bazaar / Retail', labelHi: 'मेन बाज़ार / रिटेल' },
  { id: 'wholesale', label: 'Wholesale / Hub', labelHi: 'होलसेल मार्केट' },
];

const DEFAULT_STATES = [
  'UP',
  'Bihar',
  'MP',
  'Delhi',
  'Maharashtra',
  'Rajasthan',
  'Karnataka',
  'Gujarat',
  'Haryana',
];

function extractState(lead: LeadRecord): string {
  const noteMatch = lead.notes.match(/\[State:\s*([^\]]+)\]/i);
  if (noteMatch?.[1]) return noteMatch[1].trim();
  const cityParts = lead.city.split(',').map((s) => s.trim()).filter(Boolean);
  if (cityParts.length >= 2) return cityParts[cityParts.length - 1];
  return '';
}

function extractCity(lead: LeadRecord): string {
  const cityParts = lead.city.split(',').map((s) => s.trim()).filter(Boolean);
  return cityParts[0] || '';
}

function detectHubTags(lead: LeadRecord): string[] {
  const hay = `${lead.shopCategory} ${lead.area} ${lead.notes} ${lead.leadSource}`.toLowerCase();
  const tags: string[] = [];
  if (/(student|college|university|campus|coaching|hostel)/.test(hay)) {
    tags.push('student_college');
  }
  if (lead.repairingAvailable || /(repair|service|chip|display|combo)/.test(hay)) {
    tags.push('repair_market');
  }
  if (lead.mobileSellingAvailable || /(bazaar|market|retail|showroom|chowk|main)/.test(hay)) {
    tags.push('main_bazaar');
  }
  if (/(wholesale|distributor|bulk|hub|plaza|mall)/.test(hay)) {
    tags.push('wholesale');
  }
  return tags;
}

function getTrialDayElapsed(startDate: string): number {
  if (!startDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diff);
}

export function AiDealerCommandBoard({
  data,
  pendingApprovalCount,
  expiringTrialCount,
  runningBatch,
  onRunBatch,
  onSelectAgent,
  onNavigate,
}: AiDealerCommandBoardProps) {
  const { lang, t } = useLanguage();
  const [stateFilter, setStateFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [hubTagFilter, setHubTagFilter] = useState('all');
  const [emptyBatchGuard, setEmptyBatchGuard] = useState(false);

  const productName = data.productSettings.productName?.trim() || 'Laxmi Mobile Shop APK';
  const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];
  const hasHttpsApk = Boolean(activeApk?.downloadUrl && /^https:\/\//i.test(activeApk.downloadUrl.trim()));
  const outboundToday = useMemo(
    () => countOutboundDraftsToday(data.conversations),
    [data.conversations]
  );

  const availableStates = useMemo(() => {
    const found = new Set<string>(DEFAULT_STATES);
    for (const l of data.leads) {
      const s = extractState(l);
      if (s) found.add(s);
    }
    return Array.from(found).sort();
  }, [data.leads]);

  const availableCities = useMemo(() => {
    const found = new Set<string>();
    for (const l of data.leads) {
      if (stateFilter !== 'all') {
        const s = extractState(l);
        if (s.toLowerCase() !== stateFilter.toLowerCase()) continue;
      }
      const c = extractCity(l);
      if (c) found.add(c);
    }
    return Array.from(found).sort();
  }, [data.leads, stateFilter]);

  const matchedLeads = useMemo(() => {
    return data.leads.filter((l) => {
      if (l.followUpStatus === 'lost' || l.followUpStatus === 'do_not_contact') return false;
      if (stateFilter !== 'all') {
        const s = extractState(l);
        const cityMatch = l.city.toLowerCase().includes(stateFilter.toLowerCase());
        const noteMatch = l.notes.toLowerCase().includes(stateFilter.toLowerCase());
        if (s.toLowerCase() !== stateFilter.toLowerCase() && !cityMatch && !noteMatch) return false;
      }
      if (cityFilter !== 'all') {
        if (extractCity(l).toLowerCase() !== cityFilter.toLowerCase()) return false;
      }
      if (hubTagFilter !== 'all') {
        if (!detectHubTags(l).includes(hubTagFilter)) return false;
      }
      return true;
    });
  }, [data.leads, stateFilter, cityFilter, hubTagFilter]);

  // Real metrics per spoke cluster
  const clusterMetrics = useMemo(() => {
    const uniquePhones = new Set(data.leads.map((l) => l.normalizedContact)).size;
    const repairPlusSales = data.leads.filter(
      (l) => l.repairingAvailable && l.mobileSellingAvailable
    ).length;
    const csvImported = data.leads.filter((l) =>
      /(csv|website|import|public)/i.test(l.leadSource)
    ).length;
    const unscoredMatched = matchedLeads.filter((l) => l.leadScore === 0).length;
    const statusNew = data.leads.filter((l) => l.followUpStatus === 'new').length;
    const statusQual = data.leads.filter(
      (l) => l.followUpStatus === 'qualified' || l.followUpStatus === 'interested'
    ).length;
    const statusDemo = data.leads.filter(
      (l) => l.followUpStatus === 'demo_sent' || l.followUpStatus === 'trial_active'
    ).length;
    const statusConverted = data.leads.filter((l) => l.followUpStatus === 'converted').length;

    const pendingDrafts =
      data.campaigns.filter((c) => c.approvalStatus === 'pending_approval' || c.approvalStatus === 'draft').length;
    const reelDrafts = data.campaigns.filter((c) => c.contentType === 'instagram_reel').length;
    const pitchDrafts = data.conversations.filter((c) => c.direction === 'outbound_draft').length;
    const pendingUtr = data.payments.filter((p) => p.verificationStatus === 'pending').length;
    const openTickets = data.supportTickets.filter((tk) => tk.status === 'open').length;

    // Day 1 / 5 / 8 / 10 lifecycle buckets from active trials
    let d1 = 0;
    let d5 = 0;
    let d8 = 0;
    let d10 = 0;
    for (const tr of data.trials) {
      if (tr.trialStatus === 'converted') continue;
      const day = getTrialDayElapsed(tr.startDate);
      if (day <= 2) d1++;
      else if (day <= 6) d5++;
      else if (day <= 9) d8++;
      else d10++;
    }

    return {
      uniquePhones,
      repairPlusSales,
      csvImported,
      unscoredMatched,
      statusNew,
      statusQual,
      statusDemo,
      statusConverted,
      pendingDrafts,
      reelDrafts,
      pitchDrafts,
      pendingUtr,
      openTickets,
      d1,
      d5,
      d8,
      d10,
      activeTrials: data.trials.filter((tr) => tr.trialStatus === 'active' || tr.trialStatus === 'expiring_soon').length,
      hubCoveredCount: new Set(data.leads.map((l) => extractCity(l)).filter(Boolean)).size,
    };
  }, [data, matchedLeads]);

  const hubLabel =
    HUB_TAG_OPTIONS.find((o) => o.id === hubTagFilter)?.[lang === 'hindi' ? 'labelHi' : 'label'] ??
    'All Hubs';

  return (
    <section className="rounded-2xl border border-gold-500/30 bg-[#050c1a] overflow-hidden shadow-xl">
      {/* Board Header */}
      <div className="px-5 py-4 border-b border-slate-800/90 bg-navy-950/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-gold-400 animate-pulse" />
            <h2 className="font-display text-lg font-semibold text-slate-50">
              {t('Hub-and-Spoke AI Dealer Command Board', 'हब-एंड-स्पोक AI डीलर कमांड बोर्ड')}
            </h2>
            <span className="text-[11px] font-mono text-gold-300 border border-gold-500/30 bg-gold-500/10 rounded px-2 py-0.5">
              {t('5 Role Clusters · 1 Backend', '5 रोल क्लस्टर · 1 बैकएंड')}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {t(
              `Central AI Manager + 5 role-based specialist clusters (not 25 separate servers) strictly focused on ${productName}.`,
              `सेंट्रल AI मैनेजर + 5 रोल-आधारित विशेषज्ञ क्लस्टर (25 अलग सर्वर नहीं), केवल ${productName} के लिए।`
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
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-950/50 text-sky-200 px-2.5 py-1 font-mono tabular-nums">
            {t(`Daily Cap: ${outboundToday}/${DAILY_OUTBOUND_CAP}`, `दैनिक सीमा: ${outboundToday}/${DAILY_OUTBOUND_CAP}`)}
          </span>
        </div>
      </div>

      {/* Hub-and-Spoke Visual Map */}
      <div className="relative p-5 lg:p-6">
        {/* Subtle radial hub background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(217,154,38,0.10)_0%,rgba(5,12,26,0)_62%)]"
        />

        {/* Desktop Connector Lines SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 420"
          preserveAspectRatio="none"
          className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full opacity-45"
        >
          <defs>
            <linearGradient id="hubSpoke" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d99a26" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#f0b94b" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#d99a26" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <line x1="500" y1="210" x2="170" y2="90" stroke="url(#hubSpoke)" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1="500" y1="210" x2="830" y2="90" stroke="url(#hubSpoke)" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1="500" y1="210" x2="170" y2="330" stroke="url(#hubSpoke)" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1="500" y1="210" x2="500" y2="355" stroke="url(#hubSpoke)" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1="500" y1="210" x2="830" y2="330" stroke="url(#hubSpoke)" strokeWidth="1.5" strokeDasharray="5 5" />
        </svg>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* Cluster 1: Market & Hub Research (Top Left) */}
          <div className="rounded-xl border border-slate-800/90 bg-navy-950/92 hover:border-gold-500/45 transition-colors p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                  <MapPin className="w-4 h-4 text-gold-400" />
                  {t('Market & Hub Research', 'मार्केट और हब रिसर्च')}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {clusterMetrics.hubCoveredCount} {t('Cities', 'शहर')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t(
                  'City, Area & Hub tags (Student / College / Repair Market) + CSV / Authorized import.',
                  'शहर, एरिया और हब टैग (स्टूडेंट / कॉलेज / रिपेयर मार्केट) + CSV / अधिकृत इम्पोर्ट।'
                )}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono text-slate-300">
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  {t('CSV / Web', 'CSV / वेब')}: {clusterMetrics.csvImported}
                </span>
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  {t('Matched', 'फ़िल्टर लीड')}: {matchedLeads.length}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectAgent('market_research')}
                className="text-xs font-medium text-gold-300 hover:text-gold-200 cursor-pointer"
              >
                {t('Run Research Agent', 'रिसर्च एजेंट चलाएं')}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('leads')}
                  className="text-[11px] text-slate-400 hover:text-slate-100 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  {t('CRM', 'CRM')} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* CENTER HUB: Central AI Dealer Manager Hub */}
          <div className="rounded-2xl border-2 border-gold-500/60 bg-gradient-to-b from-[#132544] to-[#081224] p-5 flex flex-col justify-between text-center shadow-[0_0_40px_rgba(217,154,38,0.16)] lg:row-span-1">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-gold-500/15 border border-gold-400/50 flex items-center justify-center mx-auto">
                <Cpu className="w-6 h-6 text-gold-300" />
              </div>
              <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-gold-400">
                {t('Central Hub Node', 'सेंट्रल हब नोड')}
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                {t('Central AI Dealer Manager', 'सेंट्रल AI डीलर मैनेजर')}
              </h3>
              <p className="text-[11px] text-slate-300 truncate">{productName}</p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-obsidian/80 border border-slate-800 py-2 px-1">
                <div className="font-mono text-lg font-semibold text-slate-50 tabular-nums">
                  {data.leads.length}
                </div>
                <div className="text-[10px] text-slate-400">{t('Active Leads', 'कुल लीड')}</div>
              </div>
              <div className="rounded-lg bg-obsidian/80 border border-gold-500/35 py-2 px-1">
                <div className="font-mono text-lg font-semibold text-gold-300 tabular-nums">
                  {pendingApprovalCount}
                </div>
                <div className="text-[10px] text-slate-400">{t('Approvals', 'लंबित मंजूरी')}</div>
              </div>
              <div className="rounded-lg bg-obsidian/80 border border-rose-500/35 py-2 px-1">
                <div className="font-mono text-lg font-semibold text-rose-400 tabular-nums">
                  {expiringTrialCount}
                </div>
                <div className="text-[10px] text-slate-400">{t('Expiring', 'जल्द समाप्त')}</div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-gold-500/20 flex items-center justify-center gap-1.5 text-[10px] text-sky-300 font-medium">
              <UserCheck className="w-3.5 h-3.5" />
              <span>{t('Human Approval Gate Active', 'ह्यूमन अप्रूवल गेट सक्रिय')}</span>
            </div>
          </div>

          {/* Cluster 2: Lead & Scoring (Top Right) */}
          <div className="rounded-xl border border-slate-800/90 bg-navy-950/92 hover:border-gold-500/45 transition-colors p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                  <Users className="w-4 h-4 text-gold-400" />
                  {t('Lead & Scoring', 'लीड और स्कोरिंग')}
                </span>
                <span className="text-[11px] font-mono text-emerald-300">
                  {clusterMetrics.uniquePhones} {t('Unique', 'यूनिक')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t(
                  `Phone dedup active · Repair+Sales priority: ${clusterMetrics.repairPlusSales} shops.`,
                  `फ़ोन डीडुप सक्रिय · रिपेयर+सेल प्राथमिकता: ${clusterMetrics.repairPlusSales} दुकानें।`
                )}
              </p>
              <div className="grid grid-cols-4 gap-1 text-center pt-1 font-mono text-[10px]">
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-slate-100 font-semibold">{clusterMetrics.statusNew}</div>
                  <div className="text-slate-400">{t('New', 'नई')}</div>
                </div>
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-gold-300 font-semibold">{clusterMetrics.statusQual}</div>
                  <div className="text-slate-400">{t('Qual', 'योग्य')}</div>
                </div>
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-sky-300 font-semibold">{clusterMetrics.statusDemo}</div>
                  <div className="text-slate-400">{t('Demo', 'डेमो')}</div>
                </div>
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-emerald-300 font-semibold">{clusterMetrics.statusConverted}</div>
                  <div className="text-slate-400">{t('Paid', 'पेड')}</div>
                </div>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectAgent('lead_scoring')}
                className="text-xs font-medium text-gold-300 hover:text-gold-200 cursor-pointer"
              >
                {t('Score Leads', 'लीड स्कोर करें')}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('leads')}
                  className="text-[11px] text-slate-400 hover:text-slate-100 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  {t('Pipeline', 'पाइपलाइन')} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Cluster 3: Marketing & Reels (Bottom Left) */}
          <div className="rounded-xl border border-slate-800/90 bg-navy-950/92 hover:border-gold-500/45 transition-colors p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                  <Film className="w-4 h-4 text-gold-400" />
                  {t('Marketing & Reels', 'मार्केटिंग और रील्स')}
                </span>
                <span className="text-[11px] font-mono text-amber-300">
                  {clusterMetrics.reelDrafts} {t('Reels', 'रील्स')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t(
                  '40s step-by-step storyboard preview + human Approval Queue before posting.',
                  'पोस्ट करने से पहले 40s स्टेप-बाय-स्टेप रील प्रीव्यू + अनुमोदन कतार।'
                )}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono text-slate-300">
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  {t('Drafts Pending', 'लंबित ड्राफ्ट')}: {clusterMetrics.pendingDrafts}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectAgent('marketing_content')}
                className="text-xs font-medium text-gold-300 hover:text-gold-200 cursor-pointer"
              >
                {t('Draft Reel / Ad', 'रील / विज्ञापन बनाएं')}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('marketing')}
                  className="text-[11px] text-slate-400 hover:text-slate-100 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  {t('Storyboard', 'स्टोरीबोर्ड')} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Cluster 4: Sales & Demo (Bottom Center) */}
          <div className="rounded-xl border border-slate-800/90 bg-navy-950/92 hover:border-gold-500/45 transition-colors p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                  <Handshake className="w-4 h-4 text-gold-400" />
                  {t('Sales & Demo', 'सेल्स और डेमो')}
                </span>
                {hasHttpsApk ? (
                  <span className="text-[11px] font-mono text-emerald-300">
                    v{activeApk.version}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-rose-500/50 bg-rose-950/70 text-rose-200">
                    <AlertTriangle className="w-3 h-3 text-rose-400" />
                    {t('HTTPS APK Missing', 'HTTPS APK लिंक बाकी')}
                  </span>
                )}
              </div>
              {!hasHttpsApk && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-2.5 py-2 text-[11px] text-amber-100 flex items-center justify-between gap-2">
                  <span>
                    {t(
                      'Warning: HTTPS Demo APK link set nahi hai.',
                      'चेतावनी: HTTPS डेमो APK लिंक अभी सेट नहीं है।'
                    )}
                  </span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('demo_apk')}
                      className="font-semibold text-amber-300 hover:text-amber-100 underline shrink-0 cursor-pointer"
                    >
                      {t('Set APK', 'APK जोड़ें')}
                    </button>
                  )}
                </div>
              )}
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t(
                  'Feature-mapped pitches & 10-Day Free Trial APK link distribution.',
                  'फीचर-मैप्ड सेल्स पिच और 10-दिन फ्री ट्रायल APK लिंक वितरण।'
                )}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono text-slate-300">
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  {t('Pitch Drafts', 'पिच ड्राफ्ट')}: {clusterMetrics.pitchDrafts}
                </span>
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  {t('APK Sent', 'APK भेजा')}: {data.apkDistributions.length}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectAgent('sales_assistant')}
                className="text-xs font-medium text-gold-300 hover:text-gold-200 cursor-pointer"
              >
                {t('Draft Pitch', 'पिच ड्राफ्ट करें')}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('demo_apk')}
                  className="text-[11px] text-slate-400 hover:text-slate-100 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  {t('Demo APK', 'डेमो APK')} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Cluster 5: Trial, UPI & Support (Bottom Right) */}
          <div className="rounded-xl border border-slate-800/90 bg-navy-950/92 hover:border-gold-500/45 transition-colors p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                  <ShieldAlert className="w-4 h-4 text-gold-400" />
                  {t('Trial, UPI & Support', 'ट्रायल, UPI और सपोर्ट')}
                </span>
                <span className="text-[11px] font-mono text-rose-300">
                  {clusterMetrics.activeTrials} {t('Active', 'सक्रिय')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t(
                  'Day 1 / 5 / 8 / 10 reminders, manual UTR verification & support tickets.',
                  'दिन 1 / 5 / 8 / 10 रिमाइंडर, मैनुअल UTR जांच और सपोर्ट टिकट।'
                )}
              </p>
              <div className="grid grid-cols-4 gap-1 text-center pt-1 font-mono text-[10px]">
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-slate-200 font-semibold">{clusterMetrics.d1}</div>
                  <div className="text-slate-500">D1</div>
                </div>
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-sky-300 font-semibold">{clusterMetrics.d5}</div>
                  <div className="text-slate-500">D5</div>
                </div>
                <div className="rounded bg-obsidian border border-slate-800 py-1">
                  <div className="text-amber-300 font-semibold">{clusterMetrics.d8}</div>
                  <div className="text-slate-500">D8</div>
                </div>
                <div className="rounded bg-obsidian border border-rose-500/30 py-1">
                  <div className="text-rose-400 font-semibold">{clusterMetrics.d10}</div>
                  <div className="text-slate-500">D10</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-300">
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  UTR: {clusterMetrics.pendingUtr}
                </span>
                <span className="px-2 py-0.5 rounded bg-obsidian border border-slate-800">
                  {t('Tickets', 'टिकट')}: {clusterMetrics.openTickets}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectAgent('trial_renewal')}
                className="text-xs font-medium text-gold-300 hover:text-gold-200 cursor-pointer"
              >
                {t('Trial Reminder', 'ट्रायल रिमाइंडर')}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('subscriptions')}
                  className="text-[11px] text-slate-400 hover:text-slate-100 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  {t('UPI Check', 'UPI जांच')} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hub Filter & One-Click Batch Run Bar */}
      <div className="px-5 py-4 border-t border-slate-800/90 bg-navy-950/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <Filter className="w-4 h-4 text-gold-400" />
            <span>{t('Hub Filter & One-Click Batch Run', 'हब फ़िल्टर और वन-क्लिक बैच रन')}</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {matchedLeads.length} {t('Leads Match', 'लीड मिली')} · {clusterMetrics.unscoredMatched}{' '}
            {t('Unscored', 'बिना स्कोर')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setCityFilter('all');
            }}
            className="rounded-lg bg-obsidian border border-slate-700/90 text-slate-100 text-xs px-3 py-2.5 focus:outline-none focus:border-gold-500"
          >
            <option value="all">{t('All States (Sabhi Rajya)', 'सभी राज्य')}</option>
            {availableStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-lg bg-obsidian border border-slate-700/90 text-slate-100 text-xs px-3 py-2.5 focus:outline-none focus:border-gold-500"
          >
            <option value="all">{t('All Cities (Sabhi Shehar)', 'सभी शहर')}</option>
            {availableCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={hubTagFilter}
            onChange={(e) => setHubTagFilter(e.target.value)}
            className="rounded-lg bg-obsidian border border-slate-700/90 text-slate-100 text-xs px-3 py-2.5 focus:outline-none focus:border-gold-500"
          >
            {HUB_TAG_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {lang === 'hindi' ? opt.labelHi : opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={runningBatch}
            onClick={() => {
              if (matchedLeads.length === 0 && expiringTrialCount === 0) {
                setEmptyBatchGuard(true);
                return;
              }
              setEmptyBatchGuard(false);
              onRunBatch({
                state: stateFilter === 'all' ? '' : stateFilter,
                city: cityFilter === 'all' ? '' : cityFilter,
                hubTag: hubTagFilter === 'all' ? '' : hubLabel,
                matchedLeads,
              });
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold-500 hover:bg-gold-400 text-navy-950 font-semibold text-xs px-4 py-2.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Zap className="w-4 h-4" />
            <span>
              {runningBatch
                ? t('Batch Run Ho Raha...', 'बैच रन हो रहा...')
                : t('Batch Run Hub Plan', 'बैच रन हब प्लान')}
            </span>
          </button>
        </div>

        {(emptyBatchGuard || (data.leads.length === 0 && expiringTrialCount === 0)) && (
          <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <span className="inline-flex items-start gap-2 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              {t(
                'Pehle CRM mein kam se kam 1 asli dukan ki CSV dalein',
                'पहले CRM में कम से कम 1 असली दुकान की CSV डालें'
              )}
            </span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('leads')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-3 py-1.5 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>{t('CRM Mein CSV Import Karein', 'CRM में CSV इम्पोर्ट करें')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <p className="text-[11px] text-slate-400">
          {t(
            'Ek click mein selected hub ki up to 5 leads ke liye score + shop pitch + hub-tailored Reel script Approval Queue mein banti hai (bhejne se pehle admin approval lazmi).',
            'एक क्लिक में चुने गए हब की अधिकतम 5 लीड्स के लिए स्कोर + शॉप पिच + हब-आधारित रील स्क्रिप्ट अनुमोदन कतार में बनती है (भेजने से पहले एडमिन मंजूरी जरूरी)।'
          )}
        </p>
      </div>
    </section>
  );
}
