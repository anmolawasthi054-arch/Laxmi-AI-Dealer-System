import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ArrowUpRight, RefreshCw, ArrowRight, Zap } from 'lucide-react';
import type { DealerDataset, NavSection } from '../../types';
import { formatCurrencyINR, formatDateTime } from '../../lib/utils';
import { useLanguage } from '../../lib/i18n';
import { SafetyStatusStrip } from '../ui/LaxmiEmblem';
import { FeatureSlideShowcase } from '../FeatureSlideShowcase';
import { StatusText, btnSecondaryClass, btnPrimaryClass } from '../ui/Shared';
import { AI_NEXUS_DARK_BG } from '../../lib/showcaseData';

interface DashboardViewProps {
  data: DealerDataset;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({ data, loading, onRefresh, onNavigate }: DashboardViewProps) {
  const { t } = useLanguage();

  const stats = useMemo(() => {
    const leads = data.leads;
    const totalLeads = leads.length;
    const newLeads = leads.filter((l) => l.followUpStatus === 'new').length;
    const qualifiedLeads = leads.filter((l) => l.followUpStatus === 'qualified').length;
    const interestedLeads = leads.filter((l) => l.followUpStatus === 'interested').length;
    const unscoredLeads = leads.filter((l) => l.leadScore === 0).length;
    const demoApkSent = new Set([
      ...leads.filter((l) => l.followUpStatus === 'demo_sent').map((l) => l.id),
      ...data.apkDistributions.map((d) => d.recipientId || d.recipientName),
    ]).size;

    const activeTrials = data.trials.filter((tItem) => tItem.trialStatus === 'active').length;
    const trialExpiring = data.trials.filter((tItem) => tItem.trialStatus === 'expiring_soon').length;

    const paidCustomers = data.subscriptions.filter((s) => s.renewalStatus === 'active').length;
    const expiredSubscriptions = data.subscriptions.filter((s) => s.renewalStatus === 'expired').length;
    const renewalPending = data.subscriptions.filter((s) => s.renewalStatus === 'renewal_pending').length;

    const verifiedRevenue = data.payments
      .filter((p) => p.verificationStatus === 'verified')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const pendingCampaigns = data.campaigns.filter((c) => c.approvalStatus === 'pending_approval').length;
    const pendingSales = data.conversations.filter((c) => c.approvalStatus === 'pending_approval').length;
    const pendingAgentRuns = data.agentRuns.filter((r) => r.approvalStatus === 'pending').length;
    const pendingPayments = data.payments.filter((p) => p.verificationStatus === 'pending').length;
    const openTickets = data.supportTickets.filter((tk) => tk.status === 'open').length;

    const pendingApprovals = pendingCampaigns + pendingSales + pendingAgentRuns + pendingPayments;

    return {
      totalLeads,
      newLeads,
      qualifiedLeads,
      interestedLeads,
      unscoredLeads,
      demoApkSent,
      activeTrials,
      trialExpiring,
      paidCustomers,
      expiredSubscriptions,
      renewalPending,
      verifiedRevenue,
      pendingCampaigns,
      pendingSales,
      pendingAgentRuns,
      pendingPayments,
      openTickets,
      pendingApprovals,
    };
  }, [data]);

  const funnelData = useMemo(
    () => [
      { stage: t('Total Leads', 'कुल लीड'), count: stats.totalLeads },
      { stage: t('Qualified', 'योग्य लीड'), count: stats.qualifiedLeads },
      { stage: t('Interested', 'इच्छुक'), count: stats.interestedLeads },
      { stage: t('Demo Sent', 'डेमो भेजा'), count: stats.demoApkSent },
      { stage: t('10-Day Trial', '10-दिन ट्रायल'), count: stats.activeTrials + stats.trialExpiring },
      { stage: t('Paid', 'पेड ग्राहक'), count: stats.paidCustomers },
    ],
    [stats, t]
  );

  const kpis: Array<{ label: string; value: string | number; target: NavSection; accent?: boolean }> = [
    { label: t('Total Leads', 'कुल लीड'), value: stats.totalLeads, target: 'leads' },
    { label: t('New Leads', 'नई लीड'), value: stats.newLeads, target: 'leads' },
    { label: t('Qualified Leads', 'योग्य लीड'), value: stats.qualifiedLeads, target: 'leads' },
    { label: t('Interested Leads', 'इच्छुक लीड'), value: stats.interestedLeads, target: 'leads' },
    { label: t('Demo APK Sent', 'डेमो APK भेजा'), value: stats.demoApkSent, target: 'demo_apk' },
    { label: t('Active Trials', 'सक्रिय ट्रायल'), value: stats.activeTrials, target: 'trials' },
    { label: t('Trial Expiring', 'समाप्त होने वाले ट्रायल'), value: stats.trialExpiring, target: 'trials' },
    { label: t('Paid Customers', 'पेड ग्राहक'), value: stats.paidCustomers, target: 'subscriptions' },
    { label: t('Expired Plans', 'समाप्त प्लान'), value: stats.expiredSubscriptions, target: 'subscriptions' },
    { label: t('Renewal Pending', 'रिन्यूअल लंबित'), value: stats.renewalPending, target: 'subscriptions' },
    {
      label: t('Total Verified Revenue', 'कुल सत्यापित आय'),
      value: formatCurrencyINR(stats.verifiedRevenue),
      target: 'subscriptions',
      accent: true,
    },
  ];

  const hasVerifiedProductFacts = Boolean(
    data.productSettings.verifiedFeatures.trim() && data.productSettings.verifiedPricing.trim()
  );
  const hasApk = data.demoApks.length > 0;
  const hasLeads = data.leads.length > 0;

  const dailyActions: Array<{
    title: string;
    detail: string;
    count: number;
    target: NavSection;
    cta: string;
  }> = [
    {
      title: t('Unscored Leads', 'बिना स्कोर की लीड'),
      detail: t('Score aur pitch ke liye ready', 'स्कोर और पिच के लिए तैयार'),
      count: stats.unscoredLeads,
      target: 'ai_manager',
      cta: t('Pipeline Chalayein', 'पाइपलाइन चलाएं'),
    },
    {
      title: t('Trial Expiring', 'जल्द समाप्त ट्रायल'),
      detail: t('10-day APK trial follow-up', '10-दिन ट्रायल फॉलो-अप'),
      count: stats.trialExpiring,
      target: 'trials',
      cta: t('Reminder Banayein', 'रिमाइंडर बनाएं'),
    },
    {
      title: t('Pending UPI Payments', 'लंबित UPI भुगतान'),
      detail: t('Manual UTR check zaroori', 'मैनुअल UTR जांच जरूरी'),
      count: stats.pendingPayments,
      target: 'subscriptions',
      cta: t('Verify Karein', 'सत्यापित करें'),
    },
    {
      title: t('Open Support Tickets', 'खुले सपोर्ट टिकट'),
      detail: t('Customer madad baaki', 'ग्राहक सहायता बाकी'),
      count: stats.openTickets,
      target: 'support',
      cta: t('Dekhein', 'देखें'),
    },
  ];

  const setupSteps = [
    {
      step: '1',
      done: hasVerifiedProductFacts,
      title: t('Product Sheet Bharein', 'प्रोडक्ट शीट भरें'),
      note: t('Verified features aur price save karein', 'सत्यापित फीचर्स और कीमत सेव करें'),
      target: 'sales' as NavSection,
    },
    {
      step: '2',
      done: hasLeads,
      title: t('Asli Leads Jodein', 'असली लीड जोड़ें'),
      note: t('Manual ya CSV import se', 'मैनुअल या CSV से'),
      target: 'leads' as NavSection,
    },
    {
      step: '3',
      done: hasApk,
      title: t('Demo APK Link Dalein', 'डेमो APK लिंक डालें'),
      note: t('HTTPS URL register karein', 'HTTPS URL दर्ज करें'),
      target: 'demo_apk' as NavSection,
    },
    {
      step: '4',
      done: data.agentRuns.length > 0,
      title: t('AI Pipeline Chalayein', 'AI पाइपलाइन चलाएं'),
      note: t('Auto score, pitches aur reel script', 'ऑटो स्कोर, पिच और रील स्क्रिप्ट'),
      target: 'ai_manager' as NavSection,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Seamless Dark-Navy & Gold Hero Band */}
      <section className="relative overflow-hidden border-b border-slate-800/90 pb-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-full lg:w-1/2 opacity-40 lg:opacity-65"
        >
          <img
            src={AI_NEXUS_DARK_BG}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center select-none"
            style={{
              maskImage: 'linear-gradient(to left, black 35%, transparent 98%)',
              WebkitMaskImage: 'linear-gradient(to left, black 35%, transparent 98%)',
            }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/85 to-transparent"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="max-w-2xl space-y-3">
            <SafetyStatusStrip compact />
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50 text-balance">
              {t('Laxmi AI Dealer Command Center', 'लक्ष्मी AI डीलर कमांड सेंटर')}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              {t(
                `${data.productSettings.productName || 'Laxmi Mobile Shop APK'} ka live sales data seedha Cloud Firestore se. Revenue mein sirf admin-verified UPI payments count hote hain.`,
                `${data.productSettings.productName || 'लक्ष्मी मोबाइल शॉप APK'} का लाइव सेल्स डेटा सीधे Cloud Firestore से। आय में केवल एडमिन द्वारा सत्यापित UPI भुगतान शामिल होते हैं।`
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button type="button" onClick={onRefresh} disabled={loading} className={btnSecondaryClass}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{t('Refresh', 'रिफ्रेश')}</span>
            </button>
            <button type="button" onClick={() => onNavigate('ai_manager')} className={btnPrimaryClass}>
              <Zap className="w-4 h-4" />
              <span>{t('Run AI Pipeline', 'AI पाइपलाइन चलाएं')}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Animated Feature Slideshow Showcase (AI-Generated App Feature Visuals) */}
      <FeatureSlideShowcase
        compact
        ctaLabel={t('Reels & Ads Studio Kholein', 'रील्स और विज्ञापन स्टूडियो खोलें')}
        onCta={() => onNavigate('marketing')}
      />

      {/* Simple Shop-Owner Setup Guide */}
      <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              {t('Shuruat Kaise Karein', 'शुरुआत कैसे करें')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {t(
                '4 aasaan steps mein poora Laxmi AI Dealer sales system chalu karein.',
                '4 आसान चरणों में पूरा लक्ष्मी AI डीलर सेल्स सिस्टम चालू करें।'
              )}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-gold-400">
            {setupSteps.filter((s) => s.done).length}/4 {t('Completed', 'पूर्ण')}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
          {setupSteps.map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => onNavigate(s.target)}
              className={`text-left rounded-lg border px-3.5 py-3 transition-colors cursor-pointer ${
                s.done
                  ? 'bg-emerald-950/25 border-emerald-500/30 hover:border-emerald-400/60'
                  : 'bg-obsidian/60 border-slate-800 hover:border-gold-500/45'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-gold-400">
                  {t(`Step ${s.step}`, `चरण ${s.step}`)}
                </span>
                <span className={s.done ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
                  {s.done ? t('Completed', 'पूर्ण') : t('Pending', 'बाकी')}
                </span>
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-100">{s.title}</div>
              <div className="mt-0.5 text-xs text-slate-400">{s.note}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Daily Action Queue */}
      <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              {t('Aaj Ka Kaam', 'आज का काम')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {t(
                'Jin kaamon par turant dhyan dena hai — click karke seedha us section par jayein.',
                'जिन कार्यों पर तुरंत ध्यान देना है — क्लिक करके सीधे उस सेक्शन पर जाएं।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ai_manager')}
            className="text-xs font-medium text-gold-400 hover:text-gold-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('AI Command Center Kholein', 'AI कमांड सेंटर खोलें')}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
          {dailyActions.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="text-left rounded-lg border border-slate-800 bg-obsidian/60 hover:border-gold-500/45 p-3.5 transition-colors cursor-pointer"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">{item.title}</span>
                <span
                  className={`font-mono tabular-nums text-lg font-semibold ${
                    item.count > 0 ? 'text-gold-400' : 'text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-400">{item.detail}</div>
              <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-gold-300">
                <span>{item.cta}</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 11 KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {kpis.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate(item.target)}
            className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
              item.accent
                ? 'bg-gradient-to-br from-navy-900 to-navy-950 border-gold-500/40 text-slate-50 hover:border-gold-400 sm:col-span-2 lg:col-span-2'
                : 'bg-navy-950 border-slate-800/90 text-slate-100 hover:border-gold-500/35'
            }`}
          >
            <div className={`text-xs font-medium ${item.accent ? 'text-gold-300' : 'text-slate-400'}`}>
              {item.label}
            </div>
            <div
              className={`mt-2 font-mono tabular-nums font-semibold ${
                item.accent ? 'text-3xl text-gold-300' : 'text-2xl text-slate-50'
              }`}
            >
              {loading ? '—' : item.value}
            </div>
            {item.accent && (
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                {t(
                  `Sirf Verified UPI Entries · ${stats.pendingApprovals} Approval Pending`,
                  `केवल सत्यापित UPI भुगतान · ${stats.pendingApprovals} अनुमोदन लंबित`
                )}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Sales Funnel + Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 bg-navy-950 border border-slate-800/90 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                {t('Sales Funnel', 'सेल्स फनल')}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {t(
                  'Lead se lekar Demo APK, 10-day trial aur paid customer tak ka safar',
                  'लीड से लेकर डेमो APK, 10-दिन ट्रायल और पेड ग्राहक तक का सफर'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-gold-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('Poori Report', 'पूरी रिपोर्ट')}
            </button>
          </div>
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  width={116}
                  tick={{ fill: '#e2e8f0', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(217, 154, 38, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#091326',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    color: '#f1f5f9',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="count"
                  name={t('Records', 'रिकॉर्ड')}
                  fill="#d99a26"
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-navy-950 border border-slate-800/90 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                {t('Taaza Activity', 'ताज़ा गतिविधि')}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {t('AI agents aur admin actions ka audit record', 'AI एजेंट्स और एडमिन कार्यों का रिकॉर्ड')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="text-xs font-medium text-gold-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('Sab Dekhein', 'सब देखें')}
            </button>
          </div>

          {data.activityLogs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              {t(
                'Abhi koi activity nahi hai. Pehli lead jodein ya AI Pipeline chalayein.',
                'अभी कोई गतिविधि नहीं है। पहली लीड जोड़ें या AI पाइपलाइन चलाएं।'
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 mt-2 overflow-y-auto max-h-72">
              {data.activityLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-100 truncate">{log.action}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {log.summary}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    <span>{log.actorName}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={log.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Human Approval Queue Summary */}
      <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
          <h3 className="text-base font-semibold text-slate-100">
            {t('Human Approval Queue', 'एडमिन अनुमोदन कतार')}
          </h3>
          <span className="text-xs font-mono tabular-nums text-gold-400">
            {stats.pendingApprovals} {t('Approval Pending', 'अनुमोदन लंबित')}
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-sm">
          <button type="button" onClick={() => onNavigate('marketing')} className="text-left hover:text-gold-300 cursor-pointer">
            <div className="text-xs text-slate-400">{t('Reels & Ads Drafts', 'रील्स और विज्ञापन ड्राफ्ट')}</div>
            <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-slate-100">
              {stats.pendingCampaigns}
            </div>
          </button>
          <button type="button" onClick={() => onNavigate('sales')} className="text-left hover:text-gold-300 cursor-pointer">
            <div className="text-xs text-slate-400">{t('Sales Pitch Drafts', 'सेल्स पिच ड्राफ्ट')}</div>
            <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-slate-100">
              {stats.pendingSales}
            </div>
          </button>
          <button type="button" onClick={() => onNavigate('ai_manager')} className="text-left hover:text-gold-300 cursor-pointer">
            <div className="text-xs text-slate-400">{t('AI Agent Outputs', 'AI एजेंट आउटपुट')}</div>
            <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-slate-100">
              {stats.pendingAgentRuns}
            </div>
          </button>
          <button type="button" onClick={() => onNavigate('subscriptions')} className="text-left hover:text-gold-300 cursor-pointer">
            <div className="text-xs text-slate-400">{t('Pending UPI Payments', 'लंबित UPI भुगतान')}</div>
            <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-slate-100">
              {stats.pendingPayments}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
