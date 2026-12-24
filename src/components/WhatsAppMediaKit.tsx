import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  PRESET_PROMO_PHOTOS,
  WHATSAPP_MEDIA_SLOTS,
  deleteWhatsAppPhoto,
  loadWhatsAppPhotos,
  savePresetToWhatsAppSlot,
  saveWhatsAppPhoto,
  type StoredWhatsAppPhoto,
  type WhatsAppMediaSlot,
} from '../lib/whatsappMediaStore';
import { useLanguage } from '../lib/i18n';

interface WhatsAppMediaKitProps {
  onCountChange?: (count: number) => void;
  defaultOpen?: boolean;
}

export function WhatsAppMediaKit({
  onCountChange,
  defaultOpen = false,
}: WhatsAppMediaKitProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(defaultOpen);
  const [photos, setPhotos] = useState<Record<string, StoredWhatsAppPhoto>>({});
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [presetPickerSlot, setPresetPickerSlot] = useState<WhatsAppMediaSlot['id'] | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  const rebuildPreviews = (next: Record<string, StoredWhatsAppPhoto>) => {
    setPreviewUrls((prev) => {
      Object.values(prev).forEach((u) => URL.revokeObjectURL(u));
      const out: Record<string, string> = {};
      Object.values(next).forEach((item) => {
        if (item?.blob) out[item.slotId] = URL.createObjectURL(item.blob);
      });
      return out;
    });
    const count = WHATSAPP_MEDIA_SLOTS.filter((s) => Boolean(next[s.id]?.blob)).length;
    onCountChange?.(count);
  };

  useEffect(() => {
    let alive = true;
    void loadWhatsAppPhotos().then((loaded) => {
      if (!alive) return;
      setPhotos(loaded);
      rebuildPreviews(loaded);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readyCount = WHATSAPP_MEDIA_SLOTS.filter((s) => Boolean(photos[s.id]?.blob)).length;

  const handleFileChange = async (
    slot: WhatsAppMediaSlot,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusySlot(slot.id);
    setStatusMsg(null);
    try {
      const saved = await saveWhatsAppPhoto(slot.id, file.name, file);
      const next = { ...photos, [slot.id]: saved };
      setPhotos(next);
      rebuildPreviews(next);
      setStatusMsg(
        t(
          `Slot ${slot.order} (${slot.defaultFileName}) ke liye "${file.name}" attach ho gaya!`,
          `स्लॉट ${slot.order} (${slot.defaultFileName}) के लिए "${file.name}" जुड़ गया!`
        )
      );
    } catch {
      setStatusMsg(
        t('Photo save nahi ho paya. Kripya doosra image try karein.', 'फ़ोटो सेव नहीं हो पाया। कृपया दूसरा इमेज चुनें।')
      );
    } finally {
      setBusySlot(null);
    }
  };

  const handlePickPreset = async (slotId: WhatsAppMediaSlot['id'], presetIdx: number) => {
    const preset = PRESET_PROMO_PHOTOS[presetIdx];
    if (!preset) return;
    setBusySlot(slotId);
    setStatusMsg(null);
    try {
      const saved = await savePresetToWhatsAppSlot(slotId, preset);
      const next = { ...photos, [slotId]: saved };
      setPhotos(next);
      rebuildPreviews(next);
      setPresetPickerSlot(null);
      setStatusMsg(
        t(
          `Built-in photo "${preset.label}" attach ho gaya!`,
          `इनबिल्ट फ़ोटो "${preset.labelHi}" जुड़ गया!`
        )
      );
    } finally {
      setBusySlot(null);
    }
  };

  const handleRemove = async (slotId: WhatsAppMediaSlot['id']) => {
    setBusySlot(slotId);
    try {
      await deleteWhatsAppPhoto(slotId);
      const next = { ...photos };
      delete next[slotId];
      setPhotos(next);
      rebuildPreviews(next);
    } finally {
      setBusySlot(null);
    }
  };

  return (
    <div className="rounded-xl border border-gold-500/30 bg-obsidian/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-navy-900/45 transition-colors cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <ImageIcon className="w-4 h-4 text-gold-400 shrink-0" />
          <span className="font-semibold text-gold-200">
            {t(
              'WhatsApp Pitch Photo Attach Kit (3923.png → 3925.png → 3926.png)',
              'व्हाट्सएप पिच फ़ोटो अटैच किट (3923.png → 3925.png → 3926.png)'
            )}
          </span>
          <span
            className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
              readyCount > 0
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-navy-950 text-slate-400'
            }`}
          >
            {readyCount}/3 {t('Photos Attached', 'फ़ोटो जुड़े')}
          </span>
        </div>
        <span className="text-[11px] font-medium text-gold-300">
          {open ? t('Hide Photos', 'छुपाएं') : t('Attach / Change Photos', 'फ़ोटो जोड़ें / बदलें')}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-3">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {t(
              'Apne phone gallery ya PC se 3 promo photos (ya koi bhi shop photo) attach karein. Yeh aapke browser mein safe rehte hain (Firestore storage bharta nahi). Android par "Photo + WhatsApp" button se photo aur pitch ek saath WhatsApp mein khulenge; desktop par photos 1→2→3 download + pitch copy ho jayega.',
              'अपने फ़ोन गैलरी या कंप्यूटर से 3 प्रोमो फ़ोटो (या कोई भी शॉप फ़ोटो) जोड़ें। ये आपके ब्राउज़र में सुरक्षित रहते हैं। Android पर "फ़ोटो + WhatsApp" से फ़ोटो व पिच एक साथ खुलते हैं; डेस्कटॉप पर फ़ोटो 1→2→3 डाउनलोड और पिच कॉपी हो जाता है।'
            )}
          </p>

          {statusMsg && (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-3 py-1.5 text-[11px] text-emerald-200 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {statusMsg}
              </span>
              <button
                type="button"
                onClick={() => setStatusMsg(null)}
                className="underline cursor-pointer shrink-0"
              >
                {t('Band', 'बंद')}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {WHATSAPP_MEDIA_SLOTS.map((slot) => {
              const saved = photos[slot.id];
              const preview = previewUrls[slot.id];
              const isBusy = busySlot === slot.id;
              return (
                <div
                  key={slot.id}
                  className="rounded-lg border border-slate-800 bg-navy-950/90 p-3 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-gold-300">
                        {slot.order}. {slot.defaultFileName}
                      </div>
                      <div className="text-xs font-medium text-slate-200 truncate">
                        {t(slot.label, slot.labelHi)}
                      </div>
                    </div>
                    {saved && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRemove(slot.id)}
                        title={t('Remove photo', 'फ़ोटो हटाएं')}
                        aria-label={t('Remove photo', 'फ़ोटो हटाएं')}
                        className="p-1 rounded border border-rose-500/35 text-rose-300 hover:bg-rose-950/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="h-28 rounded-lg border border-dashed border-slate-700 bg-obsidian/80 overflow-hidden flex items-center justify-center">
                    {preview ? (
                      <img
                        src={preview}
                        alt={saved?.fileName || slot.defaultFileName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center px-2 text-[11px] text-slate-500">
                        <ImageIcon className="w-5 h-5 mx-auto mb-1 opacity-60" />
                        <span>{t('No photo yet', 'अभी फ़ोटो नहीं जुड़ा')}</span>
                      </div>
                    )}
                  </div>

                  {saved && (
                    <div className="text-[10px] font-mono text-emerald-300 truncate">
                      ✓ {saved.fileName}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 mt-auto">
                    <label className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md border border-gold-500/40 bg-gold-500/15 hover:bg-gold-500/25 text-[11px] font-medium text-gold-200 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{saved ? t('Change', 'बदलें') : t('Upload', 'अपलोड')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        onChange={(e) => void handleFileChange(slot, e)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        setPresetPickerSlot((cur) => (cur === slot.id ? null : slot.id))
                      }
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 bg-obsidian hover:border-gold-500/40 text-[11px] text-slate-200 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3 h-3 text-gold-400" />
                      <span>{t('Ready', 'रेडी')}</span>
                    </button>
                  </div>

                  {presetPickerSlot === slot.id && (
                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800">
                      {PRESET_PROMO_PHOTOS.map((preset, idx) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => void handlePickPreset(slot.id, idx)}
                          className="group rounded border border-slate-700 hover:border-gold-400 overflow-hidden bg-obsidian text-left cursor-pointer"
                          title={t(preset.label, preset.labelHi)}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-11 object-cover group-hover:scale-105 transition-transform"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
