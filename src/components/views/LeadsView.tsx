import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Upload,
  Search,
  Sparkles,
  Edit2,
  Store,
  Trash2,
  Globe,
  Settings2,
  CheckCircle2,
  Archive,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';
import type {
  BookingRequestType,
  ConsentStatus,
  DealerDataset,
  FollowUpStatus,
  LeadRecord,
  PublicBookingRecord,
  PublicStoreConfig,
} from '../../types';
import { auth } from '../../lib/firebase';
import {
  callAuthorizedApi,
  formatDate,
  formatDateTime,
  normalizeContact,
  parseBoolCell,
  parseCsvLine,
  todayISO,
} from '../../lib/utils';
import { createRecord, deleteRecord, logActivity, updateRecord } from '../../lib/firestoreService';
import { assertNoForbiddenDeviceId, buildExactWhatsAppPitch } from '../../config/productFeatures';
import { normalizeIndianPhone } from '../../lib/acquisitionPipeline';
import { LucknowBatchQueuePanel } from '../LucknowBatchQueuePanel';
import { useLanguage } from '../../lib/i18n';
import {
  PageHeader,
  EmptyState,
  Modal,
  Field,
  StatusText,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
  btnDangerClass,
} from '../ui/Shared';

interface LeadsViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

const EMPTY_FORM = {
  shopName: '',
  ownerName: '',
  contactNumber: '',
  city: '',
  area: '',
  shopCategory: 'Mobile Retail & Repair',
  repairingAvailable: false,
  mobileSellingAvailable: true,
  leadSource: 'Manual Entry',
  publicInfoDate: todayISO(),
  consentStatus: 'unknown' as ConsentStatus,
  leadScore: 0,
  followUpStatus: 'new' as FollowUpStatus,
  nextFollowUpDate: '',
  notes: '',
};

export function LeadsView({ data, onChanged }: LeadsViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [csvOpen, setCsvOpen] = useState(false);
  const [csvReport, setCsvReport] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [scoringId, setScoringId] = useState<string | null>(null);
  const [draftingPitchId, setDraftingPitchId] = useState<string | null>(null);
  const [scoreMessage, setScoreMessage] = useState<string | null>(null);

  const [bookings, setBookings] = useState<PublicBookingRecord[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingBusyId, setBookingBusyId] = useState<string | null>(null);
  const [bookingNotice, setBookingNotice] = useState<string | null>(null);

  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [storeSaving, setStoreSaving] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [storeSavedMsg, setStoreSavedMsg] = useState<string | null>(null);
  const [storeConfig, setStoreConfig] = useState<PublicStoreConfig>({
    bookingWhatsappNumber: '917310208896',
    heroVideoUrl: '',
    pricingDisplayNote: '',
    trialDays: 10,
    supportNote: '',
  });

  const loadBookings = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    setBookingsLoading(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/bookings', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) return;
      const json = (await res.json()) as { bookings?: PublicBookingRecord[] };
      if (Array.isArray(json.bookings)) {
        setBookings(json.bookings);
      }
    } catch {
      // Silent fallback if endpoint temporarily unreachable
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  const loadStoreConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/store-config');
      if (!res.ok) return;
      const json = (await res.json()) as { config?: PublicStoreConfig };
      if (json.config) {
        setStoreConfig(json.config);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadBookings();
    void loadStoreConfig();
  }, [loadBookings, loadStoreConfig]);

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === 'pending'),
    [bookings]
  );

  const bookingTypeLabel = (type: BookingRequestType) => {
    if (type === 'free_trial_demo') return t('10-Din Free Trial', '10-दिन फ्री ट्रायल');
    if (type === 'buy_subscription') return t('Buy / Subscription', 'खरीदें / सब्सक्रिप्शन');
    return t('Callback Request', 'कॉल-बैक अनुरोध');
  };

  const normalizedSet = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of data.leads) {
      map.set(l.normalizedContact, l.id);
    }
    return map;
  }, [data.leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.leads.filter((l) => {
      if (statusFilter !== 'all' && l.followUpStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        l.shopName.toLowerCase().includes(q) ||
        l.ownerName.toLowerCase().includes(q) ||
        l.contactNumber.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.area.toLowerCase().includes(q)
      );
    });
  }, [data.leads, search, statusFilter]);

  const openCreate = () => {
    setEditingLead(null);
    setForm({ ...EMPTY_FORM, publicInfoDate: todayISO() });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (lead: LeadRecord) => {
    setEditingLead(lead);
    setForm({
      shopName: lead.shopName,
      ownerName: lead.ownerName,
      contactNumber: lead.contactNumber,
      city: lead.city,
      area: lead.area,
      shopCategory: lead.shopCategory,
      repairingAvailable: lead.repairingAvailable,
      mobileSellingAvailable: lead.mobileSellingAvailable,
      leadSource: lead.leadSource,
      publicInfoDate: lead.publicInfoDate,
      consentStatus: lead.consentStatus,
      leadScore: lead.leadScore,
      followUpStatus: lead.followUpStatus,
      nextFollowUpDate: lead.nextFollowUpDate ?? '',
      notes: lead.notes,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const normalized = normalizeContact(form.contactNumber);
    if (normalized.length < 7 || normalized.length > 20) {
      setFormError(t('Kam se kam 7 digits ka sahi contact number dalein.', 'कम से कम 7 अंकों का सही संपर्क नंबर डालें।'));
      return;
    }

    const existingId = normalizedSet.get(normalized);
    if (existingId && existingId !== editingLead?.id) {
      setFormError(
        t(
          `Duplicate block: is number (${normalized}) ki lead pehle se maujood hai.`,
          `डुप्लीकेट रोका गया: इस नंबर (${normalized}) की लीड पहले से मौजूद है।`
        )
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        shopName: form.shopName.trim().slice(0, 160),
        ownerName: form.ownerName.trim().slice(0, 120),
        contactNumber: form.contactNumber.trim().slice(0, 25),
        normalizedContact: normalized,
        city: form.city.trim().slice(0, 100),
        area: form.area.trim().slice(0, 120),
        shopCategory: form.shopCategory.trim().slice(0, 80),
        repairingAvailable: Boolean(form.repairingAvailable),
        mobileSellingAvailable: Boolean(form.mobileSellingAvailable),
        leadSource: form.leadSource.trim().slice(0, 100),
        publicInfoDate: form.publicInfoDate.trim().slice(0, 32),
        consentStatus: form.consentStatus,
        leadScore: Math.max(0, Math.min(100, Math.round(Number(form.leadScore) || 0))),
        followUpStatus: form.followUpStatus,
        notes: form.notes.trim().slice(0, 2000),
        nextFollowUpDate: form.nextFollowUpDate.trim().slice(0, 32),
      };

      if (editingLead) {
        await updateRecord('leads', editingLead.id, payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Lead updated',
          entityType: 'leads',
          entityId: editingLead.id,
          summary: `Updated lead ${payload.shopName} (${payload.followUpStatus}).`,
          status: 'completed',
        });
      } else {
        const id = await createRecord('leads', payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Lead created',
          entityType: 'leads',
          entityId: id,
          summary: `Added lead ${payload.shopName} from ${payload.leadSource || 'manual entry'}.`,
          status: 'completed',
        });
      }
      setModalOpen(false);
      await onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('Lead save nahi ho payi.', 'लीड सेव नहीं हो पाई।'));
    } finally {
      setSaving(false);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setCsvReport(null);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setCsvReport(t('CSV me header row aur kam se kam ek data row honi chahiye.', 'CSV में हेडर रो और कम से कम एक डेटा रो होनी चाहिए।'));
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const idxOf = (keys: string[]) => headers.findIndex((h) => keys.includes(h));

      const iShop = idxOf(['shopname', 'shop', 'name', 'businessname']);
      const iOwner = idxOf(['ownername', 'owner', 'contactperson']);
      const iPhone = idxOf(['contactnumber', 'phone', 'mobile', 'contact', 'number']);
      const iCity = idxOf(['city', 'town']);
      const iArea = idxOf(['area', 'locality', 'address']);
      const iCategory = idxOf(['shopcategory', 'category']);
      const iRepair = idxOf(['repairingavailable', 'repairing', 'repair']);
      const iSell = idxOf(['mobilesellingavailable', 'mobileselling', 'selling']);
      const iSource = idxOf(['leadsource', 'source']);
      const iDate = idxOf(['publicinfodate', 'collecteddate', 'date']);
      const iNotes = idxOf(['notes', 'remarks']);

      if (iShop < 0 || iPhone < 0) {
        setCsvReport(t('Zaroori CSV columns missing hain: shopName aur contactNumber lazmi hain.', 'ज़रूरी CSV कॉलम नहीं मिले: shopName और contactNumber अनिवार्य हैं।'));
        return;
      }

      const seen = new Set(normalizedSet.keys());
      let added = 0;
      let duplicates = 0;
      let skipped = 0;

      for (let i = 1; i < Math.min(lines.length, 101); i++) {
        const cols = parseCsvLine(lines[i]);
        const shopName = (cols[iShop] ?? '').trim();
        const contactNumber = (cols[iPhone] ?? '').trim();
        const normalized = normalizeContact(contactNumber);

        if (!shopName || normalized.length < 7) {
          skipped++;
          continue;
        }
        if (seen.has(normalized)) {
          duplicates++;
          continue;
        }
        seen.add(normalized);

        await createRecord('leads', {
          shopName: shopName.slice(0, 160),
          ownerName: (iOwner >= 0 ? cols[iOwner] ?? '' : '').slice(0, 120),
          contactNumber: contactNumber.slice(0, 25),
          normalizedContact: normalized,
          city: (iCity >= 0 ? cols[iCity] ?? '' : '').slice(0, 100),
          area: (iArea >= 0 ? cols[iArea] ?? '' : '').slice(0, 120),
          shopCategory: (iCategory >= 0 ? cols[iCategory] ?? '' : 'Mobile Shop').slice(0, 80),
          repairingAvailable: iRepair >= 0 ? parseBoolCell(cols[iRepair]) : false,
          mobileSellingAvailable: iSell >= 0 ? parseBoolCell(cols[iSell]) : true,
          leadSource: (iSource >= 0 ? cols[iSource] ?? '' : 'CSV Import').slice(0, 100),
          publicInfoDate: (iDate >= 0 && cols[iDate] ? cols[iDate] : todayISO()).slice(0, 32),
          consentStatus: 'unknown',
          leadScore: 0,
          followUpStatus: 'new',
          notes: (iNotes >= 0 ? cols[iNotes] ?? '' : '').slice(0, 2000),
          nextFollowUpDate: '',
        });
        added++;
      }

      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: 'CSV lead import',
        entityType: 'leads',
        summary: `Imported ${added} lead(s), blocked ${duplicates} duplicate(s), skipped ${skipped} invalid row(s).`,
        status: 'completed',
      });
      setCsvReport(
        t(
          `${added} nayi lead import hui. ${duplicates} duplicate block hui. ${skipped} galat rows skip hui.`,
          `${added} नई लीड इम्पोर्ट हुईं। ${duplicates} डुप्लीकेट रोकी गईं। ${skipped} गलत पंक्तियाँ छोड़ी गईं।`
        )
      );
      await onChanged();
    } catch (err) {
      setCsvReport(err instanceof Error ? err.message : t('CSV file read nahi ho payi.', 'CSV फ़ाइल पढ़ी नहीं जा सकी।'));
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleAiScore = async (lead: LeadRecord) => {
    setScoringId(lead.id);
    setScoreMessage(null);
    try {
      const res = await callAuthorizedApi<{
        outputText: string;
        structured?: { score: number; suggestedStatus: FollowUpStatus; reasoning: string };
      }>('/api/ai/agent/lead_scoring', {
        prompt: 'Score this real mobile shop lead and explain the reasoning concisely.',
        language: lang,
        context: {
          shopName: lead.shopName,
          ownerName: lead.ownerName,
          city: lead.city,
          area: lead.area,
          shopCategory: lead.shopCategory,
          repairingAvailable: lead.repairingAvailable,
          mobileSellingAvailable: lead.mobileSellingAvailable,
          leadSource: lead.leadSource,
          consentStatus: lead.consentStatus,
          notes: lead.notes,
        },
        productContext: data.productSettings,
      });

      await createRecord('agent_runs', {
        agentRole: 'lead_scoring',
        inputSummary: `Lead scoring for ${lead.shopName} (${lead.contactNumber})`,
        outputText: res.outputText.slice(0, 12000),
        executionStatus: 'awaiting_approval',
        humanApprovalRequired: true,
        approvalStatus: 'pending',
        relatedEntityId: lead.id,
      });

      if (res.structured) {
        await updateRecord('leads', lead.id, {
          leadScore: res.structured.score,
        });
        setScoreMessage(
          t(
            `${lead.shopName} ka score: ${res.structured.score}/100 (sujhav status: ${statusText(res.structured.suggestedStatus)}). Detail AI Manager mein dekhein.`,
            `${lead.shopName} का स्कोर: ${res.structured.score}/100 (सुझावित स्थिति: ${statusText(res.structured.suggestedStatus)})। विवरण AI मैनेजर में देखें।`
          )
        );
      }

      await logActivity({
        actorType: 'specialist_agent',
        actorName: 'Lead Scoring Agent',
        action: 'Lead scored',
        entityType: 'leads',
        entityId: lead.id,
        summary: `Assigned score ${res.structured?.score ?? '—'}/100 for ${lead.shopName}. Status change awaits admin approval.`,
        status: 'awaiting_approval',
      });
      await onChanged();
    } catch (err) {
      setScoreMessage(err instanceof Error ? err.message : t('Lead scoring fail ho gayi.', 'लीड स्कोरिंग विफल हो गई।'));
    } finally {
      setScoringId(null);
    }
  };

  const handleConvertToShop = async (lead: LeadRecord) => {
    const customerId = `LMS-${lead.normalizedContact.slice(-6)}-${Math.floor(Date.now() / 1000) % 1000}`;
    await createRecord('shops', {
      customerId,
      leadId: lead.id,
      shopName: lead.shopName,
      ownerName: lead.ownerName,
      contactNumber: lead.contactNumber,
      normalizedContact: lead.normalizedContact,
      city: lead.city,
      area: lead.area,
      repairingAvailable: lead.repairingAvailable,
      mobileSellingAvailable: lead.mobileSellingAvailable,
      installedApkVersion: '',
      lifecycleStatus: 'onboarding',
      notes: lead.notes,
    });
    await updateRecord('leads', lead.id, { followUpStatus: 'converted' });
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: 'Lead converted to shop',
      entityType: 'shops',
      entityId: lead.id,
      summary: `Converted ${lead.shopName} into customer record ${customerId}.`,
      status: 'completed',
    });
    await onChanged();
  };

  const handleQueueExactPitch = async (lead: LeadRecord) => {
    setScoreMessage(null);
    if (lead.consentStatus === 'opted_out' || lead.followUpStatus === 'do_not_contact') {
      setScoreMessage(
        t(
          `${lead.shopName}: Opted-out / Do Not Contact hai — draft nahi banaya gaya.`,
          `${lead.shopName}: संपर्क न करें स्थिति में है — ड्राफ्ट नहीं बनाया गया।`
        )
      );
      return;
    }

    const phone = normalizeIndianPhone(lead.contactNumber);
    if (!phone.isValid10Digit) {
      setScoreMessage(
        t(
          `${lead.shopName}: Valid phone number nahi hai (${lead.contactNumber || 'empty'}). Pehle number theek karein.`,
          `${lead.shopName}: सही फ़ोन नंबर नहीं है (${lead.contactNumber || 'खाली'})। पहले नंबर सुधारें।`
        )
      );
      return;
    }

    // Duplicate draft check (do NOT create duplicate pending draft for same lead/shop)
    const alreadyQueued = data.conversations.some(
      (c) =>
        c.direction === 'outbound_draft' &&
        c.approvalStatus === 'pending_approval' &&
        ((c.leadId && c.leadId === lead.id) ||
          c.shopName.trim().toLowerCase() === lead.shopName.trim().toLowerCase())
    );
    if (alreadyQueued) {
      setScoreMessage(
        t(
          `${lead.shopName} (${phone.display}): Approval Queue mein pehle se pending draft maujood hai (duplicate roka gaya).`,
          `${lead.shopName} (${phone.display}): अनुमोदन कतार में पहले से लंबित ड्राफ्ट मौजूद है (डुप्लीकेट रोका गया)।`
        )
      );
      return;
    }

    setDraftingPitchId(lead.id);
    try {
      const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];
      const activeApkUrl =
        activeApk?.downloadUrl && /^https:\/\//i.test(activeApk.downloadUrl.trim())
          ? activeApk.downloadUrl.trim()
          : undefined;
      const messageText = buildExactWhatsAppPitch({
        ownerName: lead.ownerName,
        shopName: lead.shopName,
        area: lead.area,
        city: lead.city,
        demoApkUrl: activeApkUrl,
      });
      assertNoForbiddenDeviceId(messageText);

      const id = await createRecord('conversations', {
        leadId: lead.id,
        shopName: lead.shopName.slice(0, 160),
        channel: 'whatsapp',
        direction: 'outbound_draft',
        messageText: messageText.slice(0, 4000),
        objectionTag: 'Message 1 · 3923→3925→3926',
        approvalStatus: 'pending_approval',
      });

      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Exact WhatsApp Pitch Draft Saved', 'सटीक व्हाट्सएप पिच ड्राफ्ट सेव हुआ'),
        entityType: 'conversations',
        entityId: id,
        summary: `${lead.shopName} (${phone.display}) — status unchanged, awaiting approval.`,
        status: 'awaiting_approval',
      });

      setScoreMessage(
        t(
          `${lead.shopName} (${phone.display}): Aapka exact word-for-word WhatsApp pitch Approval Queue mein draft save ho gaya (lead status nahi badla gaya).`,
          `${lead.shopName} (${phone.display}): आपका सटीक शब्द-ब-शब्द व्हाट्सएप पिच अनुमोदन कतार में ड्राफ्ट सेव हो गया (लीड स्थिति नहीं बदली गई)।`
        )
      );
      await onChanged();
    } finally {
      setDraftingPitchId(null);
    }
  };

  const handleDelete = async (lead: LeadRecord) => {
    await deleteRecord('leads', lead.id);
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: 'Lead deleted',
      entityType: 'leads',
      entityId: lead.id,
      summary: `Removed lead ${lead.shopName}.`,
      status: 'info',
    });
    await onChanged();
  };

  const handleImportBooking = async (booking: PublicBookingRecord) => {
    const user = auth.currentUser;
    if (!user) return;
    setBookingBusyId(booking.id);
    setBookingNotice(null);
    try {
      const normalized = normalizeContact(booking.contactNumber);
      const existingId = normalizedSet.get(normalized);
      let statusNote = '';
      if (existingId) {
        statusNote = t(
          `${booking.shopName} (${booking.contactNumber}) pehle se CRM mein maujood hai. Booking imported mark kar di gayi.`,
          `${booking.shopName} (${booking.contactNumber}) पहले से CRM में मौजूद है। बुकिंग इम्पोर्टेड मार्क कर दी गई।`
        );
      } else {
        const typeLabel =
          booking.requestType === 'free_trial_demo'
            ? '10-Day Free Trial Demo'
            : booking.requestType === 'buy_subscription'
              ? 'Buy / Subscription'
              : 'Callback Request';
        const noteParts = [
          `Booking ID: ${booking.id}`,
          `Request: ${typeLabel}`,
          booking.selectedPlanLabel ? `Plan: ${booking.selectedPlanLabel}` : '',
          booking.notes || '',
        ].filter(Boolean);

        const newId = await createRecord('leads', {
          shopName: booking.shopName.slice(0, 160),
          ownerName: booking.ownerName.slice(0, 120),
          contactNumber: booking.contactNumber.slice(0, 25),
          normalizedContact: normalized,
          city: booking.city.slice(0, 100),
          area: booking.area.slice(0, 120),
          shopCategory: (booking.shopCategory || 'Mobile Retail & Repair').slice(0, 80),
          repairingAvailable: Boolean(booking.repairingAvailable),
          mobileSellingAvailable: Boolean(booking.mobileSellingAvailable),
          leadSource: 'Website Booking',
          publicInfoDate: todayISO(),
          consentStatus: 'requested',
          leadScore: 0,
          followUpStatus: 'new',
          notes: noteParts.join(' | ').slice(0, 2000),
          nextFollowUpDate: todayISO(),
        });

        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Website booking imported',
          entityType: 'leads',
          entityId: newId,
          summary: `Imported website booking ${booking.id} (${booking.shopName} - ${typeLabel}) into CRM.`,
          status: 'completed',
        });

        statusNote = t(
          `${booking.shopName} CRM mein add ho gayi (${booking.id}).`,
          `${booking.shopName} CRM में जोड़ दी गई (${booking.id})।`
        );
      }

      const idToken = await user.getIdToken();
      await fetch(`/api/admin/bookings/${encodeURIComponent(booking.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ status: 'imported' }),
      });

      setBookingNotice(statusNote);
      await Promise.all([loadBookings(), onChanged()]);
    } catch (err) {
      setBookingNotice(
        err instanceof Error
          ? err.message
          : t('Booking import nahi ho payi.', 'बुकिंग इम्पोर्ट नहीं हो पाई।')
      );
    } finally {
      setBookingBusyId(null);
    }
  };

  const handleArchiveBooking = async (booking: PublicBookingRecord) => {
    const user = auth.currentUser;
    if (!user) return;
    setBookingBusyId(booking.id);
    try {
      const idToken = await user.getIdToken();
      await fetch(`/api/admin/bookings/${encodeURIComponent(booking.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ status: 'archived' }),
      });
      await loadBookings();
    } catch {
      setBookingNotice(t('Booking archive nahi ho payi.', 'बुकिंग आर्काइव नहीं हो पाई।'));
    } finally {
      setBookingBusyId(null);
    }
  };

  const handleSaveStoreConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;
    setStoreError(null);
    setStoreSavedMsg(null);
    setStoreSaving(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/store-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(storeConfig),
      });
      const json = (await res.json().catch(() => ({}))) as {
        config?: PublicStoreConfig;
        error?: string;
      };
      if (!res.ok) {
        setStoreError(json.error || t('Settings save nahi hui.', 'सेटिंग्स सेव नहीं हुईं।'));
        return;
      }
      if (json.config) {
        setStoreConfig(json.config);
      }
      setStoreSavedMsg(
        t('Public storefront settings update ho gayi.', 'पब्लिक स्टोरफ्रंट सेटिंग्स अपडेट हो गईं।')
      );
    } catch (err) {
      setStoreError(
        err instanceof Error ? err.message : t('Settings save nahi hui.', 'सेटिंग्स सेव नहीं हुईं।')
      );
    } finally {
      setStoreSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Lead CRM (Grahak List)', 'लीड CRM (ग्राहक सूची)')}
        description={t(
          'Asli mobile shop leads manage karein. Normalized phone number se duplicate entries automatic block hoti hain.',
          'असली मोबाइल शॉप लीड मैनेज करें। सामान्य फ़ोन नंबर से डुप्लीकेट एंट्री अपने आप ब्लॉक होती हैं।'
        )}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setStoreError(null);
                setStoreSavedMsg(null);
                setStoreModalOpen(true);
              }}
              className={btnSecondaryClass}
            >
              <Settings2 className="w-4 h-4 text-gold-400" />
              <span>{t('Storefront Settings', 'स्टोरफ्रंट सेटिंग्स')}</span>
            </button>
            <button type="button" onClick={() => { setCsvReport(null); setCsvOpen(true); }} className={btnSecondaryClass}>
              <Upload className="w-4 h-4" />
              <span>{t('CSV Import Karein', 'CSV इम्पोर्ट करें')}</span>
            </button>
            <button type="button" onClick={openCreate} className={btnPrimaryClass}>
              <Plus className="w-4 h-4" />
              <span>{t('Nayi Lead Jodein', 'नई लीड जोड़ें')}</span>
            </button>
          </>
        }
      />

      {/* Verified 56 Lucknow Mobile-Shop Queue (Direct-Template Batch 1/2/3 Loader) */}
      <LucknowBatchQueuePanel data={data} onChanged={onChanged} compact />

      {/* Website Bookings Queue */}
      {(pendingBookings.length > 0 || bookingNotice) && (
        <div className="bg-navy-950 border border-gold-500/35 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-navy-900/70 border-b border-gold-500/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-gold-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                {t('Website Bookings Queue', 'वेबसाइट बुकिंग कतार')}
              </h2>
              <span className="text-xs font-mono font-semibold text-gold-300 bg-gold-500/10 border border-gold-500/30 rounded px-2 py-0.5">
                {pendingBookings.length} {t('pending', 'लंबित')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void loadBookings()}
              disabled={bookingsLoading}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-gold-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${bookingsLoading ? 'animate-spin' : ''}`} />
              <span>{t('Refresh', 'रिफ्रेश')}</span>
            </button>
          </div>

          {bookingNotice && (
            <div className="px-4 py-2.5 bg-emerald-950/35 border-b border-emerald-500/20 text-xs text-emerald-200 flex items-center justify-between gap-3">
              <span>{bookingNotice}</span>
              <button
                type="button"
                onClick={() => setBookingNotice(null)}
                className="underline text-emerald-300 cursor-pointer shrink-0"
              >
                {t('Band Karein', 'बंद करें')}
              </button>
            </div>
          )}

          {pendingBookings.length > 0 && (
            <div className="divide-y divide-slate-800/80">
              {pendingBookings.map((b) => (
                <div
                  key={b.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-navy-900/40 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-100">{b.shopName}</span>
                      <span className="text-[11px] font-mono text-gold-300">{b.id}</span>
                      <span className="text-[11px] font-medium text-amber-200 border border-amber-500/30 bg-amber-500/10 rounded px-2 py-0.5">
                        {bookingTypeLabel(b.requestType)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>{b.ownerName || t('Malik naam nahi', 'मालिक नाम नहीं')}</span>
                      <span className="font-mono text-slate-200">{b.contactNumber}</span>
                      <span>{[b.area, b.city].filter(Boolean).join(', ') || '—'}</span>
                      <span className="text-slate-500">{formatDateTime(b.createdAt)}</span>
                    </div>
                    {(b.selectedPlanLabel || b.notes) && (
                      <p className="text-xs text-slate-400">
                        {[b.selectedPlanLabel, b.notes].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={bookingBusyId === b.id}
                      onClick={() => handleImportBooking(b)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-obsidian font-semibold text-xs px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('Import to CRM', 'CRM में लाएं')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={bookingBusyId === b.id}
                      onClick={() => handleArchiveBooking(b)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-navy-800 text-slate-300 text-xs px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{t('Archive', 'आर्काइव')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {scoreMessage && (
        <div className="bg-navy-900/70 border border-gold-500/30 rounded-xl px-4 py-3 text-sm text-slate-100 flex items-center justify-between gap-3">
          <span>{scoreMessage}</span>
          <button
            type="button"
            onClick={() => setScoreMessage(null)}
            className="text-xs text-gold-300 hover:text-gold-200 underline cursor-pointer shrink-0"
          >
            {t('Band Karein', 'बंद करें')}
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(
              'Shop naam, malik, phone, city ya area search karein...',
              'दुकान नाम, मालिक, फ़ोन, शहर या एरिया खोजें...'
            )}
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={`${inputClass} sm:w-52`}
        >
          <option value="all">{t('Sabhi Status', 'सभी स्थितियाँ')}</option>
          <option value="new">{statusText('new')}</option>
          <option value="qualified">{statusText('qualified')}</option>
          <option value="interested">{statusText('interested')}</option>
          <option value="demo_sent">{statusText('demo_sent')}</option>
          <option value="trial_active">{statusText('trial_active')}</option>
          <option value="converted">{statusText('converted')}</option>
          <option value="lost">{statusText('lost')}</option>
          <option value="do_not_contact">{statusText('do_not_contact')}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t('Koi lead nahi mili', 'कोई लीड नहीं मिली')}
          description={t(
            'Mobile shop ki asli lead manually jodein ya CSV file upload karein. Duplicate number automatic block ho jayenge.',
            'मोबाइल शॉप की असली लीड मैन्युअली जोड़ें या CSV फ़ाइल अपलोड करें। डुप्लीकेट नंबर अपने आप ब्लॉक हो जाएंगे।'
          )}
          actionLabel={t('Pehli Lead Jodein', 'पहली लीड जोड़ें')}
          onAction={openCreate}
        />
      ) : (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Shop & Malik', 'दुकान और मालिक')}</th>
                  <th className="px-4 py-3">{t('Contact', 'संपर्क')}</th>
                  <th className="px-4 py-3">{t('Location & Kaam', 'लोकेशन और काम')}</th>
                  <th className="px-4 py-3">{t('Source & Consent', 'सोर्स और सहमति')}</th>
                  <th className="px-4 py-3 text-right">{t('Score', 'स्कोर')}</th>
                  <th className="px-4 py-3">{t('Status', 'स्थिति')}</th>
                  <th className="px-4 py-3 text-right">{t('Actions', 'कार्रवाई')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-navy-900/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{lead.shopName}</div>
                      <div className="text-xs text-slate-400">
                        {lead.ownerName || t('Malik naam nahi', 'मालिक नाम नहीं')}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-200 whitespace-nowrap">
                      {lead.contactNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      <div>
                        {[lead.area, lead.city].filter(Boolean).join(', ') || t('Location set nahi', 'लोकेशन सेट नहीं')}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {lead.repairingAvailable ? t('Repairing hai', 'रिपेयरिंग है') : t('Repairing nahi', 'रिपेयरिंग नहीं')}
                        <span aria-hidden="true"> · </span>
                        {lead.mobileSellingAvailable ? t('Mobile sale hai', 'मोबाइल सेल है') : t('Sale nahi', 'सेल नहीं')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      <div>{lead.leadSource || t('Manual', 'मैनुअल')} · {lead.publicInfoDate || formatDate(lead.createdAt)}</div>
                      <div className="mt-0.5 text-slate-400">
                        {t('Consent', 'सहमति')}: <StatusText status={lead.consentStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-gold-300 font-semibold">
                      {lead.leadScore}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <StatusText status={lead.followUpStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleQueueExactPitch(lead)}
                          disabled={draftingPitchId === lead.id}
                          title={t(
                            'Exact WhatsApp Pitch Draft save karein (status nahi badlega)',
                            'सटीक व्हाट्सएप पिच ड्राफ्ट सेव करें (स्थिति नहीं बदलेगी)'
                          )}
                          className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-950/60 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAiScore(lead)}
                          disabled={scoringId === lead.id}
                          title={t('AI se Lead Score karein', 'AI से लीड स्कोर करें')}
                          className="p-1.5 rounded-lg text-gold-400 hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                        {lead.followUpStatus !== 'converted' && (
                          <button
                            type="button"
                            onClick={() => handleConvertToShop(lead)}
                            title={t('Customer Shop banayein', 'कस्टमर शॉप बनाएं')}
                            className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-950/60 transition-colors cursor-pointer"
                          >
                            <Store className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(lead)}
                          title={t('Lead Edit karein', 'लीड एडिट करें')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-navy-800 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(lead)}
                          title={t('Lead Delete karein', 'लीड डिलीट करें')}
                          className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/60 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Lead Modal */}
      <Modal
        open={modalOpen}
        title={editingLead ? t('Lead Edit Karein', 'लीड एडिट करें') : t('Nayi Mobile Shop Lead Jodein', 'नई मोबाइल शॉप लीड जोड़ें')}
        subtitle={t(
          'Duplicate rokne ke liye phone number automatic normalize hota hai.',
          'डुप्लीकेट रोकने के लिए फ़ोन नंबर अपने आप नॉर्मलाइज होता है।'
        )}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Shop Ka Naam', 'दुकान का नाम')} required>
              <input
                type="text"
                required
                value={form.shopName}
                onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Malik Ka Naam', 'मालिक का नाम')}>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label={t('Contact Number', 'संपर्क नंबर')}
              required
              hint={t('Duplicate check ke liye automatic normalize hoga', 'डुप्लीकेट चेक के लिए अपने आप नॉर्मलाइज होगा')}
            >
              <input
                type="tel"
                required
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Shop Category', 'दुकान कैटेगरी')}>
              <input
                type="text"
                value={form.shopCategory}
                onChange={(e) => setForm({ ...form, shopCategory: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('City (Shehar)', 'शहर')}>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Area / Mohalla', 'एरिया / मोहल्ला')}>
              <input
                type="text"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label={t('Lead Source', 'लीड सोर्स')}
              hint={t('Jaise: Public listing, Walk-in, Referral', 'जैसे: पब्लिक लिस्टिंग, वॉक-इन, रेफरल')}
            >
              <input
                type="text"
                value={form.leadSource}
                onChange={(e) => setForm({ ...form, leadSource: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Public Info Date', 'जानकारी मिलने की तारीख')}>
              <input
                type="date"
                value={form.publicInfoDate}
                onChange={(e) => setForm({ ...form, publicInfoDate: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Consent Status', 'सहमति स्थिति')}>
              <select
                value={form.consentStatus}
                onChange={(e) => setForm({ ...form, consentStatus: e.target.value as ConsentStatus })}
                className={inputClass}
              >
                <option value="unknown">{statusText('unknown')}</option>
                <option value="requested">{statusText('requested')}</option>
                <option value="granted">{statusText('granted')}</option>
                <option value="opted_out">{statusText('opted_out')}</option>
              </select>
            </Field>
            <Field label={t('Follow-up Status', 'फॉलो-अप स्थिति')}>
              <select
                value={form.followUpStatus}
                onChange={(e) => setForm({ ...form, followUpStatus: e.target.value as FollowUpStatus })}
                className={inputClass}
              >
                <option value="new">{statusText('new')}</option>
                <option value="qualified">{statusText('qualified')}</option>
                <option value="interested">{statusText('interested')}</option>
                <option value="demo_sent">{statusText('demo_sent')}</option>
                <option value="trial_active">{statusText('trial_active')}</option>
                <option value="converted">{statusText('converted')}</option>
                <option value="lost">{statusText('lost')}</option>
                <option value="do_not_contact">{statusText('do_not_contact')}</option>
              </select>
            </Field>
            <Field label={t('Lead Score (0–100)', 'लीड स्कोर (0–100)')}>
              <input
                type="number"
                min={0}
                max={100}
                value={form.leadScore}
                onChange={(e) => setForm({ ...form, leadScore: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Agla Follow-up Date', 'अगला फॉलो-अप तारीख')}>
              <input
                type="date"
                value={form.nextFollowUpDate}
                onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.repairingAvailable}
                onChange={(e) => setForm({ ...form, repairingAvailable: e.target.checked })}
                className="rounded border-slate-600 bg-obsidian text-gold-500 focus:ring-gold-500"
              />
              {t('Repairing Available Hai', 'रिपेयरिंग उपलब्ध है')}
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.mobileSellingAvailable}
                onChange={(e) => setForm({ ...form, mobileSellingAvailable: e.target.checked })}
                className="rounded border-slate-600 bg-obsidian text-gold-500 focus:ring-gold-500"
              />
              {t('Mobile Selling Available Hai', 'मोबाइल बिक्री उपलब्ध है')}
            </label>
          </div>

          <Field label={t('Notes', 'नोट्स')}>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryClass}>
              {saving
                ? t('Save ho raha hai...', 'सेव हो रहा है...')
                : editingLead
                  ? t('Changes Save Karein', 'बदलाव सेव करें')
                  : t('Lead Banayein', 'लीड बनाएं')}
            </button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={csvOpen}
        title={t('CSV Se Leads Import Karein', 'CSV से लीड इम्पोर्ट करें')}
        subtitle={t(
          'Ek baar mein 100 rows tak. Duplicate contact numbers automatic skip honge.',
          'एक बार में 100 पंक्तियाँ तक। डुप्लीकेट नंबर अपने आप छोड़ दिए जाएंगे।'
        )}
        onClose={() => setCsvOpen(false)}
      >
        <div className="space-y-4">
          <div className="text-xs text-slate-300 bg-obsidian border border-slate-800 rounded-lg p-4 space-y-1.5">
            <p className="font-medium text-gold-300">{t('Zaroori column headers:', 'ज़रूरी कॉलम हेडर:')}</p>
            <p className="font-mono break-all text-slate-200">
              shopName, ownerName, contactNumber, city, area, shopCategory, repairingAvailable, mobileSellingAvailable, leadSource, publicInfoDate, notes
            </p>
            <p className="text-slate-400 pt-1">
              {t(
                'Lazmi columns: shopName aur contactNumber. Boolean columns ke liye yes/no ya true/false likhein.',
                'अनिवार्य कॉलम: shopName और contactNumber। हां/ना वाले कॉलम के लिए yes/no या true/false लिखें।'
              )}
            </p>
          </div>

          <label className="block">
            <span className={btnPrimaryClass}>
              <Upload className="w-4 h-4" />
              <span>{importing ? t('Import ho raha hai...', 'इम्पोर्ट हो रहा है...') : t('CSV File Chunein', 'CSV फ़ाइल चुनें')}</span>
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              onChange={handleCsvUpload}
              className="sr-only"
            />
          </label>

          {csvReport && (
            <div className="rounded-lg border border-gold-500/30 bg-navy-900/70 p-3.5 text-sm text-slate-100">
              {csvReport}
            </div>
          )}

          <div className="flex justify-end">
            <button type="button" onClick={() => setCsvOpen(false)} className={btnSecondaryClass}>
              {t('Done', 'हो गया')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Public Storefront Settings Modal */}
      <Modal
        open={storeModalOpen}
        title={t('Public Storefront Settings', 'पब्लिक स्टोरफ्रंट सेटिंग्स')}
        subtitle={t(
          'Client booking page ka WhatsApp number, background MP4 video link, aur pricing note yahan se control karein.',
          'क्लाइंट बुकिंग पेज का WhatsApp नंबर, बैकग्राउंड MP4 वीडियो लिंक, और प्राइसिंग नोट यहाँ से कंट्रोल करें।'
        )}
        onClose={() => setStoreModalOpen(false)}
      >
        <form onSubmit={handleSaveStoreConfig} className="space-y-4">
          {storeError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
              {storeError}
            </div>
          )}
          {storeSavedMsg && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-3 text-xs text-emerald-200">
              {storeSavedMsg}
            </div>
          )}

          <Field
            label={t('Booking WhatsApp Number', 'बुकिंग WhatsApp नंबर')}
            hint={t('Example: 919876543210 (booking ke baad direct chat link dikhega)', 'उदाहरण: 919876543210 (बुकिंग के बाद सीधा चैट लिंक दिखेगा)')}
          >
            <input
              type="tel"
              value={storeConfig.bookingWhatsappNumber}
              onChange={(e) => setStoreConfig({ ...storeConfig, bookingWhatsappNumber: e.target.value })}
              placeholder="91XXXXXXXXXX"
              className={inputClass}
            />
          </Field>

          <Field
            label={t('Hero Background Video URL (HTTPS .mp4)', 'हीरो बैकग्राउंड वीडियो URL (HTTPS .mp4)')}
            hint={t(
              'Khali chhodne par 4-scene cinema motion reel apne aap chalti rahegi.',
              'खाली छोड़ने पर 4-सीन सिनेमा मोशन रील अपने आप चलती रहेगी।'
            )}
          >
            <input
              type="url"
              value={storeConfig.heroVideoUrl}
              onChange={(e) => setStoreConfig({ ...storeConfig, heroVideoUrl: e.target.value })}
              placeholder="https://example.com/mobile-shop-demo-bg.mp4"
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Free Trial Days', 'फ्री ट्रायल दिन')}>
              <input
                type="number"
                min={1}
                max={90}
                value={storeConfig.trialDays}
                onChange={(e) => setStoreConfig({ ...storeConfig, trialDays: Number(e.target.value) || 10 })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Pricing Display Note', 'प्राइसिंग नोट')}>
              <input
                type="text"
                value={storeConfig.pricingDisplayNote}
                onChange={(e) => setStoreConfig({ ...storeConfig, pricingDisplayNote: e.target.value })}
                placeholder={t('Jaise: Yearly & Monthly plans available', 'जैसे: वार्षिक और मासिक प्लान उपलब्ध')}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label={t('Support Note', 'सपोर्ट नोट')}>
            <textarea
              rows={2}
              value={storeConfig.supportNote}
              onChange={(e) => setStoreConfig({ ...storeConfig, supportNote: e.target.value })}
              placeholder={t('Call/WhatsApp timing ya demo guidance...', 'कॉल/WhatsApp समय या डेमो जानकारी...')}
              className={inputClass}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setStoreModalOpen(false)} className={btnSecondaryClass}>
              {t('Band Karein', 'बंद करें')}
            </button>
            <button type="submit" disabled={storeSaving} className={btnPrimaryClass}>
              {storeSaving ? t('Save ho raha hai...', 'सेव हो रहा है...') : t('Settings Save Karein', 'सेटिंग्स सेव करें')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
