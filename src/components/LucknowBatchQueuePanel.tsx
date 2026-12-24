import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Database,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  AlertTriangle,
  Filter,
  Edit3,
  Save,
  RotateCcw,
} from 'lucide-react';
import type { DealerDataset, LeadRecord } from '../types';
import {
  LUCKNOW_BATCH_META,
  LUCKNOW_OUTREACH_MEDIA_ORDER,
  LUCKNOW_VERIFIED_LEADS,
  type LucknowBatchId,
  type LucknowCategory,
  type VerifiedLucknowLead,
} from '../data/lucknowVerifiedLeads';
import {
  DAILY_OUTBOUND_CAP,
} from '../lib/acquisitionPipeline';
import {
  EXACT_WHATSAPP_PITCH,
  FORBIDDEN_DEV_DEVICE_ID,
  OFFICIAL_UPI_ID,
  assertNoForbiddenDeviceId,
  buildExactWhatsAppPitch,
  buildOfficialDeliveryNotice,
  containsForbiddenDeviceId,
  getCustomSalesTemplate,
  parseLucknowMeta,
  resetCustomSalesTemplate,
  saveCustomSalesTemplate,
  upsertLucknowMeta,
} from '../config/productFeatures';
import { createRecord, logActivity, updateRecord } from '../lib/firestoreService';
import { sharePitchWithPhotos } from '../lib/whatsappMediaStore';
import { WhatsAppMediaKit } from './WhatsAppMediaKit';
import { todayISO } from '../lib/utils';
import { useLanguage } from '../lib/i18n';
import {
  Field,
  Modal,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
} from './ui/Shared';

interface LucknowBatchQueuePanelProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
  compact?: boolean;
}

function isCreatedToday(value: unknown): boolean {
  if (!value) return false;
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return false;
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

function isMobileIndianNumber(digits: string): boolean {
  return /^91[6-9]\d{9}$/.test(digits);
}

function categoryFlags(category: LucknowCategory): {
  repairingAvailable: boolean;
  mobileSellingAvailable: boolean;
} {
  if (category === 'Repair-only') {
    return { repairingAvailable: true, mobileSellingAvailable: false };
  }
  if (category === 'Sales-only') {
    return { repairingAvailable: false, mobileSellingAvailable: true };
  }
  return { repairingAvailable: true, mobileSellingAvailable: true };
}

export function LucknowBatchQueuePanel({
  data,
  onChanged,
  compact = false,
}: LucknowBatchQueuePanelProps) {
  const { t } = useLanguage();

  const [selectedBatch, setSelectedBatch] = useState<'ALL' | LucknowBatchId>('Batch_1');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | LucknowCategory>('ALL');

  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null);
  const [queuing, setQueuing] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  // Per-lead License / Message 2 Modal State
  const [activeLead, setActiveLead] = useState<{
    csv: VerifiedLucknowLead;
    crm: LeadRecord;
  } | null>(null);
  const [deviceIdInput, setDeviceIdInput] = useState('');
  const [demoDateInput, setDemoDateInput] = useState('');
  const [utrInput, setUtrInput] = useState('');
  const [planInput, setPlanInput] = useState<'' | '30d' | '180d' | '1Yr'>('');
  const [unlockInput, setUnlockInput] = useState<'locked' | 'unlocked'>('locked');
  const [modalError, setModalError] = useState<string | null>(null);
  const [savingMeta, setSavingMeta] = useState(false);
  const [copiedMsg2, setCopiedMsg2] = useState(false);
  const [pitchEditorOpen, setPitchEditorOpen] = useState(false);
  const [pitchDraft, setPitchDraft] = useState<string>(() => getCustomSalesTemplate('demo_pitch') ?? EXACT_WHATSAPP_PITCH);
  const [pitchIsCustom, setPitchIsCustom] = useState<boolean>(() => Boolean(getCustomSalesTemplate('demo_pitch')));

  // Map existing CRM leads by normalizedContact for instant dedup & linking
  const crmByPhone = useMemo(() => {
    const map = new Map<string, LeadRecord>();
    for (const lead of data.leads) {
      const digits = (lead.normalizedContact || lead.contactNumber || '').replace(/\D/g, '');
      if (digits) map.set(digits, lead);
      if (digits.length === 10) map.set(`91${digits}`, lead);
    }
    return map;
  }, [data.leads]);

  const importedCount = useMemo(() => {
    return LUCKNOW_VERIFIED_LEADS.filter((row) => crmByPhone.has(row.phone)).length;
  }, [crmByPhone]);

  const todayOutreachCount = useMemo(() => {
    return data.conversations.filter(
      (c) =>
        c.channel === 'whatsapp' &&
        (c.direction === 'outbound_draft' || c.direction === 'outbound_manual_sent') &&
        isCreatedToday(c.createdAt)
    ).length;
  }, [data.conversations]);

  const remainingCap = Math.max(0, DAILY_OUTBOUND_CAP - todayOutreachCount);

  const uniqueAreas = useMemo(() => {
    const set = new Set<string>();
    for (const row of LUCKNOW_VERIFIED_LEADS) {
      if (selectedBatch === 'ALL' || row.batch === selectedBatch) {
        if (row.area) set.add(row.area);
      }
    }
    return Array.from(set).sort();
  }, [selectedBatch]);

  const filteredRows = useMemo(() => {
    return LUCKNOW_VERIFIED_LEADS.filter((row) => {
      if (selectedBatch !== 'ALL' && row.batch !== selectedBatch) return false;
      if (areaFilter !== 'ALL' && row.area !== areaFilter) return false;
      if (categoryFilter !== 'ALL' && row.category !== categoryFilter) return false;
      return true;
    });
  }, [selectedBatch, areaFilter, categoryFilter]);

  const pendingByLeadKey = useMemo(() => {
    const set = new Set<string>();
    for (const cv of data.conversations) {
      if (cv.direction === 'outbound_draft' && cv.approvalStatus === 'pending_approval') {
        if (cv.leadId) set.add(`id:${cv.leadId}`);
        if (cv.shopName) set.add(`shop:${cv.shopName.trim().toLowerCase()}`);
      }
    }
    return set;
  }, [data.conversations]);

  const handleImportAll56 = async () => {
    setImporting(true);
    setNotice(null);
    const missing = LUCKNOW_VERIFIED_LEADS.filter((row) => !crmByPhone.has(row.phone));
    if (missing.length === 0) {
      setImporting(false);
      setNotice({
        kind: 'ok',
        text: t(
          'Sabhi 56 verified Lucknow leads pehle se CRM mein maujood hain (0 duplicates).',
          'सभी 56 सत्यापित लखनऊ लीड पहले से CRM में मौजूद हैं (0 डुप्लीकेट)।'
        ),
      });
      return;
    }

    setImportProgress({ done: 0, total: missing.length });
    let created = 0;
    let skipped = LUCKNOW_VERIFIED_LEADS.length - missing.length;
    try {
      for (const row of missing) {
        const digits = row.phone.replace(/\D/g, '');
        if (digits.length < 10 || crmByPhone.has(digits)) {
          skipped += 1;
          continue;
        }
        const { repairingAvailable, mobileSellingAvailable } = categoryFlags(row.category);
        const structuredNotes = upsertLucknowMeta(row.notes, {
          leadId: row.leadId,
          batch: row.batch,
          deviceIdLms: '',
          demoSentDate: '',
          utrNumber: '',
          licensePlan: '',
          unlockStatus: 'locked',
          photosOrder: '3923.png -> 3925.png -> 3926.png',
        });

        await createRecord('leads', {
          shopName: row.shopName.slice(0, 160),
          ownerName: (row.ownerName || 'Sir/Ji').slice(0, 120),
          contactNumber: digits.slice(0, 25),
          normalizedContact: digits,
          city: (row.city || 'Lucknow').slice(0, 100),
          area: row.area.slice(0, 120),
          shopCategory: row.category.slice(0, 80),
          repairingAvailable,
          mobileSellingAvailable,
          leadSource: 'Verified Lucknow CSV',
          publicInfoDate: todayISO(),
          consentStatus: 'unknown',
          leadScore: row.category === 'Repair + Sales' ? 88 : row.category === 'Repair-only' ? 82 : 70,
          followUpStatus: 'new',
          notes: structuredNotes.slice(0, 1950),
        });
        created += 1;
        setImportProgress({ done: created, total: missing.length });
      }

      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Verified 56 Lucknow Leads Imported', '56 सत्यापित लखनऊ लीड इम्पोर्ट हुए'),
        entityType: 'leads',
        summary: `Imported ${created} new verified Lucknow lead(s), skipped ${skipped} existing duplicate(s). Batches: Batch_1 (25), Batch_2 (25), Batch_3 (6).`,
        status: 'completed',
      });

      setNotice({
        kind: 'ok',
        text: t(
          `${created} verified Lucknow leads CRM mein zero-error import ho gaye! (${skipped} existing duplicates skip kiye gaye.)`,
          `${created} सत्यापित लखनऊ लीड CRM में बिना त्रुटि इम्पोर्ट हो गए! (${skipped} पहले से मौजूद डुप्लीकेट छोड़े गए।)`
        ),
      });
      await onChanged();
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : t('CSV import fail ho gaya.', 'CSV इम्पोर्ट विफल हो गया।'),
      });
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  };

  const handleQueueSelectedBatch = async () => {
    setQueuing(true);
    setNotice(null);
    if (remainingCap <= 0) {
      setQueuing(false);
      setNotice({
        kind: 'warn',
        text: t(
          `Aaj ki ${DAILY_OUTBOUND_CAP}/day safety limit poori ho chuki hai (${todayOutreachCount}/${DAILY_OUTBOUND_CAP}). Kal agla batch queue karein.`,
          `आज की ${DAILY_OUTBOUND_CAP}/दिन सुरक्षा सीमा पूरी हो चुकी है (${todayOutreachCount}/${DAILY_OUTBOUND_CAP})। कल अगला बैच कतार में जोड़ें।`
        ),
      });
      return;
    }

    const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];
    const activeApkUrl =
      activeApk?.downloadUrl && /^https:\/\//i.test(activeApk.downloadUrl.trim())
        ? activeApk.downloadUrl.trim()
        : undefined;

    let queued = 0;
    let skippedExisting = 0;
    let skippedMissingCrm = 0;
    let skippedInvalidPhone = 0;
    let blockedLandline = 0;

    try {
      for (const row of filteredRows) {
        if (queued >= remainingCap) break;
        const crm = crmByPhone.get(row.phone);
        if (!crm) {
          skippedMissingCrm += 1;
          continue;
        }
        if (crm.consentStatus === 'opted_out' || crm.followUpStatus === 'do_not_contact') {
          skippedExisting += 1;
          continue;
        }
        if (
          pendingByLeadKey.has(`id:${crm.id}`) ||
          pendingByLeadKey.has(`shop:${crm.shopName.trim().toLowerCase()}`)
        ) {
          skippedExisting += 1;
          continue;
        }
        const digits = (crm.normalizedContact || row.phone).replace(/\D/g, '');
        if (!digits || digits.length < 10) {
          skippedInvalidPhone += 1;
          continue;
        }
        if (!isMobileIndianNumber(digits)) {
          blockedLandline += 1;
          continue;
        }

        // Strict deterministic Direct-Template Message 1 (ZERO AI rewrite)
        const messageText = buildExactWhatsAppPitch({
          ownerName: crm.ownerName || row.ownerName,
          shopName: crm.shopName || row.shopName,
          area: crm.area || row.area,
          city: crm.city || row.city,
          demoApkUrl: activeApkUrl,
        });

        if (!messageText.trim()) continue;
        assertNoForbiddenDeviceId(messageText);

        await createRecord('conversations', {
          leadId: crm.id,
          shopName: crm.shopName.slice(0, 160),
          channel: 'whatsapp',
          direction: 'outbound_draft',
          messageText: messageText.slice(0, 4000),
          objectionTag: `Message 1 · ${row.batch} · 3923→3925→3926`.slice(0, 80),
          approvalStatus: 'pending_approval',
        });

        pendingByLeadKey.add(`id:${crm.id}`);
        pendingByLeadKey.add(`shop:${crm.shopName.trim().toLowerCase()}`);
        queued += 1;
      }

      if (queued > 0) {
        await logActivity({
          actorType: 'specialist_agent',
          actorName: 'Sales Agent (Direct Template)',
          action: t('Lucknow Batch Drafts Queued', 'लखनऊ बैच ड्राफ्ट कतार में जोड़े गए'),
          entityType: 'conversations',
          summary: `Queued ${queued} direct-template Message 1 draft(s) from ${selectedBatch} (media: 3923.png → 3925.png → 3926.png). Skipped: ${skippedExisting} existing, ${blockedLandline} landline, ${skippedMissingCrm} not yet imported.`,
          status: 'awaiting_approval',
        });
      }

      if (queued === 0 && skippedMissingCrm > 0) {
        setNotice({
          kind: 'warn',
          text: t(
            'Pehle upar "Import All 56 Leads" button dabayein, phir Batch drafts Approval Queue mein bhejein.',
            'पहले ऊपर "सभी 56 लीड इम्पोर्ट करें" बटन दबाएं, फिर बैच ड्राफ्ट अनुमोदन कतार में जोड़ें।'
          ),
        });
      } else {
        setNotice({
          kind: queued > 0 ? 'ok' : 'warn',
          text: t(
            `${queued} Message 1 direct-template drafts Approval Queue mein add hue (cap ${todayOutreachCount + queued}/${DAILY_OUTBOUND_CAP}). Skipped: ${skippedExisting} already queued, ${blockedLandline} landline (WhatsApp manual check), ${skippedInvalidPhone} invalid phone.`,
            `${queued} मैसेज 1 डायरेक्ट-टेम्पलेट ड्राफ्ट अनुमोदन कतार में जोड़े गए (सीमा ${todayOutreachCount + queued}/${DAILY_OUTBOUND_CAP})। छोड़े गए: ${skippedExisting} पहले से कतार में, ${blockedLandline} लैंडलाइन नंबर, ${skippedInvalidPhone} अमान्य फ़ोन।`
          ),
        });
      }

      await onChanged();
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : t('Batch queue error.', 'बैच कतार त्रुटि।'),
      });
    } finally {
      setQueuing(false);
    }
  };

  const openLicenseModal = (csv: VerifiedLucknowLead, crm: LeadRecord) => {
    const { meta } = parseLucknowMeta(crm.notes);
    setActiveLead({ csv, crm });
    setDeviceIdInput(meta.deviceIdLms ?? '');
    setDemoDateInput(meta.demoSentDate ?? '');
    setUtrInput(meta.utrNumber ?? '');
    setPlanInput(meta.licensePlan ?? '');
    setUnlockInput(meta.unlockStatus ?? 'locked');
    setModalError(null);
    setCopiedMsg2(false);
  };

  const handleSaveLicenseMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;
    setModalError(null);

    if (containsForbiddenDeviceId(deviceIdInput)) {
      setModalError(
        t(
          `Security Block: Developer demo Device ID (${FORBIDDEN_DEV_DEVICE_ID}) client ke record mein save karna sakht mana hai! Client ka asli LMS-XXXX-XXXX Device ID dalein.`,
          `सुरक्षा ब्लॉक: डेवलपर डेमो डिवाइस ID (${FORBIDDEN_DEV_DEVICE_ID}) क्लाइंट रिकॉर्ड में सेव करना सख्त मना है! क्लाइंट की असली LMS-XXXX-XXXX डिवाइस ID डालें।`
        )
      );
      return;
    }

    if (unlockInput === 'unlocked' && utrInput.trim().length < 6) {
      setModalError(
        t(
          'Manual UTR Gate: Bina valid UTR number (kam se kam 6 characters) ke license "unlocked" nahi kiya ja sakta.',
          'मैनुअल UTR गेट: सही UTR नंबर (कम से कम 6 अक्षर) डाले बिना लाइसेंस "unlocked" नहीं किया जा सकता।'
        )
      );
      return;
    }

    setSavingMeta(true);
    try {
      const nextNotes = upsertLucknowMeta(activeLead.crm.notes, {
        leadId: activeLead.csv.leadId,
        batch: activeLead.csv.batch,
        deviceIdLms: deviceIdInput.trim().toUpperCase(),
        demoSentDate: demoDateInput.trim(),
        utrNumber: utrInput.trim(),
        licensePlan: planInput,
        unlockStatus: unlockInput,
        photosOrder: '3923.png -> 3925.png -> 3926.png',
      });

      await updateRecord('leads', activeLead.crm.id, { notes: nextNotes });
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Client CRM License Updated', 'क्लाइंट CRM लाइसेंस अपडेट हुआ'),
        entityType: 'leads',
        entityId: activeLead.crm.id,
        summary: `${activeLead.csv.leadId} ${activeLead.crm.shopName} · Plan: ${planInput || '—'} · Unlock: ${unlockInput} · UTR: ${utrInput.trim() ? 'entered' : 'pending'}`,
        status: 'completed',
      });
      await onChanged();
      setActiveLead(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : t('Save fail hua.', 'सेव विफल हुआ।'));
    } finally {
      setSavingMeta(false);
    }
  };

  const renderedMsg2 = useMemo(() => {
    if (!activeLead) return '';
    if (containsForbiddenDeviceId(deviceIdInput)) return '';
    return buildOfficialDeliveryNotice({
      shopName: activeLead.crm.shopName,
      clientDeviceId: deviceIdInput.trim() || '',
      planLabel:
        planInput === '30d'
          ? 'Monthly Plan — ₹499 (30 din)'
          : planInput === '180d'
            ? '6-Monthly Plan — ₹2,499 (180 din)'
            : planInput === '1Yr'
              ? 'Annual License — 1 Year'
              : 'Monthly ₹499 (30d) / 6-Monthly ₹2,499 (180d)',
      upiId: OFFICIAL_UPI_ID,
    });
  }, [activeLead, deviceIdInput, planInput]);

  const handleQueueMessage2 = async () => {
    if (!activeLead) return;
    if (containsForbiddenDeviceId(deviceIdInput)) {
      setModalError(
        t(
          `Security Block: ${FORBIDDEN_DEV_DEVICE_ID} client ko nahi bheja ja sakta.`,
          `सुरक्षा ब्लॉक: ${FORBIDDEN_DEV_DEVICE_ID} क्लाइंट को नहीं भेजा जा सकता।`
        )
      );
      return;
    }
    if (!renderedMsg2.trim()) return;
    setSavingMeta(true);
    setModalError(null);
    try {
      assertNoForbiddenDeviceId(renderedMsg2);
      await createRecord('conversations', {
        leadId: activeLead.crm.id,
        shopName: activeLead.crm.shopName.slice(0, 160),
        channel: 'whatsapp',
        direction: 'outbound_draft',
        messageText: renderedMsg2.slice(0, 4000),
        objectionTag: 'Message 2 · Official Delivery Notice',
        approvalStatus: 'pending_approval',
      });
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Message 2 Draft Queued', 'मैसेज 2 ड्राफ्ट कतार में जोड़ा गया'),
        entityType: 'conversations',
        entityId: activeLead.crm.id,
        summary: `Official Delivery & Support Notice drafted for ${activeLead.crm.shopName} (awaiting admin approval).`,
        status: 'awaiting_approval',
      });
      setNotice({
        kind: 'ok',
        text: t(
          `${activeLead.crm.shopName}: Message 2 (Official Delivery & Support Notice) Approval Queue mein save ho gaya.`,
          `${activeLead.crm.shopName}: मैसेज 2 (आधिकारिक डिलीवरी व सपोर्ट नोटिस) अनुमोदन कतार में सेव हो गया।`
        ),
      });
      setActiveLead(null);
      await onChanged();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : t('Draft save fail hua.', 'ड्राफ्ट सेव विफल हुआ।'));
    } finally {
      setSavingMeta(false);
    }
  };

  const handleCopyMsg2 = async () => {
    if (!renderedMsg2) return;
    try {
      await navigator.clipboard.writeText(renderedMsg2);
      setCopiedMsg2(true);
      window.setTimeout(() => setCopiedMsg2(false), 2000);
    } catch {
      // clipboard fallback ignored safely
    }
  };

  const batchCounts = useMemo(() => {
    const map: Record<LucknowBatchId, { total: number; imported: number }> = {
      Batch_1: { total: 0, imported: 0 },
      Batch_2: { total: 0, imported: 0 },
      Batch_3: { total: 0, imported: 0 },
    };
    for (const row of LUCKNOW_VERIFIED_LEADS) {
      map[row.batch].total += 1;
      if (crmByPhone.has(row.phone)) map[row.batch].imported += 1;
    }
    return map;
  }, [crmByPhone]);

  return (
    <section className="rounded-2xl border border-gold-500/35 bg-navy-950/90 overflow-hidden shadow-lg">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800/90 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-gradient-to-r from-obsidian/90 via-navy-950 to-obsidian/90">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Database className="w-4 h-4 text-gold-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-50">
              {t(
                'Verified Lucknow CSV Queue (56 Shops · Direct-Template Mode)',
                'सत्यापित लखनऊ CSV कतार (56 दुकानें · डायरेक्ट-टेम्पलेट मोड)'
              )}
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
              {importedCount}/56 {t('in CRM', 'CRM में')}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {t(
              'Zero-error direct template mode — Message 1 AI rewrite ke bina {shop_name} aur {area} fill hota hai. LMS-3787-B8E3 blocked.',
              'जीरो-त्रुटि डायरेक्ट टेम्पलेट मोड — मैसेज 1 बिना AI रीराइट के {shop_name} और {area} भरता है। LMS-3787-B8E3 ब्लॉक।'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-md border border-gold-500/35 bg-gold-500/10 text-gold-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t(`Daily Cap: ${todayOutreachCount}/${DAILY_OUTBOUND_CAP}`, `दैनिक सीमा: ${todayOutreachCount}/${DAILY_OUTBOUND_CAP}`)}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-md border border-rose-500/35 bg-rose-500/10 text-rose-200">
            <ShieldAlert className="w-3.5 h-3.5" />
            {t(`${FORBIDDEN_DEV_DEVICE_ID} Blocked`, `${FORBIDDEN_DEV_DEVICE_ID} ब्लॉक`)}
          </span>
        </div>
      </div>

      {/* Media Order Strip + Main Actions */}
      <div className="px-5 py-3.5 border-b border-slate-800/80 bg-obsidian/55 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
          <ImageIcon className="w-4 h-4 text-gold-400 shrink-0" />
          <span className="font-semibold text-gold-300">
            {t('Message 1 Media Order:', 'मैसेज 1 मीडिया क्रम:')}
          </span>
          {LUCKNOW_OUTREACH_MEDIA_ORDER.map((m, idx) => (
            <React.Fragment key={m.file}>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-700 bg-navy-950 font-mono text-[11px] text-slate-200">
                <strong className="text-gold-300">{idx + 1}.</strong> {m.file}
                <span className="hidden sm:inline font-sans text-slate-400">
                  ({t(m.label, m.labelHi)})
                </span>
              </span>
              {idx < LUCKNOW_OUTREACH_MEDIA_ORDER.length - 1 && (
                <span className="text-slate-500">→</span>
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPitchDraft(getCustomSalesTemplate('demo_pitch') ?? EXACT_WHATSAPP_PITCH);
              setPitchIsCustom(Boolean(getCustomSalesTemplate('demo_pitch')));
              setPitchEditorOpen((v) => !v);
            }}
            className={btnSecondaryClass}
          >
            <Edit3 className="w-4 h-4 text-gold-400" />
            <span>
              {pitchEditorOpen
                ? t('Pitch Band Karein', 'पिच बंद करें')
                : pitchIsCustom
                  ? t('Custom Pitch Badlein', 'कस्टम पिच बदलें')
                  : t('Pitch Badlein', 'पिच बदलें')}
            </span>
          </button>

          <button
            type="button"
            disabled={importing || importedCount === LUCKNOW_VERIFIED_LEADS.length}
            onClick={() => void handleImportAll56()}
            className={btnSecondaryClass}
          >
            <Database className="w-4 h-4 text-gold-400" />
            <span>
              {importing && importProgress
                ? t(
                    `Importing ${importProgress.done}/${importProgress.total}...`,
                    `इम्पोर्ट हो रहा ${importProgress.done}/${importProgress.total}...`
                  )
                : importedCount === LUCKNOW_VERIFIED_LEADS.length
                  ? t('All 56 Leads Imported', 'सभी 56 लीड इम्पोर्टेड')
                  : t(
                      `Import 56 Leads (${56 - importedCount} Left)`,
                      `56 लीड इम्पोर्ट करें (${56 - importedCount} बाकी)`
                    )}
            </span>
          </button>

          <button
            type="button"
            disabled={queuing || importedCount === 0 || remainingCap === 0}
            onClick={() => void handleQueueSelectedBatch()}
            className={btnPrimaryClass}
          >
            <Send className="w-4 h-4" />
            <span>
              {queuing
                ? t('Queuing Drafts...', 'ड्राफ्ट जुड़ रहे हैं...')
                : t(
                    `Queue ${selectedBatch === 'ALL' ? 'Filtered' : selectedBatch} (Max ${Math.min(remainingCap, filteredRows.length)})`,
                    `${selectedBatch === 'ALL' ? 'फ़िल्टर किए' : selectedBatch} ड्राफ्ट जोड़ें (अधिकतम ${Math.min(remainingCap, filteredRows.length)})`
                  )}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Manual Message 1 Pitch Editor */}
      {pitchEditorOpen && (
        <div className="px-5 py-4 border-b border-gold-500/30 bg-obsidian/85 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-gold-300">
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t('Message 1 WhatsApp Pitch (Manual Edit)', 'मैसेज 1 WhatsApp पिच (अपने हाथ से बदलें)')}</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              Tags: {'{shop_name}'} · {'{area}'} · {'{owner_name}'} · {'{city}'}
            </span>
          </div>
          <textarea
            rows={8}
            value={pitchDraft}
            onChange={(e) => setPitchDraft(e.target.value)}
            className={`${inputClass} font-sans text-xs leading-relaxed`}
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={!pitchIsCustom}
              onClick={() => {
                resetCustomSalesTemplate('demo_pitch');
                setPitchDraft(EXACT_WHATSAPP_PITCH);
                setPitchIsCustom(false);
                setNotice({
                  kind: 'ok',
                  text: t('Default Message 1 pitch wapas set ho gaya.', 'डिफ़ॉल्ट मैसेज 1 पिच वापस सेट हो गया।'),
                });
              }}
              className={`${btnSecondaryClass} disabled:opacity-45`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Default Wapas Laayein', 'डिफ़ॉल्ट वापस लाएँ')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (containsForbiddenDeviceId(pitchDraft)) {
                  setNotice({
                    kind: 'err',
                    text: t(
                      `Security Block: ${FORBIDDEN_DEV_DEVICE_ID} pitch mein save nahi ho sakta.`,
                      `सुरक्षा ब्लॉक: ${FORBIDDEN_DEV_DEVICE_ID} पिच में सेव नहीं हो सकता।`
                    ),
                  });
                  return;
                }
                saveCustomSalesTemplate('demo_pitch', pitchDraft);
                setPitchIsCustom(true);
                setPitchEditorOpen(false);
                setNotice({
                  kind: 'ok',
                  text: t(
                    'Custom Message 1 pitch save ho gaya! Ab sabhi batch drafts aur Share buttons yahi pitch bhejenge.',
                    'कस्टम मैसेज 1 पिच सेव हो गया! अब सभी बैच ड्राफ्ट और शेयर बटन यही पिच भेजेंगे।'
                  ),
                });
              }}
              className={btnPrimaryClass}
            >
              <Save className="w-4 h-4" />
              <span>{t('Pitch Save Karein', 'पिच सेव करें')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Photo Attach / Upload Kit (3923 / 3925 / 3926 persisted in IndexedDB) */}
      <div className="px-5 py-3 border-b border-slate-800/80 bg-navy-950/60">
        <WhatsAppMediaKit />
      </div>

      {notice && (
        <div
          className={`mx-5 mt-3 rounded-lg border px-4 py-2.5 text-xs flex items-start justify-between gap-3 ${
            notice.kind === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
              : notice.kind === 'warn'
                ? 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="underline shrink-0 cursor-pointer"
          >
            {t('Band', 'बंद')}
          </button>
        </div>
      )}

      {/* Batch Tabs + Area / Category Filters */}
      <div className="px-5 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-800/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedBatch('ALL');
              setAreaFilter('ALL');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              selectedBatch === 'ALL'
                ? 'bg-gold-500/20 border-gold-400 text-gold-200'
                : 'bg-obsidian/70 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            {t('All', 'सभी')} (56)
          </button>
          {LUCKNOW_BATCH_META.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setSelectedBatch(b.id);
                setAreaFilter('ALL');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                selectedBatch === b.id
                  ? 'bg-gold-500/20 border-gold-400 text-gold-200'
                  : 'bg-obsidian/70 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              {t(b.label, b.labelHi)} ({batchCounts[b.id].imported}/{b.count}) ·{' '}
              <span className="font-mono text-[10px] opacity-80">{b.range.replace(' to ', '–')}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label={t('Filter by area', 'एरिया चुनें')}
            className={`${inputClass} !py-1.5 !text-xs w-40`}
          >
            <option value="ALL">{t('All Areas', 'सभी एरिया')}</option>
            {uniqueAreas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | LucknowCategory)}
            aria-label={t('Filter by category', 'कैटेगरी चुनें')}
            className={`${inputClass} !py-1.5 !text-xs w-36`}
          >
            <option value="ALL">{t('All Categories', 'सभी श्रेणियाँ')}</option>
            <option value="Repair-only">Repair-only</option>
            <option value="Repair + Sales">Repair + Sales</option>
            <option value="Sales-only">Sales-only</option>
          </select>
        </div>
      </div>

      {/* Compact Responsive Batch Table */}
      <div className={`overflow-x-auto ${compact ? 'max-h-72 overflow-y-auto' : 'max-h-[420px] overflow-y-auto'}`}>
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 bg-navy-950 border-b border-slate-800 text-slate-400">
            <tr>
              <th className="py-2.5 px-4 font-medium">Lead ID</th>
              <th className="py-2.5 px-3 font-medium">{t('Shop & Area', 'दुकान व एरिया')}</th>
              <th className="py-2.5 px-3 font-medium">{t('Phone', 'फ़ोन')}</th>
              <th className="py-2.5 px-3 font-medium">{t('Category', 'कैटेगरी')}</th>
              <th className="py-2.5 px-3 font-medium">{t('Status / License', 'स्थिति / लाइसेंस')}</th>
              <th className="py-2.5 px-4 font-medium text-right">{t('Action', 'एक्शन')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filteredRows.map((row) => {
              const crm = crmByPhone.get(row.phone);
              const meta = crm ? parseLucknowMeta(crm.notes).meta : null;
              const isQueued = crm
                ? pendingByLeadKey.has(`id:${crm.id}`) ||
                  pendingByLeadKey.has(`shop:${crm.shopName.trim().toLowerCase()}`)
                : false;
              const mobileOk = isMobileIndianNumber(row.phone);

              return (
                <tr key={row.leadId} className="hover:bg-navy-900/45 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-gold-300 whitespace-nowrap">
                    <div>{row.leadId}</div>
                    <div className="text-[10px] text-slate-500">{row.batch}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-slate-100">{row.shopName}</div>
                    <div className="text-[11px] text-slate-400">
                      {row.area}, {row.city}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                    <span className={mobileOk ? 'text-slate-200' : 'text-amber-300'}>
                      {row.phone}
                    </span>
                    {!mobileOk && (
                      <div className="inline-flex items-center gap-1 ml-1 text-[10px] text-amber-300 font-sans">
                        <AlertTriangle className="w-3 h-3" />
                        {t('Landline', 'लैंडलाइन')}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-slate-300">
                    {row.category}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {!crm ? (
                      <span className="text-slate-500">{t('Not imported', 'इम्पोर्ट बाकी')}</span>
                    ) : meta?.unlockStatus === 'unlocked' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                        <Unlock className="w-3 h-3" />
                        {t('Unlocked', 'अनलॉक्ड')} {meta.licensePlan ? `(${meta.licensePlan})` : ''}
                      </span>
                    ) : isQueued ? (
                      <span className="inline-flex items-center gap-1 text-gold-300 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        {t('In Approval Queue', 'अनुमोदन कतार में')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Lock className="w-3 h-3 text-slate-500" />
                        {t('CRM · Locked', 'CRM · लॉक्ड')}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    {crm ? (
                      <button
                        type="button"
                        onClick={() => openLicenseModal(row, crm)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gold-500/35 bg-gold-500/10 hover:bg-gold-500/20 text-[11px] font-medium text-gold-200 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>{t('License / Msg 2', 'लाइसेंस / Msg 2')}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Per-lead CRM License & Message 2 Modal */}
      <Modal
        open={Boolean(activeLead)}
        onClose={() => setActiveLead(null)}
        title={
          activeLead
            ? `${activeLead.csv.leadId} — ${activeLead.crm.shopName}`
            : ''
        }
      >
        {activeLead && (
          <form onSubmit={handleSaveLicenseMeta} className="space-y-4">
            <div className="rounded-lg border border-slate-800 bg-obsidian p-3 text-xs text-slate-300 space-y-1">
              <div>
                <strong className="text-slate-100">{t('Phone:', 'फ़ोन:')}</strong>{' '}
                <span className="font-mono">{activeLead.crm.contactNumber}</span> ·{' '}
                <strong className="text-slate-100">{t('Batch:', 'बैच:')}</strong>{' '}
                {activeLead.csv.batch}
              </div>
              <div>
                <strong className="text-slate-100">{t('Media Order:', 'मीडिया क्रम:')}</strong>{' '}
                3923.png → 3925.png → 3926.png
              </div>
              <div className="text-amber-300">
                {t(
                  `Hard Guardrail: Client ke liye sirf asli Device ID dalein (${FORBIDDEN_DEV_DEVICE_ID} auto-blocked). Unlock tabhi hoga jab UTR verification complete ho.`,
                  `सुरक्षा नियम: क्लाइंट के लिए केवल असली डिवाइस ID डालें (${FORBIDDEN_DEV_DEVICE_ID} ऑटो-ब्लॉक्ड)। अनलॉक तभी होगा जब UTR सत्यापन पूरा हो।`
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t('Client Device ID (LMS-XXXX-XXXX)', 'क्लाइंट डिवाइस ID (LMS-XXXX-XXXX)')}>
                <input
                  type="text"
                  value={deviceIdInput}
                  onChange={(e) => setDeviceIdInput(e.target.value)}
                  placeholder="LMS-XXXX-XXXX"
                  className={inputClass}
                />
              </Field>
              <Field label={t('Demo Sent Date', 'डेमो भेजने की तारीख')}>
                <input
                  type="date"
                  value={demoDateInput}
                  onChange={(e) => setDemoDateInput(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label={t('UTR Number (Manual Verification)', 'UTR नंबर (मैनुअल सत्यापन)')}>
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder={t('Payment ke baad UTR dalein', 'भुगतान के बाद UTR डालें')}
                  className={inputClass}
                />
              </Field>
              <Field label={t('License Plan', 'लाइसेंस प्लान')}>
                <select
                  value={planInput}
                  onChange={(e) => setPlanInput(e.target.value as '' | '30d' | '180d' | '1Yr')}
                  className={inputClass}
                >
                  <option value="">{t('Select Plan', 'प्लान चुनें')}</option>
                  <option value="30d">30d — Monthly (₹499)</option>
                  <option value="180d">180d — 6-Monthly (₹2,499)</option>
                  <option value="1Yr">1Yr — Annual License</option>
                </select>
              </Field>
            </div>

            <Field label={t('Unlock Status (Manual UTR Gate)', 'अनलॉक स्थिति (मैनुअल UTR गेट)')}>
              <select
                value={unlockInput}
                onChange={(e) => setUnlockInput(e.target.value as 'locked' | 'unlocked')}
                className={inputClass}
              >
                <option value="locked">{t('Locked (Default / Trial)', 'लॉक्ड (डिफ़ॉल्ट / ट्रायल)')}</option>
                <option value="unlocked">{t('Unlocked (UTR Verified Only)', 'अनलॉक्ड (केवल UTR सत्यापित)')}</option>
              </select>
            </Field>

            {modalError && (
              <div className="rounded-lg border border-rose-500/45 bg-rose-950/55 px-3 py-2 text-xs text-rose-200">
                {modalError}
              </div>
            )}

            {/* Message 2 Preview & Actions */}
            <div className="rounded-lg border border-gold-500/30 bg-obsidian/80 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gold-300">
                  {t(
                    'Message 2 — Official Delivery & Support Notice (Client Confirmation Ke Baad)',
                    'मैसेज 2 — आधिकारिक डिलीवरी व सपोर्ट नोटिस (क्लाइंट कन्फर्मेशन के बाद)'
                  )}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!renderedMsg2}
                    onClick={() => void handleCopyMsg2()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-navy-950 text-[11px] text-slate-200 hover:border-gold-400 cursor-pointer disabled:opacity-50"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedMsg2 ? t('Copied!', 'कॉपी हुआ!') : t('Copy Msg 2', 'Msg 2 कॉपी')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const msg1 = buildExactWhatsAppPitch({
                        ownerName: activeLead.crm.ownerName,
                        shopName: activeLead.crm.shopName,
                        area: activeLead.crm.area,
                        city: activeLead.crm.city,
                      });
                      const res = await sharePitchWithPhotos({
                        text: msg1,
                        phone: activeLead.crm.contactNumber,
                        title: activeLead.crm.shopName,
                      });
                      if (res.mode === 'text_only') {
                        setNotice({
                          kind: 'warn',
                          text: t(
                            'Msg 1 copy ho gaya! Photo bhi saath bhejne ke liye upar "WhatsApp Pitch Photo Attach Kit" mein photo upload karein.',
                            'Msg 1 कॉपी हो गया! फ़ोटो साथ भेजने के लिए ऊपर "व्हाट्सएप पिच फ़ोटो अटैच किट" में फ़ोटो अपलोड करें।'
                          ),
                        });
                      } else if (res.mode === 'desktop_fallback') {
                        setNotice({
                          kind: 'ok',
                          text: t(
                            `${res.photoCount} photo download ho gaye aur Msg 1 copy ho gaya! WhatsApp chat mein photo 1→2→3 order mein attach karke bhej dein.`,
                            `${res.photoCount} फ़ोटो डाउनलोड हो गए और Msg 1 कॉपी हो गया! WhatsApp चैट में फ़ोटो 1→2→3 क्रम में जोड़कर भेजें।`
                          ),
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gold-500/40 bg-gold-500/15 text-[11px] text-gold-200 hover:bg-gold-500/25 cursor-pointer"
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>{t('Share Photo + Msg 1', 'फ़ोटो + Msg 1 शेयर')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingMeta || !renderedMsg2}
                    onClick={() => void handleQueueMessage2()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-500/15 text-[11px] text-emerald-200 hover:bg-emerald-500/25 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>{t('Queue Msg 2 Draft', 'Msg 2 ड्राफ्ट जोड़ें')}</span>
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-300 max-h-40 overflow-y-auto leading-relaxed">
                {renderedMsg2 ||
                  t(
                    `Blocked: ${FORBIDDEN_DEV_DEVICE_ID} client ko nahi bheja ja sakta.`,
                    `ब्लॉक्ड: ${FORBIDDEN_DEV_DEVICE_ID} क्लाइंट को नहीं भेजा जा सकता।`
                  )}
              </pre>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                className={btnSecondaryClass}
              >
                {t('Cancel', 'रद्द करें')}
              </button>
              <button type="submit" disabled={savingMeta} className={btnPrimaryClass}>
                {savingMeta ? t('Saving...', 'सेव हो रहा...') : t('Save Client Record', 'रिकॉर्ड सेव करें')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
