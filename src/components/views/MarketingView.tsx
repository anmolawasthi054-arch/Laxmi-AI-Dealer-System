import React, { useMemo, useState } from 'react';
import { Sparkles, CheckCircle2, XCircle, Copy, Trash2, Edit2, MessageCircle } from 'lucide-react';
import type {
  CampaignContentType,
  CampaignLanguage,
  CampaignRecord,
  DealerDataset,
} from '../../types';
import { buildWhatsAppShareUrl, callAuthorizedApi, formatDateTime } from '../../lib/utils';
import { approveCampaign, createRecord, deleteRecord, logActivity, updateRecord } from '../../lib/firestoreService';
import { scanDuplicateAndDummyDrafts } from '../../lib/draftCleanup';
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
import { ReelStepAnimator } from '../ReelStepAnimator';

interface MarketingViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

const CONTENT_TYPES: Array<{ value: CampaignContentType; hinglish: string; hindi: string }> = [
  { value: 'instagram_reel', hinglish: 'Instagram Reel Script', hindi: 'इंस्टाग्राम रील स्क्रिप्ट' },
  { value: 'facebook_post', hinglish: 'Facebook Post', hindi: 'फेसबुक पोस्ट' },
  { value: 'whatsapp_message', hinglish: 'WhatsApp Message', hindi: 'व्हाट्सएप संदेश' },
  { value: 'demo_script', hinglish: 'Product Demo Script', hindi: 'प्रोडक्ट डेमो स्क्रिप्ट' },
  { value: 'headline', hinglish: 'Promo Headlines', hindi: 'प्रचार हेडलाइन' },
  { value: 'problem_solution', hinglish: 'Problem / Solution', hindi: 'समस्या / समाधान' },
];

export function MarketingView({ data, onChanged }: MarketingViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [contentType, setContentType] = useState<CampaignContentType>('whatsapp_message');
  const [language, setLanguage] = useState<CampaignLanguage>(lang);
  const [targetAudience, setTargetAudience] = useState('Mobile retail aur repair shop owners');
  const [brief, setBrief] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<CampaignRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [shareLeadById, setShareLeadById] = useState<Record<string, string>>({});

  const [reelBusy, setReelBusy] = useState(false);
  const [reelStatus, setReelStatus] = useState<string | undefined>(undefined);
  const [reelNotice, setReelNotice] = useState<string | null>(null);
  const [cleaningCampaigns, setCleaningCampaigns] = useState(false);

  const campaignCleanupItems = useMemo(
    () => scanDuplicateAndDummyDrafts(data).items.filter((i) => i.kind === 'campaign'),
    [data]
  );

  const handleCleanCampaignDrafts = async () => {
    if (campaignCleanupItems.length === 0) return;
    setCleaningCampaigns(true);
    try {
      for (const item of campaignCleanupItems) {
        await deleteRecord('campaigns', item.id);
      }
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Duplicate/Dummy campaign drafts removed', 'डुप्लीकेट/डमी कैंपेन ड्राफ्ट हटाए गए'),
        entityType: 'campaigns',
        summary: `Removed ${campaignCleanupItems.length} duplicate/dummy campaign draft(s).`,
        status: 'completed',
      });
      await onChanged();
    } finally {
      setCleaningCampaigns(false);
    }
  };

  const handleReelDecision = async (decision: 'approved' | 'rejected', scriptBody: string) => {
    setReelBusy(true);
    setReelNotice(null);
    try {
      const productLabel = data.productSettings.productName || 'Mobile Shop APK';
      const title = `40s Reel Storyboard — ${productLabel}`.slice(0, 180);
      const id = await createRecord('campaigns', {
        title,
        contentType: 'instagram_reel',
        language: lang,
        targetAudience: targetAudience.slice(0, 200),
        body: scriptBody.slice(0, 8000),
        approvalStatus: 'pending_approval',
        generatedByAgent: 'marketing_content',
      });
      await approveCampaign(id, decision);
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: `Reel storyboard ${decision}`,
        entityType: 'campaigns',
        entityId: id,
        summary: `"${title}" marked ${decision} from Reel Step Preview.`,
        status: 'completed',
      });
      setReelStatus(
        decision === 'approved'
          ? t('Approved — Saved in Campaigns', 'स्वीकृत — कैंपेन में सेव हुआ')
          : t('Rejected — Logged in Campaigns', 'अस्वीकृत — कैंपेन में दर्ज हुआ')
      );
      setReelNotice(
        decision === 'approved'
          ? t(
              'Reel storyboard approve karke niche Campaign List mein save kar diya gaya hai.',
              'रील स्टोरीबोर्ड स्वीकृत करके नीचे कैंपेन सूची में सेव कर दिया गया है।'
            )
          : t(
              'Reel storyboard reject mark karke record kar diya gaya hai.',
              'रील स्टोरीबोर्ड अस्वीकृत मार्क करके रिकॉर्ड कर दिया गया है।'
            )
      );
      await onChanged();
    } catch (err) {
      setReelNotice(
        err instanceof Error ? err.message : t('Action save nahi ho paya.', 'कार्रवाई सेव नहीं हो पाई।')
      );
    } finally {
      setReelBusy(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const label = CONTENT_TYPES.find((c) => c.value === contentType)?.hinglish ?? contentType;
      const productLabel = data.productSettings.productName || 'Mobile Shop APK';
      const prompt = `Create a ${label} in ${language} for ${productLabel} targeting: ${targetAudience}. Brief/Focus: ${brief.trim() || 'Highlight practical daily shop management value and invite interested owners to try the existing 10-day Android APK free trial.'}`;

      const res = await callAuthorizedApi<{ outputText: string }>('/api/ai/agent/marketing_content', {
        prompt,
        context: { contentType, language, targetAudience },
        productContext: data.productSettings,
        language,
      });

      const title = `${label} — ${statusText(language)}`.slice(0, 180);
      const id = await createRecord('campaigns', {
        title,
        contentType,
        language,
        targetAudience: targetAudience.slice(0, 200),
        body: res.outputText.slice(0, 8000),
        approvalStatus: 'pending_approval',
        generatedByAgent: 'marketing_content',
      });

      await logActivity({
        actorType: 'specialist_agent',
        actorName: 'Marketing Content Agent',
        action: t('Marketing draft banaya', 'मार्केटिंग ड्राफ्ट बनाया'),
        entityType: 'campaigns',
        entityId: id,
        summary: `${title} — pending_approval.`,
        status: 'awaiting_approval',
      });
      setBrief('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate draft.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async (c: CampaignRecord, status: 'approved' | 'rejected' | 'archived') => {
    await approveCampaign(c.id, status);
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: `Campaign ${status}`,
      entityType: 'campaigns',
      entityId: c.id,
      summary: `"${c.title}" marked ${status}.`,
      status: 'completed',
    });
    await onChanged();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      await updateRecord('campaigns', editing.id, {
        title: editTitle.trim().slice(0, 180),
        body: editBody.trim().slice(0, 8000),
        approvalStatus: 'pending_approval',
      });
      setEditing(null);
      await onChanged();
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCopy = async (c: CampaignRecord) => {
    await navigator.clipboard.writeText(c.body);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDelete = async (c: CampaignRecord) => {
    await deleteRecord('campaigns', c.id);
    await onChanged();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Reels & Ads Studio', 'रील्स और विज्ञापन स्टूडियो')}
        description={t(
          'Reels storyboard preview, Facebook post, WhatsApp messages aur demo scripts banayein. Bhejne ya post karne se pehle admin approval zaroori hai.',
          'रील्स स्टोरीबोर्ड प्रीव्यू, फेसबुक पोस्ट, व्हाट्सएप संदेश और डेमो स्क्रिप्ट बनाएं। भेजने या पोस्ट करने से पहले एडमिन मंजूरी जरूरी है।'
        )}
      />

      <ReelStepAnimator
        status={reelStatus}
        busy={reelBusy}
        productSettings={data.productSettings}
        onApprove={(script) => void handleReelDecision('approved', script)}
        onReject={(script) => void handleReelDecision('rejected', script)}
      />

      {reelNotice && (
        <div className="rounded-xl border border-gold-500/35 bg-navy-900/70 px-4 py-2.5 text-xs text-slate-100 flex items-center justify-between gap-3">
          <span>{reelNotice}</span>
          <button
            type="button"
            onClick={() => setReelNotice(null)}
            className="underline text-gold-300 cursor-pointer shrink-0"
          >
            {t('Band Karein', 'बंद करें')}
          </button>
        </div>
      )}

      <form onSubmit={handleGenerate} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <h3 className="text-base font-semibold text-slate-100">
            {t('Marketing Content Agent', 'मार्केटिंग कंटेंट एजेंट')}
          </h3>
          <span className="text-xs text-gold-300/90">
            {t('Sirf draft banta hai — auto-send nahi hota', 'केवल ड्राफ्ट बनता है — ऑटो-सेंड नहीं होता')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label={t('Content Format', 'कंटेंट फॉर्मेट')}>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value as CampaignContentType)}
              className={inputClass}
            >
              {CONTENT_TYPES.map((ct) => (
                <option key={ct.value} value={ct.value}>
                  {t(ct.hinglish, ct.hindi)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('Draft Bhasha (Language)', 'ड्राफ्ट भाषा')}>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as CampaignLanguage)}
              className={inputClass}
            >
              <option value="hinglish">{statusText('hinglish')}</option>
              <option value="hindi">{statusText('hindi')}</option>
              <option value="english">{statusText('english')}</option>
            </select>
          </Field>
          <Field label={t('Target Audience', 'लक्षित ग्राहक')}>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <Field
          label={t('Topic / Brief', 'विषय / जानकारी')}
          hint={t(
            'Sabhi AI scripts verified Laxmi Mobile Shop APK specs (₹499/₹2,499/₹299, 6 themes, LMS soft-lock) se banengi.',
            'सभी AI स्क्रिप्ट्स सत्यापित लक्ष्मी मोबाइल शॉप APK जानकारी (₹499/₹2,499/₹299, 6 थीम्स, सॉफ्ट-लॉक) से बनेंगी।'
          )}
        >
          <textarea
            rows={2}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder={t(
              'e.g., Mobile repair slip aur billing aasaan karne par focus karein.',
              'उदाहरण: मोबाइल रिपेयर स्लिप और बिलिंग आसान करने पर फोकस करें।'
            )}
            className={inputClass}
          />
        </Field>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{error}</div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={generating} className={btnPrimaryClass}>
            <Sparkles className="w-4 h-4" />
            <span>{generating ? t('Ban raha hai...', 'बन रहा है...') : t('Draft Banayein', 'ड्राफ्ट बनाएं')}</span>
          </button>
        </div>
      </form>

      {campaignCleanupItems.length > 0 && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-rose-200">
            {t(
              `${campaignCleanupItems.length} duplicate/dummy campaign draft mile hain.`,
              `${campaignCleanupItems.length} डुप्लीकेट/डमी कैंपेन ड्राफ्ट मिले हैं।`
            )}
          </span>
          <button
            type="button"
            disabled={cleaningCampaigns}
            onClick={() => void handleCleanCampaignDrafts()}
            className={btnDangerClass}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {cleaningCampaigns
                ? t('Hat raha hai...', 'हटाया जा रहा है...')
                : t('Duplicate/Dummy Hatayein', 'डुप्लीकेट/डमी हटाएं')}
            </span>
          </button>
        </div>
      )}

      {data.campaigns.length === 0 ? (
        <EmptyState
          title={t('Abhi koi marketing draft nahi hai', 'अभी कोई मार्केटिंग ड्राफ्ट नहीं है')}
          description={t(
            'Upar form se apna pehla approval-gated reel script, post ya WhatsApp message banayein.',
            'ऊपर दिए गए फॉर्म से अपनी पहली स्क्रिप्ट, पोस्ट या व्हाट्सएप संदेश बनाएं।'
          )}
        />
      ) : (
        <div className="space-y-4">
          {data.campaigns.map((c) => {
            const chosenLeadId = shareLeadById[c.id] ?? '';
            const chosenLead = data.leads.find((l) => l.id === chosenLeadId);
            const waUrl =
              c.approvalStatus === 'approved' && chosenLead
                ? buildWhatsAppShareUrl(chosenLead.contactNumber, c.body)
                : null;

            return (
              <div key={c.id} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 border-b border-slate-800/80">
                  <div>
                    <h4 className="text-base font-semibold text-slate-100">{c.title}</h4>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{statusText(c.contentType)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{statusText(c.language)}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText status={c.approvalStatus} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatDateTime(c.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setEditTitle(c.title);
                        setEditBody(c.body);
                      }}
                      className={btnSecondaryClass}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>{t('Edit', 'बदलें')}</span>
                    </button>
                    <button type="button" onClick={() => handleCopy(c)} className={btnSecondaryClass}>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === c.id ? t('Copied', 'कॉपी हुआ') : t('Copy', 'कॉपी')}</span>
                    </button>
                    <button type="button" onClick={() => handleDelete(c)} className={btnDangerClass}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-200 font-sans leading-relaxed bg-obsidian/70 border border-slate-800/70 rounded-lg p-4">
                  {c.body}
                </pre>

                {(c.approvalStatus === 'pending_approval' || c.approvalStatus === 'draft') && (
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-400">
                      {t('Share karne se pehle approve karein.', 'शेयर करने से पहले स्वीकृत करें।')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => handleApprove(c, 'approved')} className={btnPrimaryClass}>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t('Approve Karein', 'स्वीकृत करें')}</span>
                      </button>
                      <button type="button" onClick={() => handleApprove(c, 'rejected')} className={btnSecondaryClass}>
                        <XCircle className="w-4 h-4" />
                        <span>{t('Reject', 'अस्वीकृत')}</span>
                      </button>
                    </div>
                  </div>
                )}

                {c.approvalStatus === 'approved' && (
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center gap-2">
                    <select
                      value={chosenLeadId}
                      onChange={(e) =>
                        setShareLeadById((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      className={`${inputClass} sm:max-w-xs`}
                    >
                      <option value="">
                        {t('WhatsApp ke liye Lead chunein...', 'व्हाट्सएप के लिए लीड चुनें...')}
                      </option>
                      {data.leads
                        .filter((l) => l.consentStatus !== 'opted_out' && l.followUpStatus !== 'do_not_contact')
                        .map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.shopName} ({l.contactNumber})
                          </option>
                        ))}
                    </select>
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{t('WhatsApp Kholein (Manual)', 'व्हाट्सएप खोलें (मैनुअल)')}</span>
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {t('Approved message ko manually bhejne ke liye lead select karein.', 'संदेश मैनुअल भेजने के लिए लीड चुनें।')}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(editing)} title={t('Draft Edit Karein', 'ड्राफ्ट बदलें')} onClose={() => setEditing(null)}>
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Field label={t('Title', 'शीर्षक')} required>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t('Draft Content', 'ड्राफ्ट टेक्स्ट')} required>
            <textarea
              rows={10}
              required
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={savingEdit} className={btnPrimaryClass}>
              {savingEdit ? t('Saving...', 'सेव हो रहा...') : t('Save Karein', 'सेव करें')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
