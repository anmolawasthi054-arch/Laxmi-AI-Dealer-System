import React, { useMemo, useState } from 'react';
import {
  Plus,
  ShieldCheck,
  XCircle,
  RotateCcw,
  ExternalLink,
  Printer,
  Wand2,
  BookOpen,
  KeyRound,
  Copy,
  Check,
  AlertTriangle,
} from 'lucide-react';
import type {
  DealerDataset,
  PaymentRecord,
  RenewalStatus,
  SubscriptionRecord,
} from '../../types';
import { addDaysISO, formatCurrencyINR, formatDateTime, isValidHttpsUrl, todayISO } from '../../lib/utils';
import { createRecord, logActivity, updateRecord, verifyPaymentStatus } from '../../lib/firestoreService';
import { useLanguage } from '../../lib/i18n';
import {
  VERIFIED_PLANS,
  VERIFIED_PRODUCT_KB,
  generateBookCode,
  generateDeviceId,
  generateUnlockCode,
  parseRecordMeta,
  serializeRecordMeta,
  type UnlockDuration,
} from '../../config/productFeatures';
import {
  PageHeader,
  EmptyState,
  Modal,
  Field,
  StatusText,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../ui/Shared';

interface SubscriptionsViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

export function SubscriptionsView({ data, onChanged }: SubscriptionsViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [tab, setTab] = useState<'payments' | 'subscriptions'>('payments');
  const [showAabNotice, setShowAabNotice] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [payModal, setPayModal] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [shopName, setShopName] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('Monthly Plan');
  const [planDurationDays, setPlanDurationDays] = useState(30);
  const [amount, setAmount] = useState('499');
  const [unlockDuration, setUnlockDuration] = useState<UnlockDuration>('30d');
  const [unlockCode, setUnlockCode] = useState('');
  const [bookCode, setBookCode] = useState('');
  const [playStoreAab, setPlayStoreAab] = useState(false);
  const [upiReference, setUpiReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [savingPay, setSavingPay] = useState(false);

  const [reviewPayment, setReviewPayment] = useState<PaymentRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState<'verified' | 'rejected' | 'refunded'>('verified');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewUnlockCode, setReviewUnlockCode] = useState('');
  const [reviewBookCode, setReviewBookCode] = useState('');
  const [reviewPlayStoreAab, setReviewPlayStoreAab] = useState(false);
  const [utrConfirmed, setUtrConfirmed] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [receiptPayment, setReceiptPayment] = useState<PaymentRecord | null>(null);

  const [subModal, setSubModal] = useState(false);
  const [editingSub, setEditingSub] = useState<SubscriptionRecord | null>(null);
  const [subStart, setSubStart] = useState(todayISO());
  const [subExpiry, setSubExpiry] = useState(addDaysISO(todayISO(), 180));
  const [renewalStatus, setRenewalStatus] = useState<RenewalStatus>('active');
  const [subUnlockCode, setSubUnlockCode] = useState('');
  const [subBookCode, setSubBookCode] = useState('');
  const [subNotes, setSubNotes] = useState('');

  const totals = useMemo(() => {
    const verified = data.payments
      .filter((p) => p.verificationStatus === 'verified')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const pending = data.payments
      .filter((p) => p.verificationStatus === 'pending')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const refunded = data.payments
      .filter((p) => p.verificationStatus === 'refunded')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const books = data.payments.filter(
      (p) =>
        p.verificationStatus === 'verified' &&
        (p.selectedPlan.toLowerCase().includes('book') || Boolean(parseRecordMeta(p.verificationNotes).meta.bookCode))
    ).length;
    return { verified, pending, refunded, books };
  }, [data.payments]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const applyPlanPreset = (planId: 'monthly' | 'six_monthly' | 'addon_book' | 'annual_custom') => {
    const spec = VERIFIED_PLANS.find((p) => p.id === planId);
    if (!spec) return;
    setSelectedPlan(spec.label);
    setPlanDurationDays(spec.durationDays);
    setAmount(String(spec.amount));
    setUnlockDuration(spec.unlockDuration);
    if (spec.isBook) {
      if (!bookCode) setBookCode(generateBookCode());
      setUnlockCode('');
    } else {
      setUnlockCode(generateUnlockCode(spec.unlockDuration));
    }
  };

  const openPayModal = (preset?: 'monthly' | 'six_monthly' | 'addon_book') => {
    const devId = generateDeviceId();
    setPayError(null);
    setCustomerId(devId);
    setDeviceId(devId);
    setShopName('');
    setUpiReference('');
    setScreenshotUrl('');
    setVerificationNotes('');
    setPlayStoreAab(false);
    setPaymentDate(todayISO());
    if (preset === 'addon_book') {
      setSelectedPlan('Paid Add-On Book');
      setPlanDurationDays(3650);
      setAmount('299');
      setUnlockCode('');
      setBookCode(generateBookCode());
    } else if (preset === 'six_monthly') {
      setSelectedPlan('6-Monthly Plan');
      setPlanDurationDays(180);
      setAmount('2499');
      setUnlockDuration('180d');
      setUnlockCode(generateUnlockCode('180d'));
      setBookCode('');
    } else {
      setSelectedPlan('Monthly Plan');
      setPlanDurationDays(30);
      setAmount('499');
      setUnlockDuration('30d');
      setUnlockCode(generateUnlockCode('30d'));
      setBookCode('');
    }
    setPayModal(true);
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError(null);
    const numAmt = Number(amount);
    if (!Number.isFinite(numAmt) || numAmt < 0) {
      setPayError(t('Sahi payment amount dalein.', 'सही भुगतान राशि लिखें।'));
      return;
    }
    if (upiReference.trim().length < 6) {
      setPayError(t('Poora UPI / UTR reference dalein (kam se kam 6 characters).', 'पूरा UPI / UTR नंबर दर्ज करें।'));
      return;
    }
    if (screenshotUrl.trim() && !isValidHttpsUrl(screenshotUrl)) {
      setPayError(t('Screenshot link https:// se shuru hona chahiye.', 'स्क्रीनशॉट लिंक https:// से शुरू होना चाहिए।'));
      return;
    }
    setSavingPay(true);
    try {
      const mergedNotes = serializeRecordMeta(
        verificationNotes,
        {
          deviceId: deviceId.trim(),
          unlockCode: unlockCode.trim(),
          bookCode: bookCode.trim(),
          playStoreAab,
        },
        980
      );
      const id = await createRecord('payments', {
        customerId: customerId.trim().slice(0, 64),
        shopName: shopName.trim().slice(0, 160),
        selectedPlan: selectedPlan.trim().slice(0, 100),
        planDurationDays: Math.max(1, Math.min(3650, Math.round(planDurationDays || 30))),
        amount: numAmt,
        upiReference: upiReference.trim().slice(0, 120),
        paymentDate,
        ...(screenshotUrl.trim() ? { screenshotUrl: screenshotUrl.trim().slice(0, 500) } : {}),
        verificationStatus: 'pending',
        verificationNotes: mergedNotes,
      });
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('UPI payment log kiya (pending)', 'UPI भुगतान दर्ज (लंबित)'),
        entityType: 'payments',
        entityId: id,
        summary: `${formatCurrencyINR(numAmt)} · ${selectedPlan} · UTR ${upiReference.trim()} — ${shopName.trim()}`,
        status: 'awaiting_approval',
      });
      setPayModal(false);
      await onChanged();
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Failed to log payment.');
    } finally {
      setSavingPay(false);
    }
  };

  const openReviewModal = (p: PaymentRecord, nextStatus: 'verified' | 'rejected' | 'refunded') => {
    const parsed = parseRecordMeta(p.verificationNotes);
    setReviewPayment(p);
    setReviewStatus(nextStatus);
    setReviewNotes(parsed.cleanText);
    setReviewUnlockCode(parsed.meta.unlockCode || '');
    setReviewBookCode(parsed.meta.bookCode || '');
    setReviewPlayStoreAab(Boolean(parsed.meta.playStoreAab));
    setUtrConfirmed(false);
  };

  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewPayment) return;
    if (reviewStatus === 'verified' && !utrConfirmed) return;
    setVerifying(true);
    try {
      const existingMeta = parseRecordMeta(reviewPayment.verificationNotes).meta;
      const mergedNotes = serializeRecordMeta(
        reviewNotes.trim() || `Marked ${reviewStatus} by admin.`,
        {
          deviceId: existingMeta.deviceId,
          unlockCode: reviewUnlockCode.trim(),
          bookCode: reviewBookCode.trim(),
          playStoreAab: reviewPlayStoreAab,
        },
        980
      );

      let linkedSubId = reviewPayment.subscriptionId;

      if (reviewStatus === 'verified') {
        const start = reviewPayment.paymentDate || todayISO();
        const expiry = addDaysISO(start, reviewPayment.planDurationDays);
        if (!linkedSubId) {
          linkedSubId = await createRecord('subscriptions', {
            customerId: reviewPayment.customerId,
            shopName: reviewPayment.shopName,
            selectedPlan: reviewPayment.selectedPlan,
            planDurationDays: reviewPayment.planDurationDays,
            amount: reviewPayment.amount,
            subscriptionStart: start,
            subscriptionExpiry: expiry,
            renewalStatus: 'active',
            latestPaymentId: reviewPayment.id,
            notes: serializeRecordMeta(
              `UTR ${reviewPayment.upiReference} verified by admin.`,
              {
                deviceId: existingMeta.deviceId,
                unlockCode: reviewUnlockCode.trim(),
                bookCode: reviewBookCode.trim(),
                playStoreAab: reviewPlayStoreAab,
              },
              980
            ),
          });
        } else {
          await updateRecord('subscriptions', linkedSubId, {
            subscriptionStart: start,
            subscriptionExpiry: expiry,
            renewalStatus: 'active',
            latestPaymentId: reviewPayment.id,
            notes: mergedNotes,
          });
        }
      }

      await verifyPaymentStatus(reviewPayment.id, reviewStatus, mergedNotes, linkedSubId);

      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: `Payment ${reviewStatus}`,
        entityType: 'payments',
        entityId: reviewPayment.id,
        summary: `UTR ${reviewPayment.upiReference} (${formatCurrencyINR(reviewPayment.amount)}) — ${reviewPayment.shopName}${reviewUnlockCode ? ` · Unlock ${reviewUnlockCode}` : ''}${reviewBookCode ? ` · Book ${reviewBookCode}` : ''}`,
        status: 'completed',
      });
      setReviewPayment(null);
      setReviewNotes('');
      setUtrConfirmed(false);
      await onChanged();
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSub) return;
    const prevMeta = parseRecordMeta(editingSub.notes).meta;
    await updateRecord('subscriptions', editingSub.id, {
      subscriptionStart: subStart,
      subscriptionExpiry: subExpiry,
      renewalStatus,
      notes: serializeRecordMeta(
        subNotes,
        {
          deviceId: prevMeta.deviceId,
          unlockCode: subUnlockCode.trim(),
          bookCode: subBookCode.trim(),
          playStoreAab: prevMeta.playStoreAab,
        },
        980
      ),
    });
    setSubModal(false);
    setEditingSub(null);
    await onChanged();
  };

  const playStoreNoticeText =
    lang === 'hindi'
      ? VERIFIED_PRODUCT_KB.sellerAdminAndPlans.playStoreNoticeHi
      : VERIFIED_PRODUCT_KB.sellerAdminAndPlans.playStoreNotice;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Payments, Plans & Unlock Codes', 'पेमेंट, प्लान और अनलॉक कोड')}
        description={t(
          'Monthly (₹499), 6-Monthly (₹2,499), Paid Add-On Book (₹299), offline unlockCode (30d/180d/1Yr) aur BOOK-YYMMDD-XXXXXX codes — strict Human Approval Gate ke saath.',
          'मासिक (₹499), 6-माही (₹2,499), पेड ऐड-ऑन बुक (₹299), ऑफलाइन अनलॉक कोड (30d/180d/1Yr) और BOOK-YYMMDD-XXXXXX कोड — एडमिन मंजूरी गेट के साथ।'
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAabNotice((v) => !v)}
              className={btnSecondaryClass}
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>{t('Play Store Clean AAB', 'Play Store Clean AAB')}</span>
            </button>
            <button type="button" onClick={() => openPayModal('monthly')} className={btnPrimaryClass}>
              <Plus className="w-4 h-4" />
              <span>{t('UPI Payment Jodein', 'UPI भुगतान जोड़ें')}</span>
            </button>
          </div>
        }
      />

      {/* Play Store Clean AAB Upsell / Safety Notice Toggle */}
      {showAabNotice && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-950/25 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-semibold text-amber-200">
                {t('Google Play Store Clean AAB Upsell & Rule', 'Google Play Store Clean AAB नियम व अपसेल')}
              </div>
              <p className="text-slate-200 leading-relaxed">{playStoreNoticeText}</p>
              <p className="text-slate-400">
                {t(
                  'Security: No hardcoded Gemini API key in APK (Play Store = Firebase AI; Demo APK = Secure Server AI Proxy).',
                  'सुरक्षा: APK में कोई hardcoded Gemini key नहीं (Play Store = Firebase AI; Demo APK = Secure Server AI Proxy)।'
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyText('aab_notice', playStoreNoticeText)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-200 text-xs font-medium hover:bg-amber-500/25 cursor-pointer"
            >
              {copiedKey === 'aab_notice' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'aab_notice' ? t('Copied!', 'कॉपी!') : t('Copy Notice', 'नोटिस कॉपी')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Verified Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {VERIFIED_PLANS.slice(0, 3).map((plan) => (
          <div
            key={plan.id}
            className="rounded-xl border border-slate-800 bg-navy-950/90 p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gold-300 flex items-center gap-1.5">
                {plan.isBook ? <BookOpen className="w-3.5 h-3.5" /> : <KeyRound className="w-3.5 h-3.5" />}
                <span>{lang === 'hindi' ? plan.labelHi : plan.label}</span>
              </div>
              <div className="font-mono text-xl font-bold text-slate-50 mt-0.5">
                {formatCurrencyINR(plan.amount)}
                <span className="text-xs font-sans font-normal text-slate-400 ml-1.5">
                  {plan.isBook ? t('one-time', 'एक बार') : `${plan.durationDays}d`}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                {lang === 'hindi' ? plan.summaryHi : plan.summary}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPayModal(plan.id as 'monthly' | 'six_monthly' | 'addon_book')}
              className="px-2.5 py-1.5 rounded-lg border border-gold-500/35 bg-gold-500/10 text-gold-200 hover:bg-gold-500/20 text-[11px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              {t('+ Log', '+ दर्ज')}
            </button>
          </div>
        ))}
      </div>

      {/* Revenue Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-navy-950 border border-gold-500/40 rounded-xl p-4">
          <div className="text-xs text-gold-300/90">{t('Total Verified Revenue', 'कुल सत्यापित आय')}</div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-gold-300">
            {formatCurrencyINR(totals.verified)}
          </div>
        </div>
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('Pending Verification', 'सत्यापन लंबित')}</div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-amber-400">
            {formatCurrencyINR(totals.pending)}
          </div>
        </div>
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('Add-On Books Sold', 'पेड बुक बिक्री (₹299)')}</div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-emerald-300">
            {totals.books}
          </div>
        </div>
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('Refunded', 'वापस किया गया')}</div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-200">
            {formatCurrencyINR(totals.refunded)}
          </div>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 p-1 bg-obsidian border border-slate-800 rounded-lg">
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'payments'
              ? 'bg-gold-500 text-navy-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          {t('Payments Ledger', 'पेमेंट रिकॉर्ड')} ({data.payments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('subscriptions')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'subscriptions'
              ? 'bg-gold-500 text-navy-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          {t('Subscriptions & Codes', 'सब्सक्रिप्शन व कोड')} ({data.subscriptions.length})
        </button>
      </div>

      {tab === 'payments' ? (
        data.payments.length === 0 ? (
          <EmptyState
            title={t('Abhi koi payment record nahi hai', 'अभी कोई भुगतान रिकॉर्ड नहीं है')}
            description={t(
              'Monthly ₹499, 6-Monthly ₹2,499 ya Add-On Book ₹299 ka UPI/UTR reference yahan log karein. Admin verify hone par hi revenue mein judega.',
              'मासिक ₹499, 6-माही ₹2,499 या ऐड-ऑन बुक ₹299 का UPI/UTR नंबर यहाँ दर्ज करें। एडमिन के सत्यापन के बाद ही आय में जुड़ेगा।'
            )}
            actionLabel={t('UPI Payment Jodein', 'UPI भुगतान जोड़ें')}
            onAction={() => openPayModal('monthly')}
          />
        ) : (
          <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                  <tr>
                    <th className="px-4 py-3">{t('Shop / Plan', 'दुकान / प्लान')}</th>
                    <th className="px-4 py-3">UPI UTR</th>
                    <th className="px-4 py-3">{t('Unlock / Book Code', 'अनलॉक / बुक कोड')}</th>
                    <th className="px-4 py-3 text-right">{t('Amount', 'राशि')}</th>
                    <th className="px-4 py-3">{t('Date', 'तारीख')}</th>
                    <th className="px-4 py-3">{t('Status', 'स्थिति')}</th>
                    <th className="px-4 py-3 text-right">{t('Action', 'कार्रवाई')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.payments.map((p) => {
                    const parsed = parseRecordMeta(p.verificationNotes);
                    return (
                      <tr key={p.id} className="hover:bg-navy-900/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-100">{p.shopName}</div>
                          <div className="text-xs text-slate-400">
                            {parsed.meta.deviceId || p.customerId} · {p.selectedPlan} ({p.planDurationDays}d)
                          </div>
                          {parsed.meta.playStoreAab && (
                            <span className="mt-1 inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                              Play Store AAB
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-200">
                          <div>{p.upiReference}</div>
                          {p.screenshotUrl && (
                            <a
                              href={p.screenshotUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-gold-300 hover:underline mt-0.5"
                            >
                              <span>{t('Receipt link', 'रसीद लिंक')}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] space-y-1">
                          {parsed.meta.unlockCode && (
                            <div className="flex items-center gap-1.5 text-emerald-300">
                              <KeyRound className="w-3 h-3 shrink-0" />
                              <span>{parsed.meta.unlockCode}</span>
                            </div>
                          )}
                          {parsed.meta.bookCode && (
                            <div className="flex items-center gap-1.5 text-gold-300">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span>{parsed.meta.bookCode}</span>
                            </div>
                          )}
                          {!parsed.meta.unlockCode && !parsed.meta.bookCode && (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-gold-300">
                          {formatCurrencyINR(p.amount)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-400">{p.paymentDate}</td>
                        <td className="px-4 py-3 text-xs">
                          <StatusText status={p.verificationStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2.5">
                            {p.verificationStatus === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openReviewModal(p, 'verified')}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 hover:underline cursor-pointer"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  {t('Verify', 'सत्यापित')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openReviewModal(p, 'rejected')}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  {t('Reject', 'अस्वीकार')}
                                </button>
                              </>
                            )}
                            {p.verificationStatus === 'verified' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setReceiptPayment(p)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-gold-300 hover:text-gold-200 hover:underline cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  {t('Receipt', 'रसीद')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openReviewModal(p, 'refunded')}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-200 hover:underline cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  {t('Refund', 'रिफंड')}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : data.subscriptions.length === 0 ? (
        <EmptyState
          title={t('Abhi koi subscription record nahi hai', 'अभी कोई सब्सक्रिप्शन रिकॉर्ड नहीं है')}
          description={t(
            'Jab admin UPI payment verify karega, tab subscription tracking + unlock/book code record yahan banega.',
            'जब एडमिन UPI भुगतान सत्यापित करेगा, तब सब्सक्रिप्शन व अनलॉक कोड रिकॉर्ड यहाँ बनेगा।'
          )}
        />
      ) : (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Shop / Device ID', 'दुकान / Device ID')}</th>
                  <th className="px-4 py-3">{t('Plan', 'प्लान')}</th>
                  <th className="px-4 py-3">{t('Codes', 'कोड')}</th>
                  <th className="px-4 py-3 text-right">{t('Amount', 'राशि')}</th>
                  <th className="px-4 py-3">{t('Expiry', 'समाप्ति')}</th>
                  <th className="px-4 py-3">{t('Status', 'स्थिति')}</th>
                  <th className="px-4 py-3 text-right">{t('Edit', 'बदलें')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.subscriptions.map((s) => {
                  const parsed = parseRecordMeta(s.notes);
                  return (
                    <tr key={s.id} className="hover:bg-navy-900/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-100">{s.shopName}</div>
                        <div className="font-mono text-xs text-slate-400">{parsed.meta.deviceId || s.customerId}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {s.selectedPlan} ({s.planDurationDays}d)
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] space-y-0.5">
                        {parsed.meta.unlockCode && <div className="text-emerald-300">{parsed.meta.unlockCode}</div>}
                        {parsed.meta.bookCode && <div className="text-gold-300">{parsed.meta.bookCode}</div>}
                        {!parsed.meta.unlockCode && !parsed.meta.bookCode && <span className="text-slate-500">—</span>}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-gold-300">
                        {formatCurrencyINR(s.amount)}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-300">
                        {s.subscriptionExpiry || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <StatusText status={s.renewalStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSub(s);
                            setSubStart(s.subscriptionStart || todayISO());
                            setSubExpiry(s.subscriptionExpiry || todayISO());
                            setRenewalStatus(s.renewalStatus);
                            setSubUnlockCode(parsed.meta.unlockCode || '');
                            setSubBookCode(parsed.meta.bookCode || '');
                            setSubNotes(parsed.cleanText);
                            setSubModal(true);
                          }}
                          className="text-xs font-medium text-gold-300 hover:text-gold-200 hover:underline cursor-pointer"
                        >
                          {t('Update', 'अपडेट')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Payment Receipt Modal */}
      <Modal
        open={Boolean(receiptPayment)}
        title={t('Verified Payment Receipt', 'सत्यापित भुगतान रसीद')}
        onClose={() => setReceiptPayment(null)}
        maxWidth="max-w-lg"
      >
        {receiptPayment && (() => {
          const parsed = parseRecordMeta(receiptPayment.verificationNotes);
          return (
            <div className="space-y-5">
              <div className="border border-slate-300 rounded-xl p-6 space-y-4 bg-white text-slate-900">
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <div className="font-display text-lg font-semibold text-slate-900">
                      {data.productSettings.productName || VERIFIED_PRODUCT_KB.shortProductName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {t('Official Payment Verification Receipt', 'आधिकारिक भुगतान सत्यापन रसीद')}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-500">
                    <div>{receiptPayment.paymentDate}</div>
                    <div className="text-emerald-700 font-semibold mt-0.5">{statusText('verified')}</div>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">{t('Shop Name', 'दुकान का नाम')}</dt>
                    <dd className="font-medium text-slate-900">{receiptPayment.shopName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Device ID</dt>
                    <dd className="font-mono text-slate-800">{parsed.meta.deviceId || receiptPayment.customerId}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('Plan', 'प्लान')}</dt>
                    <dd className="text-slate-800">
                      {receiptPayment.selectedPlan} ({receiptPayment.planDurationDays} {t('days', 'दिन')})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t('Amount Paid', 'भुगतान राशि')}</dt>
                    <dd className="font-mono font-semibold text-slate-900">{formatCurrencyINR(receiptPayment.amount)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">UPI / UTR Reference</dt>
                    <dd className="font-mono text-slate-800">{receiptPayment.upiReference}</dd>
                  </div>
                  {parsed.meta.unlockCode && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">{t('Offline 1-Time Unlock Code', 'ऑफलाइन अनलॉक कोड')}</dt>
                      <dd className="font-mono font-semibold text-emerald-800">{parsed.meta.unlockCode}</dd>
                    </div>
                  )}
                  {parsed.meta.bookCode && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">{t('Add-On Book Code (₹299)', 'ऐड-ऑन बुक कोड (₹299)')}</dt>
                      <dd className="font-mono font-semibold text-amber-800">{parsed.meta.bookCode}</dd>
                    </div>
                  )}
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">{t('Verified At', 'सत्यापन समय')}</dt>
                    <dd className="font-mono text-xs text-slate-600">{formatDateTime(receiptPayment.verifiedAt)}</dd>
                  </div>
                </dl>

                <p className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                  {t(
                    'Ye receipt admin-verified UPI entry par based hai. App license activation Seller Admin (SHA-256 PIN) ya remote Sheet sync ke zariye hota hai. Play Store ke liye sirf Clean AAB use karein.',
                    'यह रसीद एडमिन द्वारा सत्यापित UPI प्रविष्टि पर आधारित है। लाइसेंस एक्टिवेशन Seller Admin (SHA-256 PIN) या Sheet सिंक से होता है।'
                  )}
                </p>
              </div>

              <div className="flex justify-end gap-2 print:hidden">
                <button type="button" onClick={() => setReceiptPayment(null)} className={btnSecondaryClass}>
                  {t('Band Karein', 'बंद करें')}
                </button>
                <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
                  <Printer className="w-4 h-4" />
                  <span>{t('Receipt Print Karein', 'रसीद प्रिंट करें')}</span>
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Log UPI Payment Modal */}
      <Modal
        open={payModal}
        title={t('UPI Payment Jodein', 'UPI भुगतान दर्ज करें')}
        subtitle={t('Har naya payment pehle pending rehta hai (Human Approval Gate).', 'हर नया भुगतान पहले लंबित रहता है (एडमिन मंजूरी गेट)।')}
        onClose={() => setPayModal(false)}
      >
        <form onSubmit={handleCreatePayment} className="space-y-4">
          {payError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{payError}</div>
          )}

          {/* Preset Plan Chips */}
          <div className="flex flex-wrap gap-1.5">
            {VERIFIED_PLANS.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => applyPlanPreset(plan.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  selectedPlan === plan.label
                    ? 'bg-gold-500 text-navy-950 border-gold-400'
                    : 'bg-obsidian text-slate-300 border-slate-700 hover:border-gold-500/50'
                }`}
              >
                {plan.label} ({formatCurrencyINR(plan.amount)})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Customer ID', 'ग्राहक ID')} required>
              <input type="text" required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Device ID (LMS-XXXX-XXXX)', 'Device ID (LMS-XXXX-XXXX)')}>
              <div className="flex gap-1.5">
                <input type="text" value={deviceId} onChange={(e) => setDeviceId(e.target.value.toUpperCase())} className={`${inputClass} font-mono`} />
                <button
                  type="button"
                  onClick={() => setDeviceId(generateDeviceId())}
                  className="px-2.5 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-4 h-4" />
                </button>
              </div>
            </Field>
            <Field label={t('Shop Name', 'दुकान का नाम')} required>
              <input type="text" required value={shopName} onChange={(e) => setShopName(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Selected Plan', 'प्लान')} required>
              <input type="text" required value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Duration (Days)', 'अवधि (दिन)')} required>
              <input
                type="number"
                required
                min={1}
                max={3650}
                value={planDurationDays}
                onChange={(e) => setPlanDurationDays(Number(e.target.value))}
                className={inputClass}
              />
            </Field>
            <Field label={t('Amount (INR)', 'राशि (₹)')} required>
              <input type="number" required min={0} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Offline Unlock Code (30d/180d/1Yr)', 'ऑफलाइन अनलॉक कोड')}>
              <div className="flex gap-1.5">
                <input type="text" value={unlockCode} onChange={(e) => setUnlockCode(e.target.value.toUpperCase())} placeholder="ULK-30D-XXXX-XXXX" className={`${inputClass} font-mono text-xs`} />
                <button
                  type="button"
                  onClick={() => setUnlockCode(generateUnlockCode(unlockDuration))}
                  title={t('Generate Unlock Code', 'अनलॉक कोड बनाएं')}
                  className="px-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-pointer shrink-0"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
              </div>
            </Field>
            <Field label={t('Add-On Book Code (₹299)', 'ऐड-ऑन बुक कोड (₹299)')}>
              <div className="flex gap-1.5">
                <input type="text" value={bookCode} onChange={(e) => setBookCode(e.target.value.toUpperCase())} placeholder="BOOK-YYMMDD-XXXXXX" className={`${inputClass} font-mono text-xs`} />
                <button
                  type="button"
                  onClick={() => setBookCode(generateBookCode())}
                  title={t('Generate Book Code', 'बुक कोड बनाएं')}
                  className="px-2.5 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 cursor-pointer shrink-0"
                >
                  <BookOpen className="w-4 h-4" />
                </button>
              </div>
            </Field>
            <Field label={t('Payment Date', 'तारीख')} required>
              <input type="date" required value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className={inputClass} />
            </Field>
            <Field label="UPI Payment Reference (UTR)" required>
              <input type="text" required value={upiReference} onChange={(e) => setUpiReference(e.target.value)} placeholder="432198765432" className={inputClass} />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs text-sky-200 bg-sky-950/30 border border-sky-500/30 rounded-lg p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={playStoreAab}
              onChange={(e) => setPlayStoreAab(e.target.checked)}
              className="rounded border-slate-600 bg-navy-950 text-sky-400"
            />
            <span>
              {t(
                'Client ne Play Store Clean AAB publishing notice maanga hai (Demo APK upload nahi karein).',
                'क्लाइंट ने Play Store Clean AAB पब्लिशिंग नोटिस मांगा है (Demo APK अपलोड न करें)।'
              )}
            </span>
          </label>

          <Field label={t('Optional Receipt Link (HTTPS)', 'वैकल्पिक रसीद लिंक (HTTPS)')}>
            <input type="url" value={screenshotUrl} onChange={(e) => setScreenshotUrl(e.target.value)} placeholder="https://..." className={inputClass} />
          </Field>
          <Field label={t('Notes', 'नोट्स')}>
            <input type="text" value={verificationNotes} onChange={(e) => setVerificationNotes(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayModal(false)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={savingPay} className={btnPrimaryClass}>
              {savingPay ? t('Saving...', 'सेव हो रहा...') : t('Pending Save Karein', 'लंबित सेव करें')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Verification Modal (Strict Human Approval Gate) */}
      <Modal
        open={Boolean(reviewPayment)}
        title={t(
          `Payment ${statusText(reviewStatus)} Confirm Karein`,
          `भुगतान (${statusText(reviewStatus)}) की पुष्टि करें`
        )}
        subtitle={
          reviewPayment
            ? `${reviewPayment.shopName} · ${formatCurrencyINR(reviewPayment.amount)} · UTR ${reviewPayment.upiReference}`
            : ''
        }
        onClose={() => setReviewPayment(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleConfirmVerification} className="space-y-4">
          {reviewStatus === 'verified' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label={t('Unlock Code (30d/180d/1Yr)', 'अनलॉक कोड')}>
                  <div className="flex gap-1.5">
                    <input type="text" value={reviewUnlockCode} onChange={(e) => setReviewUnlockCode(e.target.value.toUpperCase())} className={`${inputClass} font-mono text-xs`} />
                    <button
                      type="button"
                      onClick={() => {
                        const d: UnlockDuration =
                          (reviewPayment?.planDurationDays ?? 30) >= 300
                            ? '1Yr'
                            : (reviewPayment?.planDurationDays ?? 30) >= 150
                              ? '180d'
                              : '30d';
                        setReviewUnlockCode(generateUnlockCode(d));
                      }}
                      className="px-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-pointer shrink-0"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </Field>
                <Field label={t('Book Code (₹299)', 'बुक कोड (₹299)')}>
                  <div className="flex gap-1.5">
                    <input type="text" value={reviewBookCode} onChange={(e) => setReviewBookCode(e.target.value.toUpperCase())} className={`${inputClass} font-mono text-xs`} />
                    <button
                      type="button"
                      onClick={() => setReviewBookCode(generateBookCode())}
                      className="px-2 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 cursor-pointer shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </Field>
              </div>

              <label className="flex items-start gap-2.5 text-sm text-slate-200 bg-obsidian border border-gold-500/30 rounded-lg p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={utrConfirmed}
                  onChange={(e) => setUtrConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-600 bg-navy-950 text-gold-500 focus:ring-gold-500"
                />
                <span>
                  {t(
                    `Maine bank/UPI statement mein khud check kiya hai ki UTR ${reviewPayment?.upiReference} aa chuka hai (sirf screenshot dekhkar approve nahi kar raha).`,
                    `मैंने बैंक/UPI स्टेटमेंट में स्वयं जांच लिया है कि UTR ${reviewPayment?.upiReference} प्राप्त हो गया है।`
                  )}
                </span>
              </label>
            </>
          )}
          <Field label={t('Verification Notes', 'सत्यापन नोट्स')}>
            <textarea rows={2} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewPayment(null)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button
              type="submit"
              disabled={verifying || (reviewStatus === 'verified' && !utrConfirmed)}
              className={btnPrimaryClass}
            >
              {verifying ? t('Saving...', 'सेव हो रहा...') : t('Confirm Karein', 'पुष्टि करें')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Subscription Modal */}
      <Modal
        open={subModal}
        title={t('Subscription & Codes Update', 'सब्सक्रिप्शन व कोड अपडेट')}
        subtitle={t('Note: APK license Seller Admin PIN ya Google Sheet sync se update hota hai.', 'नोट: APK लाइसेंस Seller Admin PIN या Google Sheet सिंक से अपडेट होता है।')}
        onClose={() => setSubModal(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveSub} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('Start Date', 'शुरू तारीख')}>
              <input type="date" value={subStart} onChange={(e) => setSubStart(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Expiry Date', 'समाप्ति तारीख')}>
              <input type="date" value={subExpiry} onChange={(e) => setSubExpiry(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Unlock Code', 'अनलॉक कोड')}>
              <input type="text" value={subUnlockCode} onChange={(e) => setSubUnlockCode(e.target.value.toUpperCase())} className={`${inputClass} font-mono text-xs`} />
            </Field>
            <Field label={t('Book Code', 'बुक कोड')}>
              <input type="text" value={subBookCode} onChange={(e) => setSubBookCode(e.target.value.toUpperCase())} className={`${inputClass} font-mono text-xs`} />
            </Field>
          </div>
          <Field label={t('Status', 'स्थिति')}>
            <select value={renewalStatus} onChange={(e) => setRenewalStatus(e.target.value as RenewalStatus)} className={inputClass}>
              <option value="active">{statusText('active')}</option>
              <option value="renewal_pending">{statusText('renewal_pending')}</option>
              <option value="awaiting_verification">{statusText('awaiting_verification')}</option>
              <option value="expired">{statusText('expired')}</option>
              <option value="cancelled">{statusText('cancelled')}</option>
            </select>
          </Field>
          <Field label={t('Notes', 'नोट्स')}>
            <textarea rows={2} value={subNotes} onChange={(e) => setSubNotes(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubModal(false)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" className={btnPrimaryClass}>
              {t('Save Karein', 'सेव करें')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
