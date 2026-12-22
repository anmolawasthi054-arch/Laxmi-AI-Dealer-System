import React, { useState } from 'react';
import {
  Plus,
  Sparkles,
  Edit2,
  MessageCircle,
  RefreshCw,
  Copy,
  Check,
  ShieldAlert,
  Lock,
  Clock,
  Wand2,
  Send,
} from 'lucide-react';
import type {
  DealerDataset,
  OnboardingStatus,
  ReminderStatus,
  TrialRecord,
  TrialStatus,
} from '../../types';
import { addDaysISO, buildWhatsAppShareUrl, callAuthorizedApi, todayISO } from '../../lib/utils';
import { createRecord, logActivity, updateRecord } from '../../lib/firestoreService';
import { useLanguage } from '../../lib/i18n';
import {
  WHITE_LABEL_THEMES,
  VERIFIED_PRODUCT_KB,
  buildTrialReminderMessage,
  checkServerClockDrift,
  computeTrialCountdown,
  generateDeviceId,
  parseRecordMeta,
  serializeRecordMeta,
  type LockStatus,
  type SheetSyncStatus,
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

interface TrialsViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

const UPI_STORAGE_KEY = 'sarathi_admin_upi_id';

export function TrialsView({ data, onChanged }: TrialsViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TrialRecord | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [shopName, setShopName] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<string>(WHITE_LABEL_THEMES[0].name);
  const [lockStatus, setLockStatus] = useState<LockStatus>('active');
  const [sheetSyncStatus, setSheetSyncStatus] = useState<SheetSyncStatus>('pending');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(addDaysISO(todayISO(), 10));
  const [trialStatus, setTrialStatus] = useState<TrialStatus>('active');
  const [onboardingStatus, setOnboardingStatus] = useState<OnboardingStatus>('apk_installed');
  const [trialActivity, setTrialActivity] = useState('');
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus>('none');
  const [saving, setSaving] = useState(false);

  const [adminUpiId, setAdminUpiId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(UPI_STORAGE_KEY) || VERIFIED_PRODUCT_KB.defaultUpiPlaceholder;
    } catch {
      return VERIFIED_PRODUCT_KB.defaultUpiPlaceholder;
    }
  });
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [clockCheckMsg, setClockCheckMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [reminderDraft, setReminderDraft] = useState<{
    trialId: string;
    shop: string;
    customerId: string;
    deviceId: string;
    text: string;
    source: 'quick' | 'ai';
  } | null>(null);

  const updateAdminUpi = (val: string) => {
    setAdminUpiId(val);
    try {
      window.localStorage.setItem(UPI_STORAGE_KEY, val);
    } catch {
      // ignore storage errors
    }
  };

  const handleManualStatusCheck = async () => {
    setCheckingStatus(true);
    setClockCheckMsg(null);
    try {
      const [drift] = await Promise.all([checkServerClockDrift(), onChanged()]);
      setClockCheckMsg({
        ok: drift.ok,
        text: drift.ok
          ? t(
              `License Sheet refreshed · HTTP Date verified (${drift.serverTimeLabel}) · Clock tamper check passed.`,
              `लाइसेंस स्टेटस रिफ्रेश हुआ · HTTP Date सत्यापित (${drift.serverTimeLabel}) · कोई समय छेड़छाड़ नहीं मिली।`
            )
          : t(
              `Clock Tamper Warning: Device clock differs by ${drift.driftMinutes} min from server HTTP Date (${drift.serverTimeLabel}).`,
              `समय बदलाव चेतावनी: डिवाइस घड़ी सर्वर HTTP Date से ${drift.driftMinutes} मिनट अलग है (${drift.serverTimeLabel})।`
            ),
      });
    } finally {
      setCheckingStatus(false);
    }
  };

  const openCreate = () => {
    const start = todayISO();
    const newDev = generateDeviceId();
    setEditing(null);
    setCustomerId(newDev);
    setShopName('');
    setDeviceId(newDev);
    setSelectedTheme(WHITE_LABEL_THEMES[0].name);
    setLockStatus('active');
    setSheetSyncStatus('pending');
    setStartDate(start);
    setEndDate(addDaysISO(start, 10));
    setTrialStatus('active');
    setOnboardingStatus('apk_installed');
    setTrialActivity('');
    setReminderStatus('none');
    setOpen(true);
  };

  const openEdit = (tr: TrialRecord) => {
    const parsed = parseRecordMeta(tr.trialActivity);
    setEditing(tr);
    setCustomerId(tr.customerId);
    setShopName(tr.shopName);
    setDeviceId(parsed.meta.deviceId || (tr.customerId.startsWith('LMS-') ? tr.customerId : generateDeviceId()));
    setSelectedTheme(parsed.meta.selectedTheme || WHITE_LABEL_THEMES[0].name);
    setLockStatus(parsed.meta.lockStatus || (tr.trialStatus === 'expired' ? 'soft_locked' : tr.trialStatus === 'expiring_soon' ? 'expiring_soon' : 'active'));
    setSheetSyncStatus(parsed.meta.sheetSyncStatus || 'pending');
    setStartDate(tr.startDate);
    setEndDate(tr.endDate);
    setTrialStatus(tr.trialStatus);
    setOnboardingStatus(tr.onboardingStatus);
    setTrialActivity(parsed.cleanText);
    setReminderStatus(tr.reminderStatus);
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const mergedActivity = serializeRecordMeta(
        trialActivity,
        {
          deviceId: deviceId.trim(),
          selectedTheme,
          lockStatus,
          sheetSyncStatus,
        },
        1950
      );
      const payload = {
        customerId: customerId.trim().slice(0, 64),
        shopName: shopName.trim().slice(0, 160),
        startDate,
        endDate,
        trialStatus,
        onboardingStatus,
        trialActivity: mergedActivity,
        reminderStatus,
      };
      if (editing) {
        await updateRecord('trials', editing.id, payload);
      } else {
        const id = await createRecord('trials', payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: t('10-day trial record joda', '10-दिन ट्रायल रिकॉर्ड जोड़ा'),
          entityType: 'trials',
          entityId: id,
          summary: `${payload.shopName} · ${deviceId.trim()} (${payload.startDate} - ${payload.endDate})`,
          status: 'info',
        });
      }
      setOpen(false);
      await onChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleQuickReminder = async (tr: TrialRecord) => {
    const parsed = parseRecordMeta(tr.trialActivity);
    const devId = parsed.meta.deviceId || tr.customerId || 'LMS-XXXX-XXXX';
    const { daysLeft, effectiveLock } = computeTrialCountdown(tr.endDate, parsed.meta.lockStatus);
    const text = buildTrialReminderMessage({
      lang,
      shopName: tr.shopName,
      deviceId: devId,
      daysLeft,
      lockStatus: effectiveLock,
      upiId: adminUpiId.trim() || VERIFIED_PRODUCT_KB.defaultUpiPlaceholder,
    });
    setCopiedDraft(false);
    setReminderDraft({
      trialId: tr.id,
      shop: tr.shopName,
      customerId: tr.customerId,
      deviceId: devId,
      text,
      source: 'quick',
    });
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: t('WhatsApp Trial Reminder draft taiyar', 'WhatsApp ट्रायल रिमाइंडर ड्राफ्ट तैयार'),
      entityType: 'trials',
      entityId: tr.id,
      summary: `${tr.shopName} · ${devId} · UPI ${adminUpiId.trim() || 'pending'}`,
      status: 'awaiting_approval',
    });
    await onChanged();
  };

  const handleDraftReminder = async (tr: TrialRecord) => {
    setDraftingId(tr.id);
    const parsed = parseRecordMeta(tr.trialActivity);
    const devId = parsed.meta.deviceId || tr.customerId || 'LMS-XXXX-XXXX';
    const { daysLeft, effectiveLock } = computeTrialCountdown(tr.endDate, parsed.meta.lockStatus);
    try {
      const res = await callAuthorizedApi<{ outputText: string }>('/api/ai/agent/trial_renewal', {
        prompt: `Draft a polite WhatsApp trial reminder / renewal message for ${tr.shopName} (Device ID: ${devId}, days left: ${daysLeft ?? 'unknown'}, lock status: ${effectiveLock}). Mention data is 100% safe during soft-lock, UPI ID: ${adminUpiId}, plans: Monthly ₹499 (30d) or 6-Monthly ₹2,499 (180d), and manual "Payment Status Check करें" button.`,
        context: {
          customerId: tr.customerId,
          deviceId: devId,
          selectedTheme: parsed.meta.selectedTheme || WHITE_LABEL_THEMES[0].name,
          lockStatus: effectiveLock,
          sheetSyncStatus: parsed.meta.sheetSyncStatus || 'pending',
          startDate: tr.startDate,
          endDate: tr.endDate,
          trialStatus: tr.trialStatus,
          onboardingStatus: tr.onboardingStatus,
          trialActivity: parsed.cleanText,
        },
        productContext: data.productSettings,
        language: lang,
      });
      setCopiedDraft(false);
      setReminderDraft({
        trialId: tr.id,
        shop: tr.shopName,
        customerId: tr.customerId,
        deviceId: devId,
        text: res.outputText,
        source: 'ai',
      });
      await onChanged();
    } catch (err) {
      setReminderDraft({
        trialId: tr.id,
        shop: tr.shopName,
        customerId: tr.customerId,
        deviceId: devId,
        text: `Error: ${err instanceof Error ? err.message : 'Request failed.'}`,
        source: 'ai',
      });
    } finally {
      setDraftingId(null);
    }
  };

  const handleMarkReminderLogged = async () => {
    if (!reminderDraft) return;
    await updateRecord('trials', reminderDraft.trialId, {
      reminderStatus: 'manual_sent',
    });
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: t('Trial reminder manual sent log', 'ट्रायल रिमाइंडर मैनुअल भेजा दर्ज'),
      entityType: 'trials',
      entityId: reminderDraft.trialId,
      summary: `${reminderDraft.shop} · ${reminderDraft.deviceId}`,
      status: 'completed',
    });
    await onChanged();
  };

  const handleCopyDraft = async () => {
    if (!reminderDraft) return;
    try {
      await navigator.clipboard.writeText(reminderDraft.text);
      setCopiedDraft(true);
      window.setTimeout(() => setCopiedDraft(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const matchedShopPhone = reminderDraft
    ? data.shops.find((s) => s.customerId === reminderDraft.customerId)?.contactNumber ||
      data.leads.find((l) => l.shopName.toLowerCase() === reminderDraft.shop.toLowerCase())?.contactNumber ||
      ''
    : '';
  const draftWaUrl =
    reminderDraft && matchedShopPhone
      ? buildWhatsAppShareUrl(matchedShopPhone, reminderDraft.text)
      : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('10-Day Trial & Lock Monitor', '10-दिन ट्रायल और लॉक निगरानी')}
        description={t(
          'Unique Device ID (LMS-XXXX-XXXX), ≤3 din red countdown alert, data-safe soft-lock, clock-tamper protection aur Google Sheet license sync.',
          'यूनिक Device ID (LMS-XXXX-XXXX), ≤3 दिन रेड काउंटडाउन, डेटा-सुरक्षित सॉफ्ट-लॉक, समय बदलाव सुरक्षा और Google Sheet सिंक।'
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkingStatus}
              onClick={() => void handleManualStatusCheck()}
              className={btnSecondaryClass}
            >
              <RefreshCw className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`} />
              <span>{VERIFIED_PRODUCT_KB.trialAndLock.refreshButtonLabel}</span>
            </button>
            <button type="button" onClick={openCreate} className={btnPrimaryClass}>
              <Plus className="w-4 h-4" />
              <span>{t('Trial Record Jodein', 'ट्रायल जोड़ें')}</span>
            </button>
          </div>
        }
      />

      {/* Trial Guard Info Bar + Admin UPI ID input for Quick Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-8 rounded-xl border border-gold-500/25 bg-navy-950/90 p-4 flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
            <Lock className="w-3.5 h-3.5" />
            {t('Soft-Lock = Data 100% Safe', 'सॉफ्ट-लॉक = डेटा 100% सुरक्षित')}
          </span>
          <span className="text-slate-700">·</span>
          <span className="inline-flex items-center gap-1.5 text-rose-300 font-medium">
            <Clock className="w-3.5 h-3.5" />
            {t('Red alert at ≤3 days', '≤3 दिन पर रेड अलर्ट')}
          </span>
          <span className="text-slate-700">·</span>
          <span className="inline-flex items-center gap-1.5 text-sky-300 font-medium">
            <ShieldAlert className="w-3.5 h-3.5" />
            {t('HTTP Date Clock-Tamper Check', 'HTTP Date समय-छेड़छाड़ जांच')}
          </span>
        </div>
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-navy-950/90 p-3 flex items-center gap-2">
          <label htmlFor="admin-upi-input" className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
            {t('UPI ID:', 'UPI ID:')}
          </label>
          <input
            id="admin-upi-input"
            type="text"
            value={adminUpiId}
            onChange={(e) => updateAdminUpi(e.target.value)}
            placeholder="yourname@upi"
            className="flex-1 min-w-0 bg-obsidian border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs font-mono text-gold-200 focus:outline-none focus:border-gold-500"
          />
        </div>
      </div>

      {clockCheckMsg && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between gap-3 ${
            clockCheckMsg.ok
              ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/45 text-rose-200'
          }`}
        >
          <span>{clockCheckMsg.text}</span>
          <button
            type="button"
            onClick={() => setClockCheckMsg(null)}
            className="underline opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            {t('Band Karein', 'बंद करें')}
          </button>
        </div>
      )}

      {data.trials.length === 0 ? (
        <EmptyState
          title={t('Abhi koi trial record nahi hai', 'अभी कोई ट्रायल रिकॉर्ड नहीं है')}
          description={t(
            'Jin dukandaron ne APK ka 10-day trial shuru kiya hai unka Device ID (LMS-XXXX-XXXX) aur theme yahan track karein.',
            'जिन दुकानदारों ने ऐप का 10-दिन ट्रायल शुरू किया है उनका Device ID (LMS-XXXX-XXXX) और थीम यहाँ ट्रैक करें।'
          )}
          actionLabel={t('Trial Record Jodein', 'ट्रायल जोड़ें')}
          onAction={openCreate}
        />
      ) : (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Shop / Device ID', 'दुकान / Device ID')}</th>
                  <th className="px-4 py-3">{t('Theme', 'थीम')}</th>
                  <th className="px-4 py-3">{t('Countdown (+10d)', 'काउंटडाउन (+10 दिन)')}</th>
                  <th className="px-4 py-3">{t('Lock Status', 'लॉक स्थिति')}</th>
                  <th className="px-4 py-3">{t('Sheet Sync', 'शीट सिंक')}</th>
                  <th className="px-4 py-3">{t('Reminder', 'रिमाइंडर')}</th>
                  <th className="px-4 py-3 text-right">{t('Actions', 'कार्रवाई')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.trials.map((tr) => {
                  const parsed = parseRecordMeta(tr.trialActivity);
                  const devId = parsed.meta.deviceId || tr.customerId;
                  const themeName = parsed.meta.selectedTheme || WHITE_LABEL_THEMES[0].name;
                  const themeDef = WHITE_LABEL_THEMES.find((x) => x.name === themeName);
                  const syncState: SheetSyncStatus = parsed.meta.sheetSyncStatus || 'pending';
                  const { daysLeft, effectiveLock } = computeTrialCountdown(tr.endDate, parsed.meta.lockStatus);
                  const redAlert =
                    tr.trialStatus !== 'converted' &&
                    ((daysLeft !== null && daysLeft <= 3) ||
                      effectiveLock === 'soft_locked' ||
                      effectiveLock === 'clock_tamper');

                  return (
                    <tr key={tr.id} className="hover:bg-navy-900/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-100">{tr.shopName}</div>
                        <div className="font-mono text-[11px] text-gold-300 mt-0.5">{devId}</div>
                        {parsed.cleanText && (
                          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">{parsed.cleanText}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-200 whitespace-nowrap">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                            style={{ backgroundColor: themeDef?.accent || '#e3a428' }}
                          />
                          <span>{themeName}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-xs">
                        <div className={redAlert ? 'text-rose-400 font-semibold' : 'text-slate-200'}>
                          {tr.endDate}
                        </div>
                        {tr.trialStatus !== 'converted' && daysLeft !== null && (
                          <span
                            className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              redAlert
                                ? 'bg-rose-500/15 border-rose-500/45 text-rose-300 animate-pulse'
                                : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                            }`}
                          >
                            {daysLeft < 0
                              ? t('Soft-Locked (Data Safe)', 'सॉफ्ट-लॉक (डेटा सुरक्षित)')
                              : daysLeft === 0
                                ? t('Aaj expire hoga', 'आज समाप्त होगा')
                                : t(`${daysLeft} din baaki`, `${daysLeft} दिन बाकी`)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${
                            effectiveLock === 'clock_tamper'
                              ? 'text-rose-400'
                              : effectiveLock === 'soft_locked'
                                ? 'text-amber-300'
                                : effectiveLock === 'expiring_soon'
                                  ? 'text-rose-300'
                                  : 'text-emerald-300'
                          }`}
                        >
                          {effectiveLock === 'soft_locked' && <Lock className="w-3 h-3" />}
                          {effectiveLock === 'clock_tamper' && <ShieldAlert className="w-3 h-3" />}
                          <span>{statusText(effectiveLock)}</span>
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          <StatusText status={tr.trialStatus} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <span className={syncState === 'synced' ? 'text-emerald-300' : syncState === 'offline' ? 'text-amber-300' : 'text-slate-300'}>
                          {statusText(syncState)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{statusText(tr.reminderStatus)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleQuickReminder(tr)}
                            title={t('Quick WhatsApp Trial Reminder', 'त्वरित WhatsApp रिमाइंडर')}
                            className="p-1.5 rounded-lg text-emerald-400 hover:bg-navy-800 transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={draftingId === tr.id}
                            onClick={() => void handleDraftReminder(tr)}
                            title={t('AI Reminder Draft Banayein', 'AI रिमाइंडर ड्राफ्ट बनाएं')}
                            className="p-1.5 rounded-lg text-gold-400 hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(tr)}
                            title={t('Trial Edit Karein', 'ट्रायल एडिट करें')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-navy-800 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reminderDraft && (
        <div className="bg-navy-950 border border-gold-500/35 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div>
              <h3 className="text-sm font-semibold text-gold-300">
                {t(
                  `Trial Reminder Draft — ${reminderDraft.shop}`,
                  `ट्रायल रिमाइंडर ड्राफ्ट — ${reminderDraft.shop}`
                )}
              </h3>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                {reminderDraft.deviceId} · {reminderDraft.source === 'quick' ? t('Verified Template', 'सत्यापित टेम्पलेट') : t('AI Draft', 'AI ड्राफ्ट')}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyDraft()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-navy-800 cursor-pointer"
              >
                {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDraft ? t('Copied!', 'कॉपी हो गया!') : t('Copy', 'कॉपी करें')}</span>
              </button>
              {draftWaUrl && (
                <a
                  href={draftWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-600"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{t('WhatsApp Kholein', 'व्हाट्सएप खोलें')}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => void handleMarkReminderLogged()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gold-500/20 border border-gold-500/40 text-gold-200 hover:bg-gold-500/30 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t('Log Sent', 'भेजा दर्ज करें')}</span>
              </button>
              <button
                type="button"
                onClick={() => setReminderDraft(null)}
                className="text-xs text-slate-400 hover:text-slate-100 underline cursor-pointer"
              >
                {t('Band Karein', 'बंद करें')}
              </button>
            </div>
          </div>
          <pre className="whitespace-pre-wrap text-sm text-slate-200 font-sans leading-relaxed">
            {reminderDraft.text}
          </pre>
        </div>
      )}

      <Modal
        open={open}
        title={editing ? t('Trial Update Karein', 'ट्रायल अपडेट करें') : t('10-Day Trial Jodein', '10-दिन ट्रायल जोड़ें')}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Customer ID', 'ग्राहक ID')} required>
              <input type="text" required disabled={Boolean(editing)} value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Shop Name', 'दुकान का नाम')} required>
              <input type="text" required value={shopName} onChange={(e) => setShopName(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Device ID (LMS-XXXX-XXXX)', 'Device ID (LMS-XXXX-XXXX)')} required>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  required
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value.toUpperCase())}
                  placeholder="LMS-XXXX-XXXX"
                  className={`${inputClass} font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setDeviceId(generateDeviceId())}
                  title={t('Generate Device ID', 'नया Device ID बनाएं')}
                  className="px-2.5 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 hover:bg-gold-500/25 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-4 h-4" />
                </button>
              </div>
            </Field>
            <Field label={t('White-Label Theme (6)', 'व्हाइट-लेबल थीम (6)')}>
              <select value={selectedTheme} onChange={(e) => setSelectedTheme(e.target.value)} className={inputClass}>
                {WHITE_LABEL_THEMES.map((th) => (
                  <option key={th.name} value={th.name}>
                    {th.name} ({lang === 'hindi' ? th.nameHi : th.name})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('Lock Status', 'लॉक स्थिति')}>
              <select value={lockStatus} onChange={(e) => setLockStatus(e.target.value as LockStatus)} className={inputClass}>
                <option value="active">{statusText('active')}</option>
                <option value="expiring_soon">{statusText('expiring_soon')}</option>
                <option value="soft_locked">{statusText('soft_locked')}</option>
                <option value="clock_tamper">{statusText('clock_tamper')}</option>
              </select>
            </Field>
            <Field label={t('Google Sheet Sync', 'Google Sheet सिंक')}>
              <select value={sheetSyncStatus} onChange={(e) => setSheetSyncStatus(e.target.value as SheetSyncStatus)} className={inputClass}>
                <option value="synced">{statusText('synced')}</option>
                <option value="pending">{statusText('pending')}</option>
                <option value="offline">{statusText('offline')}</option>
                <option value="manual_check">{statusText('manual_check')}</option>
              </select>
            </Field>
            <Field label={t('Start Date', 'शुरू तारीख')} required>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (!editing) setEndDate(addDaysISO(e.target.value, 10));
                }}
                className={inputClass}
              />
            </Field>
            <Field label={t('End Date (+10 Days)', 'समाप्ति तारीख (+10 दिन)')} required>
              <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t('Trial Status', 'ट्रायल स्थिति')}>
              <select value={trialStatus} onChange={(e) => setTrialStatus(e.target.value as TrialStatus)} className={inputClass}>
                <option value="active">{statusText('active')}</option>
                <option value="expiring_soon">{statusText('expiring_soon')}</option>
                <option value="expired">{statusText('expired')}</option>
                <option value="converted">{statusText('converted')}</option>
              </select>
            </Field>
            <Field label={t('Onboarding', 'ऑनबोर्डिंग')}>
              <select value={onboardingStatus} onChange={(e) => setOnboardingStatus(e.target.value as OnboardingStatus)} className={inputClass}>
                <option value="pending">{statusText('pending')}</option>
                <option value="apk_installed">{statusText('apk_installed')}</option>
                <option value="guided_demo">{statusText('guided_demo')}</option>
                <option value="using_daily">{statusText('using_daily')}</option>
                <option value="stalled">{statusText('stalled')}</option>
              </select>
            </Field>
            <Field label={t('Reminder', 'रिमाइंडर')}>
              <select value={reminderStatus} onChange={(e) => setReminderStatus(e.target.value as ReminderStatus)} className={inputClass}>
                <option value="none">{statusText('none')}</option>
                <option value="day_3_draft">{statusText('day_3_draft')}</option>
                <option value="day_7_draft">{statusText('day_7_draft')}</option>
                <option value="expiry_draft">{statusText('expiry_draft')}</option>
                <option value="manual_sent">{statusText('manual_sent')}</option>
              </select>
            </Field>
          </div>
          <Field label={t('Activity Notes', 'गतिविधि नोट्स')}>
            <textarea rows={2} value={trialActivity} onChange={(e) => setTrialActivity(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryClass}>{t('Cancel', 'रद्द करें')}</button>
            <button type="submit" disabled={saving} className={btnPrimaryClass}>{saving ? t('Saving...', 'सेव हो रहा...') : t('Save Karein', 'सेव करें')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
