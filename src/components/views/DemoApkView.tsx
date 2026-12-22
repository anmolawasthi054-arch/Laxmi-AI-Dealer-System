import React, { useState } from 'react';
import { Plus, Copy, ExternalLink, Send, Sparkles, MessageCircle } from 'lucide-react';
import type { DealerDataset, DemoApkRecord } from '../../types';
import { buildWhatsAppShareUrl, callAuthorizedApi, formatDateTime, isValidHttpsUrl, todayISO } from '../../lib/utils';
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

interface DemoApkViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

export function DemoApkView({ data, onChanged }: DemoApkViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [apkModal, setApkModal] = useState(false);
  const [version, setVersion] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [releaseDate, setReleaseDate] = useState(todayISO());
  const [installationGuide, setInstallationGuide] = useState('');
  const [demoInstructions, setDemoInstructions] = useState('');
  const [apkError, setApkError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [shareModal, setShareModal] = useState<DemoApkRecord | null>(null);
  const [recipientType, setRecipientType] = useState<'lead' | 'shop'>('lead');
  const [recipientId, setRecipientId] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [channel, setChannel] = useState<'whatsapp_manual' | 'email_manual' | 'sms_manual' | 'direct_link' | 'in_person'>('whatsapp_manual');
  const [notes, setNotes] = useState('');

  const [onboardingDraft, setOnboardingDraft] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);

  const selectedRecipient =
    recipientType === 'lead'
      ? data.leads.find((l) => l.id === recipientId)
      : data.shops.find((s) => s.id === recipientId);

  const shareWaUrl =
    shareModal && selectedRecipient?.contactNumber
      ? buildWhatsAppShareUrl(
          selectedRecipient.contactNumber,
          lang === 'hindi'
            ? `नमस्ते ${selectedRecipient.shopName}, ${data.productSettings.productName || 'मोबाइल शॉप APK'} (v${shareModal.version}) का ${data.productSettings.trialDurationDays || 10}-दिन फ्री ट्रायल लिंक:\n${shareModal.downloadUrl}\n\n${shareModal.installationGuide || 'इंस्टॉल करने के बाद ऐप में अपना फ्री ट्रायल शुरू करें।'}`
            : `Namaste ${selectedRecipient.shopName}, ${data.productSettings.productName || 'Mobile Shop APK'} (v${shareModal.version}) ka ${data.productSettings.trialDurationDays || 10}-day free trial link:\n${shareModal.downloadUrl}\n\n${shareModal.installationGuide || 'Install karke app ke andar apna free trial start karein.'}`
        )
      : null;

  const handleSaveApk = async (e: React.FormEvent) => {
    e.preventDefault();
    setApkError(null);
    if (!isValidHttpsUrl(downloadUrl)) {
      setApkError(t('APK download URL https:// se shuru hona chahiye.', 'APK डाउनलोड लिंक https:// से शुरू होना चाहिए।'));
      return;
    }
    setSaving(true);
    try {
      const id = await createRecord('demo_apks', {
        version: version.trim().slice(0, 40),
        downloadUrl: downloadUrl.trim().slice(0, 500),
        releaseDate,
        installationGuide: installationGuide.trim().slice(0, 4000),
        demoInstructions: demoInstructions.trim().slice(0, 4000),
        isActive: true,
      });
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Demo APK URL add kiya', 'डेमो APK URL जोड़ा'),
        entityType: 'demo_apks',
        entityId: id,
        summary: `${data.productSettings.productName || 'Mobile Shop APK'} v${version.trim()}`,
        status: 'completed',
      });
      setApkModal(false);
      setVersion('');
      setDownloadUrl('');
      setInstallationGuide('');
      setDemoInstructions('');
      await onChanged();
    } catch (err) {
      setApkError(err instanceof Error ? err.message : 'Failed to save APK record.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogDistribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareModal || !recipientName.trim()) return;
    await createRecord('apk_distributions', {
      apkId: shareModal.id,
      apkVersion: shareModal.version,
      recipientType,
      recipientId: recipientId.slice(0, 128),
      recipientName: recipientName.trim().slice(0, 160),
      channel,
      sharedAt: todayISO(),
      notes: notes.trim().slice(0, 1000),
    });
    if (recipientType === 'lead' && recipientId) {
      await updateRecord('leads', recipientId, { followUpStatus: 'demo_sent' }).catch(() => {});
    }
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: t('Demo APK share log kiya', 'डेमो APK वितरण दर्ज किया'),
      entityType: 'apk_distributions',
      summary: `APK v${shareModal.version} -> ${recipientName.trim()} (${channel})`,
      status: 'completed',
    });
    setShareModal(null);
    setRecipientId('');
    setRecipientName('');
    setNotes('');
    await onChanged();
  };

  const handleDraftOnboarding = async (apk: DemoApkRecord) => {
    setDrafting(true);
    setOnboardingDraft(null);
    setApkError(null);
    try {
      const res = await callAuthorizedApi<{ outputText: string }>('/api/ai/agent/demo_onboarding', {
        prompt: `Write a friendly WhatsApp onboarding checklist for sharing ${data.productSettings.productName || 'Mobile Shop APK'} Demo APK v${apk.version} (${apk.downloadUrl}). Explain safe installation, the built-in 10-day free trial, and first demo steps.`,
        context: {
          version: apk.version,
          downloadUrl: apk.downloadUrl,
          installationGuide: apk.installationGuide,
          demoInstructions: apk.demoInstructions,
        },
        productContext: data.productSettings,
        language: lang,
      });
      setOnboardingDraft(res.outputText);
    } catch (err) {
      setOnboardingDraft(`Error: ${err instanceof Error ? err.message : 'Request failed.'}`);
    } finally {
      setDrafting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Demo APK Management', 'डेमो APK प्रबंधन')}
        description={t(
          'Apne existing Mobile Shop APK ka HTTPS download link set karein aur distribution history dekhein.',
          'अपने मौजूदा मोबाइल शॉप APK का HTTPS डाउनलोड लिंक सेट करें और वितरण इतिहास देखें।'
        )}
        actions={
          <button type="button" onClick={() => setApkModal(true)} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>{t('APK Link Jodein', 'APK लिंक जोड़ें')}</span>
          </button>
        }
      />

      {data.demoApks.length === 0 ? (
        <EmptyState
          title={t('Abhi koi Demo APK link nahi hai', 'अभी कोई डेमो APK लिंक नहीं है')}
          description={t(
            'APK binary Firestore mein save nahi hoti — apna Drive/CDN HTTPS download link yahan add karein.',
            'APK फ़ाइल Firestore में सेव नहीं होती — अपना HTTPS डाउनलोड लिंक यहाँ जोड़ें।'
          )}
          actionLabel={t('APK Link Jodein', 'APK लिंक जोड़ें')}
          onAction={() => setApkModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.demoApks.map((apk) => (
            <div key={apk.id} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div>
                  <h3 className="text-lg font-semibold text-gold-300 font-mono">v{apk.version}</h3>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {t('Release', 'रिलीज़')} {apk.releaseDate || '—'} ·{' '}
                    <StatusText status={apk.isActive ? 'active' : 'archived'} />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => navigator.clipboard.writeText(apk.downloadUrl)} className={btnSecondaryClass}>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('Copy', 'कॉपी')}</span>
                  </button>
                  <button type="button" onClick={() => setShareModal(apk)} className={btnPrimaryClass}>
                    <Send className="w-3.5 h-3.5" />
                    <span>{t('Share / Log', 'शेयर / लॉग')}</span>
                  </button>
                </div>
              </div>

              <div className="text-xs font-mono text-sky-300 break-all flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <a href={apk.downloadUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {apk.downloadUrl}
                </a>
              </div>

              {apk.installationGuide && (
                <div>
                  <div className="text-xs font-medium text-slate-400">{t('Installation Guide', 'इंस्टॉलेशन गाइड')}</div>
                  <p className="mt-1 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {apk.installationGuide}
                  </p>
                </div>
              )}

              {apk.demoInstructions && (
                <div>
                  <div className="text-xs font-medium text-slate-400">{t('Demo Steps', 'डेमो निर्देश')}</div>
                  <p className="mt-1 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {apk.demoInstructions}
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-800/80">
                <button type="button" disabled={drafting} onClick={() => handleDraftOnboarding(apk)} className={btnSecondaryClass}>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{drafting ? t('Ban raha hai...', 'बन रहा है...') : t('Onboarding Guide Draft', 'ऑनबोर्डिंग गाइड बनाएं')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {onboardingDraft && (
        <div className="bg-navy-950 border border-gold-500/30 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <h3 className="text-sm font-semibold text-gold-300">
              {t('Onboarding Draft (Review zaroori)', 'ऑनबोर्डिंग ड्राफ्ट (जांच जरूरी)')}
            </h3>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(onboardingDraft)}
              className="text-xs text-gold-300 hover:text-gold-200 hover:underline cursor-pointer"
            >
              {t('Copy karein', 'कॉपी करें')}
            </button>
          </div>
          <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-200 font-sans leading-relaxed">
            {onboardingDraft}
          </pre>
        </div>
      )}

      <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80">
          <h3 className="text-base font-semibold text-slate-100">
            {t('APK Distribution History', 'APK वितरण इतिहास')}
          </h3>
        </div>
        {data.apkDistributions.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-400">
            {t('Abhi koi distribution record nahi hai.', 'अभी कोई वितरण रिकॉर्ड नहीं है।')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Shop / Lead', 'दुकान / लीड')}</th>
                  <th className="px-4 py-3">{t('Version', 'वर्जन')}</th>
                  <th className="px-4 py-3">{t('Channel', 'माध्यम')}</th>
                  <th className="px-4 py-3">{t('Date', 'तारीख')}</th>
                  <th className="px-4 py-3">{t('Notes', 'नोट्स')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.apkDistributions.map((d) => (
                  <tr key={d.id} className="hover:bg-navy-900/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-100">{d.recipientName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gold-300">v{d.apkVersion}</td>
                    <td className="px-4 py-3 text-xs text-slate-300">{statusText(d.channel)}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-400">
                      {d.sharedAt || formatDateTime(d.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{d.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={apkModal} title={t('Demo APK Link Register Karein', 'डेमो APK लिंक जोड़ें')} onClose={() => setApkModal(false)}>
        <form onSubmit={handleSaveApk} className="space-y-4">
          {apkError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{apkError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('APK Version', 'APK वर्जन')} required>
              <input type="text" required value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.4.2" className={inputClass} />
            </Field>
            <Field label={t('Release Date', 'रिलीज़ तारीख')}>
              <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} className={inputClass} />
            </Field>
          </div>
          <Field label={t('HTTPS Download URL', 'HTTPS डाउनलोड लिंक')} required>
            <input type="url" required value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} placeholder="https://..." className={inputClass} />
          </Field>
          <Field label={t('Installation Guide', 'इंस्टॉलेशन गाइड')}>
            <textarea rows={3} value={installationGuide} onChange={(e) => setInstallationGuide(e.target.value)} className={inputClass} />
          </Field>
          <Field label={t('Demo Instructions', 'डेमो निर्देश')}>
            <textarea rows={3} value={demoInstructions} onChange={(e) => setDemoInstructions(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApkModal(false)} className={btnSecondaryClass}>{t('Cancel', 'रद्द करें')}</button>
            <button type="submit" disabled={saving} className={btnPrimaryClass}>{saving ? t('Saving...', 'सेव हो रहा...') : t('Save Karein', 'सेव करें')}</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(shareModal)}
        title={t(`APK v${shareModal?.version ?? ''} Share & Log`, `APK v${shareModal?.version ?? ''} शेयर व लॉग`)}
        subtitle={t('Link bhejne ke liye pehle WhatsApp kholein, phir distribution log save karein.', 'लिंक भेजने के लिए WhatsApp खोलें और फिर रिकॉर्ड सेव करें।')}
        onClose={() => setShareModal(null)}
      >
        <form onSubmit={handleLogDistribution} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Kise Bhejna Hai', 'किसे भेजना है')}>
              <select
                value={recipientType}
                onChange={(e) => {
                  setRecipientType(e.target.value as 'lead' | 'shop');
                  setRecipientId('');
                }}
                className={inputClass}
              >
                <option value="lead">{t('Lead', 'लीड')}</option>
                <option value="shop">{t('Customer Shop', 'ग्राहक दुकान')}</option>
              </select>
            </Field>
            <Field label={t('Record Chunein', 'रिकॉर्ड चुनें')}>
              <select
                value={recipientId}
                onChange={(e) => {
                  const id = e.target.value;
                  setRecipientId(id);
                  const list = recipientType === 'lead' ? data.leads : data.shops;
                  const found = list.find((x) => x.id === id);
                  if (found) setRecipientName(found.shopName);
                }}
                className={inputClass}
              >
                <option value="">{t('Manual entry', 'मैनुअल नाम')}</option>
                {(recipientType === 'lead' ? data.leads : data.shops).map((x) => (
                  <option key={x.id} value={x.id}>{x.shopName}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={t('Shop Name', 'दुकान का नाम')} required>
            <input type="text" required value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className={inputClass} />
          </Field>
          <Field label={t('Channel', 'माध्यम')}>
            <select value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)} className={inputClass}>
              <option value="whatsapp_manual">{statusText('whatsapp_manual')}</option>
              <option value="email_manual">{statusText('email_manual')}</option>
              <option value="sms_manual">{statusText('sms_manual')}</option>
              <option value="direct_link">{statusText('direct_link')}</option>
              <option value="in_person">{statusText('in_person')}</option>
            </select>
          </Field>
          <Field label={t('Notes', 'नोट्स')}>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </Field>
          {shareWaUrl && (
            <a
              href={shareWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('WhatsApp par APK Link Kholein', 'व्हाट्सएप पर APK लिंक खोलें')}</span>
            </a>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShareModal(null)} className={btnSecondaryClass}>{t('Cancel', 'रद्द करें')}</button>
            <button type="submit" className={btnPrimaryClass}>{t('Distribution Log Save Karein', 'रिकॉर्ड सेव करें')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
