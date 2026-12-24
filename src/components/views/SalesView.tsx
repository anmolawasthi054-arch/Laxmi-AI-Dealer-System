import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, CheckCircle2, Plus, Save, MessageCircle, Copy, Check, Wand2, FileText, Trash2, Image as ImageIcon, Edit3, RotateCcw } from 'lucide-react';
import type { DealerDataset, Priority, ProductSettingsRecord } from '../../types';
import { buildWhatsAppShareUrl, callAuthorizedApi, formatDateTime, todayISO } from '../../lib/utils';
import { createRecord, deleteRecord, logActivity, saveProductSettings, updateRecord } from '../../lib/firestoreService';
import { scanDuplicateAndDummyDrafts } from '../../lib/draftCleanup';
import { sharePitchWithPhotos } from '../../lib/whatsappMediaStore';
import { WhatsAppMediaKit } from '../WhatsAppMediaKit';
import { useLanguage } from '../../lib/i18n';
import {
  FORBIDDEN_DEV_DEVICE_ID,
  SALES_TEMPLATE_TABS,
  VERIFIED_PRODUCT_KB,
  containsForbiddenDeviceId,
  generateBookCode,
  generateDeviceId,
  generateUnlockCode,
  getCustomSalesTemplate,
  renderSalesTemplate,
  resetCustomSalesTemplate,
  saveCustomSalesTemplate,
} from '../../config/productFeatures';
import {
  PageHeader,
  EmptyState,
  Field,
  StatusText,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
  btnDangerClass,
} from '../ui/Shared';

interface SalesViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

export function SalesView({ data, onChanged }: SalesViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [tab, setTab] = useState<'conversations' | 'templates' | 'tasks' | 'product_sheet'>('conversations');
  const [tplId, setTplId] = useState<'demo_pitch' | 'delivery_notice' | 'code_instructions'>('demo_pitch');
  const [tplShop, setTplShop] = useState('');
  const [tplPhone, setTplPhone] = useState('');
  const [tplDeviceId, setTplDeviceId] = useState(() => generateDeviceId());
  const [tplPlanPrice, setTplPlanPrice] = useState('Monthly ₹499 (30 days)');
  const [tplUnlockCode, setTplUnlockCode] = useState(() => generateUnlockCode('30d'));
  const [tplBookCode, setTplBookCode] = useState(() => generateBookCode());
  const [tplUpiId, setTplUpiId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('sarathi_admin_upi_id') || VERIFIED_PRODUCT_KB.defaultUpiPlaceholder;
    } catch {
      return VERIFIED_PRODUCT_KB.defaultUpiPlaceholder;
    }
  });
  const [copiedTpl, setCopiedTpl] = useState(false);
  const [mediaShareNotice, setMediaShareNotice] = useState<string | null>(null);
  const [tplDraftBody, setTplDraftBody] = useState<string>(() => {
    const saved = getCustomSalesTemplate('demo_pitch');
    return saved ?? SALES_TEMPLATE_TABS[0].body('hinglish');
  });
  const [tplIsCustom, setTplIsCustom] = useState<boolean>(() => Boolean(getCustomSalesTemplate('demo_pitch')));
  const [tplEditOpen, setTplEditOpen] = useState(true);
  const [tplSaveNotice, setTplSaveNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [shopName, setShopName] = useState('');
  const [leadId, setLeadId] = useState('');
  const [channel, setChannel] = useState<'whatsapp' | 'phone_note' | 'in_person' | 'facebook' | 'instagram' | 'email'>('whatsapp');
  const [objectionTag, setObjectionTag] = useState('');
  const [customerQuestion, setCustomerQuestion] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState(todayISO());
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');
  const [taskNotes, setTaskNotes] = useState('');
  const [savingTask, setSavingTask] = useState(false);

  const [settings, setSettings] = useState<ProductSettingsRecord>(data.productSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [cleaningConvoDrafts, setCleaningConvoDrafts] = useState(false);

  const convoCleanupItems = useMemo(
    () => scanDuplicateAndDummyDrafts(data).items.filter((i) => i.kind === 'conversation'),
    [data]
  );

  useEffect(() => {
    setSettings(data.productSettings);
  }, [data.productSettings]);

  useEffect(() => {
    const active = SALES_TEMPLATE_TABS.find((item) => item.id === tplId) ?? SALES_TEMPLATE_TABS[0];
    const saved = getCustomSalesTemplate(tplId);
    setTplDraftBody(saved ?? active.body(lang));
    setTplIsCustom(Boolean(saved));
    setTplSaveNotice(null);
  }, [tplId, lang]);

  const handleLogInbound = async () => {
    if (!shopName.trim() || !customerQuestion.trim()) return;
    await createRecord('conversations', {
      ...(leadId ? { leadId } : {}),
      shopName: shopName.trim().slice(0, 160),
      channel,
      direction: 'inbound',
      messageText: customerQuestion.trim().slice(0, 4000),
      objectionTag: objectionTag.trim().slice(0, 80),
      approvalStatus: 'not_required',
    });
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: t('Customer message log kiya', 'ग्राहक संदेश दर्ज किया'),
      entityType: 'conversations',
      summary: `${shopName.trim()} (${channel})`,
      status: 'info',
    });
    await onChanged();
  };

  const handleDraftReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !customerQuestion.trim()) return;
    setDrafting(true);
    setSalesError(null);
    try {
      const activeApk = data.demoApks.find((a) => a.isActive) ?? data.demoApks[0];
      const res = await callAuthorizedApi<{ outputText: string }>('/api/ai/agent/sales_assistant', {
        prompt: `Customer/Shop: ${shopName.trim()}\nObjection/Topic: ${objectionTag.trim() || 'General inquiry'}\nCustomer message or question:\n${customerQuestion.trim()}\n\nDraft a clear, respectful reply using ONLY verified ${data.productSettings.productName || 'Mobile Shop APK'} product information.`,
        context: {
          channel,
          demoApkUrl: activeApk?.downloadUrl ?? 'Demo APK URL abhi admin ne configure nahi kiya hai',
          demoApkVersion: activeApk?.version ?? '',
        },
        productContext: data.productSettings,
        language: lang,
      });

      const id = await createRecord('conversations', {
        ...(leadId ? { leadId } : {}),
        shopName: shopName.trim().slice(0, 160),
        channel,
        direction: 'outbound_draft',
        messageText: res.outputText.slice(0, 4000),
        objectionTag: objectionTag.trim().slice(0, 80),
        approvalStatus: 'pending_approval',
      });

      await logActivity({
        actorType: 'specialist_agent',
        actorName: 'Sales Assistant Agent',
        action: t('Sales reply draft banaya', 'सेल्स जवाब ड्राफ्ट बनाया'),
        entityType: 'conversations',
        entityId: id,
        summary: `${shopName.trim()} ke liye approval-gated reply.`,
        status: 'awaiting_approval',
      });
      setCustomerQuestion('');
      await onChanged();
    } catch (err) {
      setSalesError(err instanceof Error ? err.message : 'Failed to draft sales reply.');
    } finally {
      setDrafting(false);
    }
  };

  const handleApproveConvo = async (id: string) => {
    await updateRecord('conversations', id, {
      approvalStatus: 'approved',
      direction: 'outbound_draft',
    });
    await onChanged();
  };

  const handleMarkManualSent = async (id: string) => {
    await updateRecord('conversations', id, {
      direction: 'outbound_manual_sent',
    });
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: t('Reply manual bheja mark kiya', 'जवाब मैनुअल भेजा चिह्नित किया'),
      entityType: 'conversations',
      entityId: id,
      summary: 'Admin ne approved reply manually share kiya.',
      status: 'completed',
    });
    await onChanged();
  };

  const handleDeleteConvo = async (id: string, label: string) => {
    await deleteRecord('conversations', id);
    await logActivity({
      actorType: 'admin',
      actorName: 'Admin',
      action: t('Conversation draft deleted', 'बातचीत ड्राफ्ट हटाया गया'),
      entityType: 'conversations',
      entityId: id,
      summary: label.slice(0, 180),
      status: 'completed',
    });
    await onChanged();
  };

  const handleCleanConvoDrafts = async () => {
    if (convoCleanupItems.length === 0) return;
    setCleaningConvoDrafts(true);
    try {
      for (const item of convoCleanupItems) {
        await deleteRecord('conversations', item.id);
      }
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Duplicate/Dummy WhatsApp drafts removed', 'डुप्लीकेट/डमी व्हाट्सएप ड्राफ्ट हटाए गए'),
        entityType: 'conversations',
        summary: `Removed ${convoCleanupItems.length} duplicate/dummy outbound draft(s).`,
        status: 'completed',
      });
      await onChanged();
    } finally {
      setCleaningConvoDrafts(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSavingTask(true);
    try {
      await createRecord('tasks', {
        title: taskTitle.trim().slice(0, 180),
        assignedAgent: 'sales_assistant',
        relatedEntityType: 'lead',
        dueDate: taskDue,
        priority: taskPriority,
        status: 'pending',
        notes: taskNotes.trim().slice(0, 1500),
      });
      setTaskTitle('');
      setTaskNotes('');
      await onChanged();
    } finally {
      setSavingTask(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      await saveProductSettings(settings);
      await logActivity({
        actorType: 'admin',
        actorName: 'Admin',
        action: t('Verified product sheet update ki', 'सत्यापित प्रोडक्ट शीट अपडेट की'),
        entityType: 'product_settings',
        summary: 'Verified features, pricing aur UPI details save ho gayi.',
        status: 'completed',
      });
      setSettingsSaved(true);
      await onChanged();
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Sales Center', 'सेल्स सेंटर')}
        description={t(
          'Customer baat-cheet ka record, AI Sales Assistant replies, follow-up reminders aur verified Mobile Shop APK details.',
          'ग्राहक बातचीत का रिकॉर्ड, AI सेल्स असिस्टेंट उत्तर, फॉलो-अप रिमाइंडर और सत्यापित मोबाइल शॉप ऐप जानकारी।'
        )}
      />

      <div className="inline-flex items-center gap-1 p-1 bg-obsidian border border-slate-800 rounded-lg overflow-x-auto max-w-full">
        {(
          [
            { id: 'conversations', label: t('Baat-cheet & AI', 'बातचीत और AI') },
            { id: 'templates', label: t('WhatsApp Templates (3)', 'व्हाट्सएप टेम्पलेट्स (3)') },
            { id: 'tasks', label: `${t('Follow-up Tasks', 'फॉलो-अप कार्य')} (${data.tasks.length})` },
            { id: 'product_sheet', label: t('Verified Product Sheet', 'सत्यापित प्रोडक्ट शीट') },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === tb.id
                ? 'bg-gold-500 text-navy-950 font-semibold'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {tab === 'conversations' && (
        <div className="space-y-5">
          <form onSubmit={handleDraftReply} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">
              {t('AI Sales Assistant & Objection Handler', 'AI सेल्स असिस्टेंट और उत्तर सहायक')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Field label={t('Lead Chunein (Optional)', 'लीड चुनें (वैकल्पिक)')}>
                <select
                  value={leadId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setLeadId(id);
                    const match = data.leads.find((l) => l.id === id);
                    if (match) setShopName(match.shopName);
                  }}
                  className={inputClass}
                >
                  <option value="">{t('Haath se naam likhein', 'मैनुअल नाम लिखें')}</option>
                  {data.leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.shopName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('Shop Name', 'दुकान का नाम')} required>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label={t('Channel', 'माध्यम')}>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as typeof channel)}
                  className={inputClass}
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="phone_note">{t('Phone Note', 'फोन नोट')}</option>
                  <option value="in_person">{t('Shop Par', 'दुकान पर')}</option>
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                  <option value="email">Email</option>
                </select>
              </Field>
              <Field label={t('Topic / Sawaal', 'विषय')}>
                <input
                  type="text"
                  value={objectionTag}
                  onChange={(e) => setObjectionTag(e.target.value)}
                  placeholder={t('e.g., Price, Trust, Trial', 'जैसे: कीमत, भरोसा, ट्रायल')}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label={t('Grahak ka Sawaal / Objection', 'ग्राहक का सवाल / आपत्ति')} required>
              <textarea
                rows={3}
                required
                value={customerQuestion}
                onChange={(e) => setCustomerQuestion(e.target.value)}
                placeholder={t('Yahan customer ka sawaal paste karein...', 'यहाँ ग्राहक का सवाल लिखें...')}
                className={inputClass}
              />
            </Field>

            {salesError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{salesError}</div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={!shopName.trim() || !customerQuestion.trim()}
                onClick={handleLogInbound}
                className={btnSecondaryClass}
              >
                {t('Sirf Note Save Karein', 'केवल नोट सेव करें')}
              </button>
              <button type="submit" disabled={drafting} className={btnPrimaryClass}>
                <Sparkles className="w-4 h-4" />
                <span>
                  {drafting ? t('Ban raha hai...', 'बन रहा है...') : t('Reply Draft Banayein', 'जवाब ड्राफ्ट बनाएं')}
                </span>
              </button>
            </div>
          </form>

          {convoCleanupItems.length > 0 && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-rose-200">
                {t(
                  `${convoCleanupItems.length} duplicate/dummy WhatsApp draft mile hain.`,
                  `${convoCleanupItems.length} डुप्लीकेट/डमी व्हाट्सएप ड्राफ्ट मिले हैं।`
                )}
              </span>
              <button
                type="button"
                disabled={cleaningConvoDrafts}
                onClick={() => void handleCleanConvoDrafts()}
                className={btnDangerClass}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {cleaningConvoDrafts
                    ? t('Hat raha hai...', 'हटाया जा रहा है...')
                    : t('Duplicate/Dummy Hatayein', 'डुप्लीकेट/डमी हटाएं')}
                </span>
              </button>
            </div>
          )}

          {mediaShareNotice && (
            <div className="rounded-xl border border-gold-500/35 bg-gold-500/10 px-4 py-2.5 text-xs text-gold-100 flex items-center justify-between gap-3">
              <span>{mediaShareNotice}</span>
              <button
                type="button"
                onClick={() => setMediaShareNotice(null)}
                className="underline shrink-0 cursor-pointer"
              >
                {t('Band', 'बंद')}
              </button>
            </div>
          )}

          {data.conversations.length === 0 ? (
            <EmptyState
              title={t('Abhi koi conversation nahi hai', 'अभी कोई बातचीत दर्ज नहीं है')}
              description={t(
                'Customer ke sawaal note karein ya verified product sheet se safe reply draft banayein.',
                'ग्राहकों के सवाल दर्ज करें या सत्यापित प्रोडक्ट शीट के आधार पर उत्तर ड्राफ्ट बनाएं।'
              )}
            />
          ) : (
            <div className="space-y-3">
              {data.conversations.map((conv) => {
                const matchedLead =
                  (conv.leadId && data.leads.find((l) => l.id === conv.leadId)) ||
                  data.leads.find((l) => l.shopName.toLowerCase() === conv.shopName.toLowerCase());
                const waUrl =
                  conv.approvalStatus === 'approved' && matchedLead
                    ? buildWhatsAppShareUrl(matchedLead.contactNumber, conv.messageText)
                    : null;

                return (
                  <div key={conv.id} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pb-2 border-b border-slate-800/80">
                      <div>
                        <span className="font-semibold text-slate-100">{conv.shopName}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{statusText(conv.channel)}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{statusText(conv.direction)}</span>
                        {conv.objectionTag && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-gold-300">{conv.objectionTag}</span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusText status={conv.approvalStatus} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatDateTime(conv.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteConvo(conv.id, conv.shopName)}
                          aria-label={t('Delete draft', 'ड्राफ्ट हटाएं')}
                          title={t('Delete draft', 'ड्राफ्ट हटाएं')}
                          className="ml-1 p-1 rounded border border-rose-500/30 text-rose-300 hover:bg-rose-950/60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-200 font-sans leading-relaxed">
                      {conv.messageText}
                    </pre>
                    {conv.approvalStatus === 'pending_approval' && (
                      <div className="mt-3 pt-3 border-t border-slate-800/80 flex justify-end gap-2">
                        <button type="button" onClick={() => handleApproveConvo(conv.id)} className={btnPrimaryClass}>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t('Reply Approve Karein', 'जवाब स्वीकृत करें')}</span>
                        </button>
                      </div>
                    )}
                    {conv.approvalStatus === 'approved' && conv.direction === 'outbound_draft' && (
                      <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await sharePitchWithPhotos({
                              text: conv.messageText,
                              phone: matchedLead?.contactNumber,
                              title: conv.shopName,
                            });
                            if (res.mode === 'text_only') {
                              setMediaShareNotice(
                                t(
                                  'Pitch copy ho gaya! Photo bhi saath bhejne ke liye Templates tab mein "WhatsApp Pitch Photo Attach Kit" mein photo upload karein.',
                                  'पिच कॉपी हो गया! फ़ोटो साथ भेजने के लिए टेम्पलेट्स टैब में फ़ोटो अपलोड करें।'
                                )
                              );
                            } else if (res.mode === 'desktop_fallback') {
                              setMediaShareNotice(
                                t(
                                  `${res.photoCount} photo download + pitch copy ho gaya! WhatsApp chat mein attach karke bhej dein.`,
                                  `${res.photoCount} फ़ोटो डाउनलोड + पिच कॉपी हो गया! WhatsApp में अटैच करके भेजें।`
                                )
                              );
                            }
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-200 hover:bg-gold-500/25 whitespace-nowrap cursor-pointer"
                        >
                          <ImageIcon className="w-4 h-4" />
                          <span>{t('Photo + Pitch', 'फ़ोटो + पिच')}</span>
                        </button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>{t('WhatsApp Kholein', 'व्हाट्सएप खोलें')}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleMarkManualSent(conv.id)}
                          className={btnSecondaryClass}
                        >
                          {t('Manually Bhej Diya', 'मैनुअल भेज दिया')}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'templates' && (() => {
        const activeTpl = SALES_TEMPLATE_TABS.find((item) => item.id === tplId) ?? SALES_TEMPLATE_TABS[0];
        const rendered = renderSalesTemplate(tplDraftBody, {
          shopName: tplShop,
          deviceId: tplDeviceId,
          planPrice: tplPlanPrice,
          unlockCode: tplUnlockCode,
          bookCode: tplBookCode,
          upiId: tplUpiId,
        });
        const waShareUrl = tplPhone.trim() ? buildWhatsAppShareUrl(tplPhone, rendered) : null;
        const placeholderTokens =
          tplId === 'demo_pitch'
            ? ['{shop_name}', '{area}', '{owner_name}', '{city}']
            : ['{shopName}', '{deviceId}', '{planPrice}', '{upiId}', '{unlockCode}', '{bookCode}'];

        const handleSaveCustomTpl = () => {
          setTplSaveNotice(null);
          if (containsForbiddenDeviceId(tplDraftBody)) {
            setTplSaveNotice({
              kind: 'err',
              text: t(
                `Security Block: ${FORBIDDEN_DEV_DEVICE_ID} pitch mein save karna mana hai.`,
                `सुरक्षा ब्लॉक: ${FORBIDDEN_DEV_DEVICE_ID} पिच में सेव करना मना है।`
              ),
            });
            return;
          }
          try {
            saveCustomSalesTemplate(tplId, tplDraftBody);
            setTplIsCustom(true);
            setTplSaveNotice({
              kind: 'ok',
              text: t(
                'WhatsApp pitch save ho gaya! Ab Copy, Share aur Lucknow Batch Queue sab jagah yahi naya pitch istemal hoga.',
                'व्हाट्सएप पिच सेव हो गया! अब कॉपी, शेयर और लखनऊ बैच कतार — सब जगह यही नया पिच इस्तेमाल होगा।'
              ),
            });
          } catch (err) {
            setTplSaveNotice({
              kind: 'err',
              text: err instanceof Error ? err.message : t('Save nahi ho paya.', 'सेव नहीं हो पाया।'),
            });
          }
        };

        const handleResetCustomTpl = () => {
          resetCustomSalesTemplate(tplId);
          setTplDraftBody(activeTpl.body(lang));
          setTplIsCustom(false);
          setTplSaveNotice({
            kind: 'ok',
            text: t(
              'Default verified pitch wapas aa gaya.',
              'डिफ़ॉल्ट सत्यापित पिच वापस आ गया।'
            ),
          });
        };

        return (
          <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div>
                <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gold-400" />
                  <span>{t('1-Tap Copy / WhatsApp Sales Templates', '1-टैप कॉपी / WhatsApp सेल्स टेम्पलेट्स')}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {t(
                    'Verified Laxmi Mobile Shop APK specs ke saath 3 ready templates — dynamic fields bhar kar seedha copy ya WhatsApp share karein.',
                    'सत्यापित लक्ष्मी मोबाइल शॉप APK जानकारी वाले 3 तैयार टेम्पलेट्स — फील्ड भरें और सीधे कॉपी या WhatsApp शेयर करें।'
                  )}
                </p>
              </div>
            </div>

            {/* WhatsApp Photo Attach Kit (3923 / 3925 / 3926 + custom uploads) */}
            <WhatsAppMediaKit defaultOpen />

            {mediaShareNotice && (
              <div className="rounded-lg border border-gold-500/35 bg-gold-500/10 px-3.5 py-2 text-xs text-gold-100 flex items-center justify-between gap-3">
                <span>{mediaShareNotice}</span>
                <button
                  type="button"
                  onClick={() => setMediaShareNotice(null)}
                  className="underline shrink-0 cursor-pointer"
                >
                  {t('Band', 'बंद')}
                </button>
              </div>
            )}

            {/* 3 Template Sub-Tabs */}
            <div className="flex flex-wrap gap-2">
              {SALES_TEMPLATE_TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTplId(item.id);
                    setCopiedTpl(false);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    tplId === item.id
                      ? 'bg-gold-500 text-navy-950 border-gold-400'
                      : 'bg-obsidian text-slate-300 border-slate-700 hover:border-gold-500/50'
                  }`}
                >
                  {lang === 'hindi' ? item.labelHi : item.label}
                </button>
              ))}
            </div>

            {/* Dynamic Placeholder Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <Field label="{shopName}">
                <input
                  type="text"
                  value={tplShop}
                  onChange={(e) => setTplShop(e.target.value)}
                  placeholder={t('Dukan ka naam', 'दुकान का नाम')}
                  className={inputClass}
                />
              </Field>
              <Field label={t('Customer WhatsApp (Optional)', 'ग्राहक WhatsApp (वैकल्पिक)')}>
                <input
                  type="tel"
                  value={tplPhone}
                  onChange={(e) => setTplPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className={inputClass}
                />
              </Field>
              <Field label="{deviceId}">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tplDeviceId}
                    onChange={(e) => setTplDeviceId(e.target.value.toUpperCase())}
                    className={`${inputClass} font-mono text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => setTplDeviceId(generateDeviceId())}
                    className="px-2.5 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-4 h-4" />
                  </button>
                </div>
              </Field>
              <Field label="{planPrice}">
                <select
                  value={tplPlanPrice}
                  onChange={(e) => setTplPlanPrice(e.target.value)}
                  className={inputClass}
                >
                  <option value="Monthly ₹499 (30 days)">Monthly ₹499 (30 days)</option>
                  <option value="6-Monthly ₹2,499 (180 days)">6-Monthly ₹2,499 (180 days)</option>
                  <option value="Paid Add-On Book ₹299 (One-time)">Paid Add-On Book ₹299</option>
                  <option value="Monthly ₹499 / 6-Monthly ₹2,499">Both ₹499 &amp; ₹2,499</option>
                </select>
              </Field>
              <Field label="{unlockCode}">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tplUnlockCode}
                    onChange={(e) => setTplUnlockCode(e.target.value.toUpperCase())}
                    className={`${inputClass} font-mono text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => setTplUnlockCode(generateUnlockCode(tplPlanPrice.includes('180') ? '180d' : '30d'))}
                    className="px-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-4 h-4" />
                  </button>
                </div>
              </Field>
              <Field label="{bookCode}">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tplBookCode}
                    onChange={(e) => setTplBookCode(e.target.value.toUpperCase())}
                    className={`${inputClass} font-mono text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => setTplBookCode(generateBookCode())}
                    className="px-2.5 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-4 h-4" />
                  </button>
                </div>
              </Field>
            </div>

            <Field label={t('UPI ID ({upiId})', 'UPI ID ({upiId})')}>
              <input
                type="text"
                value={tplUpiId}
                onChange={(e) => {
                  setTplUpiId(e.target.value);
                  try {
                    window.localStorage.setItem('sarathi_admin_upi_id', e.target.value);
                  } catch {
                    // ignore
                  }
                }}
                className={`${inputClass} font-mono text-xs max-w-sm`}
              />
            </Field>

            {/* Editable WhatsApp Pitch Template Box */}
            <div className="rounded-xl border border-slate-700/90 bg-obsidian/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Edit3 className="w-4 h-4 text-gold-400" />
                  <span className="text-sm font-semibold text-slate-100">
                    {t('Apne Haath Se WhatsApp Pitch Badlein', 'अपने हाथ से WhatsApp पिच बदलें')}
                  </span>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                      tplIsCustom
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-700 bg-navy-950 text-slate-400'
                    }`}
                  >
                    {tplIsCustom ? t('Custom Saved', 'कस्टम सेव है') : t('Default Pitch', 'डिफ़ॉल्ट पिच')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTplEditOpen((v) => !v)}
                  className="text-xs text-gold-300 hover:text-gold-200 underline cursor-pointer"
                >
                  {tplEditOpen ? t('Editor Chhupayein', 'एडिटर छुपाएं') : t('Editor Kholein', 'एडिटर खोलें')}
                </button>
              </div>

              {tplEditOpen && (
                <div className="space-y-2.5">
                  <textarea
                    rows={10}
                    value={tplDraftBody}
                    onChange={(e) => {
                      setTplDraftBody(e.target.value);
                      if (tplSaveNotice) setTplSaveNotice(null);
                    }}
                    className={`${inputClass} font-sans text-xs sm:text-sm leading-relaxed`}
                  />
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{t('Auto-fill tags (tap karke jodein):', 'ऑटो-फिल टैग (टैप करके जोड़ें):')}</span>
                    {placeholderTokens.map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => setTplDraftBody((prev) => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') || !prev ? '' : ' '}${tok}`)}
                        className="px-2 py-0.5 rounded border border-slate-700 bg-navy-950 font-mono text-[11px] text-gold-300 hover:border-gold-400 cursor-pointer"
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                  {tplSaveNotice && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        tplSaveNotice.kind === 'ok'
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-950/45 text-rose-200'
                      }`}
                    >
                      {tplSaveNotice.text}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={!tplIsCustom}
                      onClick={handleResetCustomTpl}
                      className={`${btnSecondaryClass} disabled:opacity-45`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('Default Wapas Laayein', 'डिफ़ॉल्ट वापस लाएँ')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCustomTpl}
                      className={btnPrimaryClass}
                    >
                      <Save className="w-4 h-4" />
                      <span>{t('Pitch Save Karein', 'पिच सेव करें')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Preview + 1-Tap Copy & WhatsApp Share */}
            <div className="rounded-xl border border-gold-500/30 bg-obsidian p-4 space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-300">
                {t('Live Preview (Bhejne Ke Liye Taiyar)', 'लाइव प्रीव्यू (भेजने के लिए तैयार)')}
              </div>
              <pre className="whitespace-pre-wrap text-sm text-slate-100 font-sans leading-relaxed">
                {rendered}
              </pre>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(rendered);
                      setCopiedTpl(true);
                      window.setTimeout(() => setCopiedTpl(false), 1800);
                    } catch {
                      // ignore
                    }
                  }}
                  className={btnPrimaryClass}
                >
                  {copiedTpl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedTpl ? t('Copied!', 'कॉपी हो गया!') : t('1-Tap Copy', '1-टैप कॉपी')}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await sharePitchWithPhotos({
                      text: rendered,
                      phone: tplPhone,
                      title: tplShop || 'Laxmi Mobile Shop APK Pitch',
                    });
                    if (res.mode === 'text_only') {
                      setMediaShareNotice(
                        t(
                          'Pitch copy ho gaya! Photo bhi saath bhejne ke liye upar "WhatsApp Pitch Photo Attach Kit" mein photo upload karein.',
                          'पिच कॉपी हो गया! फ़ोटो साथ भेजने के लिए ऊपर "व्हाट्सएप पिच फ़ोटो अटैच किट" में फ़ोटो अपलोड करें।'
                        )
                      );
                    } else if (res.mode === 'desktop_fallback') {
                      setMediaShareNotice(
                        t(
                          `${res.photoCount} photo download ho gaye aur pitch copy ho gaya! WhatsApp chat mein attach karke bhej dein.`,
                          `${res.photoCount} फ़ोटो डाउनलोड हो गए और पिच कॉपी हो गया! WhatsApp चैट में अटैच करके भेजें।`
                        )
                      );
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-gold-500/45 bg-gold-500/15 text-gold-200 hover:bg-gold-500/25 whitespace-nowrap cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>{t('Photo + WhatsApp Share', 'फ़ोटो + WhatsApp शेयर')}</span>
                </button>
                {waShareUrl && (
                  <a
                    href={waShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-600 whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t('WhatsApp Share', 'WhatsApp शेयर')}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {tab === 'tasks' && (
        <div className="space-y-5">
          <form onSubmit={handleCreateTask} className="bg-navy-950 border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">
              {t('Follow-up Reminder Jodein', 'फॉलो-अप रिमाइंडर जोड़ें')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label={t('Kaam (Title)', 'कार्य का शीर्षक')} required>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label={t('Due Date', 'तारीख')}>
                <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className={inputClass} />
              </Field>
              <Field label={t('Priority', 'प्राथमिकता')}>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as Priority)}
                  className={inputClass}
                >
                  <option value="low">{statusText('low')}</option>
                  <option value="medium">{statusText('medium')}</option>
                  <option value="high">{statusText('high')}</option>
                  <option value="urgent">{statusText('urgent')}</option>
                </select>
              </Field>
            </div>
            <Field label={t('Notes', 'नोट्स')}>
              <input type="text" value={taskNotes} onChange={(e) => setTaskNotes(e.target.value)} className={inputClass} />
            </Field>
            <div className="flex justify-end">
              <button type="submit" disabled={savingTask} className={btnPrimaryClass}>
                <Plus className="w-4 h-4" />
                <span>{savingTask ? t('Saving...', 'सेव हो रहा...') : t('Reminder Jodein', 'रिमाइंडर जोड़ें')}</span>
              </button>
            </div>
          </form>

          {data.tasks.length === 0 ? (
            <EmptyState
              title={t('Koi follow-up task nahi hai', 'कोई फॉलो-अप कार्य नहीं है')}
              description={t(
                'Yahan task jodein ya AI Manager plan se direct queue karein.',
                'यहाँ कार्य जोड़ें या AI मैनेजर की योजना से सीधे जोड़ें।'
              )}
            />
          ) : (
            <div className="bg-navy-950 border border-slate-800/90 rounded-xl divide-y divide-slate-800/70">
              {data.tasks.map((task) => (
                <div key={task.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-slate-100">{task.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {statusText(task.assignedAgent)}
                      <span aria-hidden="true"> · </span>
                      <span>
                        {t('Due', 'तारीख')} {task.dueDate || '—'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <StatusText status={task.priority} />
                      <span aria-hidden="true"> · </span>
                      <StatusText status={task.status} />
                    </div>
                    {task.notes && <p className="mt-1 text-xs text-slate-400">{task.notes}</p>}
                  </div>
                  {task.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateRecord('tasks', task.id, { status: 'completed' });
                        await onChanged();
                      }}
                      className={btnSecondaryClass}
                    >
                      {t('Done Mark Karein', 'पूर्ण करें')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'product_sheet' && (
        <form onSubmit={handleSaveSettings} className="bg-navy-950 border border-slate-800/90 rounded-xl p-6 space-y-4">
          <div className="pb-3 border-b border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-100">
              {t(
                `Verified ${data.productSettings.productName || 'Mobile Shop APK'} Product Sheet`,
                `सत्यापित ${data.productSettings.productName || 'मोबाइल शॉप APK'} जानकारी`
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {t(
                'Sabhi AI agents sirf neeche save ki gayi verified jankari hi use karenge — koi galat daava nahi hoga.',
                'सभी AI एजेंट्स केवल नीचे सेव की गई सत्यापित जानकारी का उपयोग करेंगे।'
              )}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label={t('Product Name', 'प्रोडक्ट नाम')} required>
              <input
                type="text"
                required
                value={settings.productName}
                onChange={(e) => setSettings({ ...settings, productName: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Platform">
              <input
                type="text"
                value={settings.platform}
                onChange={(e) => setSettings({ ...settings, platform: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Built-in Trial (Days)', 'ऐप ट्रायल (दिन)')}>
              <input
                type="number"
                min={1}
                max={90}
                value={settings.trialDurationDays}
                onChange={(e) => setSettings({ ...settings, trialDurationDays: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
          </div>
          <Field
            label={t('Verified App Features', 'सत्यापित ऐप फीचर्स')}
            hint={t('Sirf asli aur tested features likhein.', 'केवल असली और जांचे हुए फीचर्स लिखें।')}
          >
            <textarea
              rows={5}
              value={settings.verifiedFeatures}
              onChange={(e) => setSettings({ ...settings, verifiedFeatures: e.target.value })}
              placeholder={t(
                'e.g., Mobile sale billing, repair job card, customer khata, stock alert...',
                'जैसे: मोबाइल बिलिंग, रिपेयर जॉब कार्ड, ग्राहक खाता, स्टॉक अलर्ट...'
              )}
              className={inputClass}
            />
          </Field>
          <Field label={t('Verified Plans & Pricing', 'सत्यापित प्लान और कीमत')}>
            <textarea
              rows={3}
              value={settings.verifiedPricing}
              onChange={(e) => setSettings({ ...settings, verifiedPricing: e.target.value })}
              placeholder={t('e.g., Apne asli monthly/yearly INR plans likhein.', 'अपनी असली मासिक/वार्षिक कीमत लिखें।')}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Official Support Contact', 'आधिकारिक सपोर्ट नंबर/ईमेल')}>
              <input
                type="text"
                value={settings.supportContact}
                onChange={(e) => setSettings({ ...settings, supportContact: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('UPI Payment Instructions', 'UPI भुगतान निर्देश')}>
              <input
                type="text"
                value={settings.upiInstructions}
                onChange={(e) => setSettings({ ...settings, upiInstructions: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label={t('Sales Rules / Boundaries', 'सेल्स नियम')}>
            <textarea
              rows={2}
              value={settings.boundariesNote}
              onChange={(e) => setSettings({ ...settings, boundariesNote: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-emerald-400 font-medium">
              {settingsSaved ? t('Verified product sheet save ho gayi.', 'सत्यापित प्रोडक्ट शीट सेव हो गई।') : ''}
            </span>
            <button type="submit" disabled={savingSettings} className={btnPrimaryClass}>
              <Save className="w-4 h-4" />
              <span>{savingSettings ? t('Saving...', 'सेव हो रहा...') : t('Save Karein', 'सेव करें')}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
