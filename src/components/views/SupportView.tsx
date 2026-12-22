import React, { useState } from 'react';
import { Plus, Sparkles, Edit2 } from 'lucide-react';
import type {
  DealerDataset,
  Priority,
  SupportTicketRecord,
  TicketCategory,
  TicketStatus,
} from '../../types';
import { callAuthorizedApi, formatDateTime, humanizeLabel } from '../../lib/utils';
import { createRecord, logActivity, updateRecord } from '../../lib/firestoreService';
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
} from '../ui/Shared';

interface SupportViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

export function SupportView({ data, onChanged }: SupportViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SupportTicketRecord | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [issueCategory, setIssueCategory] = useState<TicketCategory>('app_usage');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TicketStatus>('open');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [draftingId, setDraftingId] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setCustomerId('');
    setCustomerName('');
    setIssueCategory('app_usage');
    setDescription('');
    setPriority('medium');
    setStatus('open');
    setResolutionNotes('');
    setOpen(true);
  };

  const openEdit = (t: SupportTicketRecord) => {
    setEditing(t);
    setCustomerId(t.customerId ?? '');
    setCustomerName(t.customerName);
    setIssueCategory(t.issueCategory);
    setDescription(t.description);
    setPriority(t.priority);
    setStatus(t.status);
    setResolutionNotes(t.resolutionNotes);
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        customerId: customerId.trim().slice(0, 64),
        customerName: customerName.trim().slice(0, 160),
        issueCategory,
        description: description.trim().slice(0, 3000),
        priority,
        status,
        resolutionNotes: resolutionNotes.trim().slice(0, 3000),
      };
      if (editing) {
        await updateRecord('support_tickets', editing.id, payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Support ticket updated',
          entityType: 'support_tickets',
          entityId: editing.id,
          summary: `Updated ticket for ${payload.customerName} (${payload.status}).`,
          status: 'completed',
        });
      } else {
        const id = await createRecord('support_tickets', payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Support ticket created',
          entityType: 'support_tickets',
          entityId: id,
          summary: `Opened ${payload.priority} ticket for ${payload.customerName} (${humanizeLabel(payload.issueCategory)}).`,
          status: 'info',
        });
      }
      setOpen(false);
      await onChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleDraftResolution = async (t: SupportTicketRecord) => {
    setDraftingId(t.id);
    try {
      const res = await callAuthorizedApi<{ outputText: string }>('/api/ai/agent/customer_support', {
        prompt: `Diagnose this ${data.productSettings.productName || 'Mobile Shop APK'} support ticket and draft step-by-step resolution notes for admin review.`,
        language: lang,
        context: {
          customerName: t.customerName,
          issueCategory: t.issueCategory,
          priority: t.priority,
          description: t.description,
        },
        productContext: data.productSettings,
      });
      await updateRecord('support_tickets', t.id, {
        resolutionNotes: res.outputText.slice(0, 3000),
        status: t.status === 'open' ? 'in_progress' : t.status,
      });
      await logActivity({
        actorType: 'specialist_agent',
        actorName: 'Customer Support Agent',
        action: 'Drafted ticket resolution',
        entityType: 'support_tickets',
        entityId: t.id,
        summary: `Added troubleshooting draft to ticket for ${t.customerName}. Admin must review before replying.`,
        status: 'awaiting_approval',
      });
      await onChanged();
    } catch (err) {
      console.error('Support draft failed:', err);
      await updateRecord('support_tickets', t.id, {
        resolutionNotes: `${t.resolutionNotes ? `${t.resolutionNotes}\n\n` : ''}AI draft error: ${err instanceof Error ? err.message : 'Request failed.'}`.slice(0, 3000),
      }).catch(() => {});
      await onChanged();
    } finally {
      setDraftingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Customer Support (Madad)', 'कस्टमर सपोर्ट (मदद)')}
        description={t(
          'APK install, 10-day trial, UPI billing aur app usage ke sawal aur tickets yahan track karein.',
          'APK इंस्टॉल, 10-दिन ट्रायल, UPI बिलिंग और ऐप उपयोग के सवाल और टिकट यहाँ ट्रैक करें।'
        )}
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>{t('Naya Ticket', 'नया टिकट')}</span>
          </button>
        }
      />

      {data.supportTickets.length === 0 ? (
        <EmptyState
          title={t('Abhi koi support ticket nahi hai', 'अभी कोई सपोर्ट टिकट नहीं है')}
          description={t(
            'Jab kisi shop owner ko APK install, trial ya payment verification mein madad chahiye ho to ticket kholein.',
            'जब किसी दुकानदार को APK इंस्टॉल, ट्रायल या पेमेंट वेरिफिकेशन में मदद चाहिए हो तो टिकट खोलें।'
          )}
          actionLabel={t('Pehla Ticket Kholein', 'पहला टिकट खोलें')}
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {data.supportTickets.map((ticket) => (
            <div key={ticket.id} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">{ticket.customerName}</h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>{statusText(ticket.issueCategory)}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={ticket.priority} />
                    <span aria-hidden="true">·</span>
                    <StatusText status={ticket.status} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDateTime(ticket.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={draftingId === ticket.id}
                    onClick={() => handleDraftResolution(ticket)}
                    className={btnSecondaryClass}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-gold-400" />
                    <span>
                      {draftingId === ticket.id
                        ? t('Likha ja raha hai...', 'लिखा जा रहा है...')
                        : t('AI Jawab Banayein', 'AI जवाब बनाएं')}
                    </span>
                  </button>
                  <button type="button" onClick={() => openEdit(ticket)} className={btnSecondaryClass}>
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{t('Edit', 'एडिट')}</span>
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-200 whitespace-pre-wrap">{ticket.description}</p>
              {ticket.resolutionNotes && (
                <div className="mt-3 pt-3 border-t border-slate-800/80">
                  <div className="text-xs font-medium text-gold-300 mb-1.5">
                    {t('Samadhan Notes (Resolution)', 'समाधान नोट्स')}
                  </div>
                  <pre className="whitespace-pre-wrap text-xs text-slate-200 font-sans bg-obsidian border border-slate-800 rounded-lg p-3 leading-relaxed">
                    {ticket.resolutionNotes}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? t('Support Ticket Update Karein', 'सपोर्ट टिकट अपडेट करें') : t('Naya Support Ticket', 'नया सपोर्ट टिकट')}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Customer / Shop Ka Naam', 'कस्टमर / दुकान का नाम')} required>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={t('Customer ID', 'कस्टमर ID')}>
              <input
                type="text"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={t('Samasya Type', 'समस्या प्रकार')}>
              <select
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value as TicketCategory)}
                className={inputClass}
              >
                <option value="installation">{t('Installation', 'इंस्टॉलेशन')}</option>
                <option value="trial_access">{t('Trial Access', 'ट्रायल एक्सेस')}</option>
                <option value="billing_upi">{t('Billing / UPI', 'बिलिंग / UPI')}</option>
                <option value="subscription_activation">{t('Subscription Activation', 'सब्सक्रिप्शन एक्टिवेशन')}</option>
                <option value="app_usage">{t('App Usage', 'ऐप उपयोग')}</option>
                <option value="bug_report">{t('Bug Report', 'बग रिपोर्ट')}</option>
                <option value="other">{t('Anya (Other)', 'अन्य')}</option>
              </select>
            </Field>
            <Field label={t('Priority (Zarurat)', 'प्राथमिकता')}>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={inputClass}>
                <option value="low">{statusText('low')}</option>
                <option value="medium">{statusText('medium')}</option>
                <option value="high">{statusText('high')}</option>
                <option value="urgent">{statusText('urgent')}</option>
              </select>
            </Field>
            <Field label={t('Status', 'स्थिति')}>
              <select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)} className={inputClass}>
                <option value="open">{statusText('open')}</option>
                <option value="in_progress">{statusText('in_progress')}</option>
                <option value="resolved">{statusText('resolved')}</option>
                <option value="closed">{statusText('closed')}</option>
              </select>
            </Field>
          </div>
          <Field label={t('Samasya Details', 'समस्या का विवरण')} required>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t('Samadhan Notes (Resolution)', 'समाधान नोट्स')}>
            <textarea
              rows={4}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryClass}>
              {saving ? t('Save ho raha hai...', 'सेव हो रहा है...') : t('Ticket Save Karein', 'टिकट सेव करें')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
