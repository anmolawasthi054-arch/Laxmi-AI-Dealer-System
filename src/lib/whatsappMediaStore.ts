import { buildWhatsAppShareUrl } from './utils';
import heroOwnerCounter from '../assets/images/laxmi_hero_owner_counter_1797943668612.jpg';
import heroShopFamily from '../assets/images/laxmi_hero_shop_family_1797943642814.jpg';
import featOwnerPanel from '../assets/images/feat_owner_panel_growth_1797945831137.jpg';
import featRepair90Min from '../assets/images/feat_repair_90min_1797945829522.jpg';
import featVoiceAi from '../assets/images/feat_voice_ai_exchange_1797945828550.jpg';
import featGoldenCard from '../assets/images/feat_golden_card_qr_1797945831227.jpg';

export interface WhatsAppMediaSlot {
  id: 'slot_1' | 'slot_2' | 'slot_3';
  order: 1 | 2 | 3;
  defaultFileName: string;
  label: string;
  labelHi: string;
}

export interface StoredWhatsAppPhoto {
  slotId: WhatsAppMediaSlot['id'];
  fileName: string;
  mimeType: string;
  blob: Blob;
  updatedAt: number;
}

export interface PresetPromoPhoto {
  id: string;
  label: string;
  labelHi: string;
  fileName: string;
  url: string;
}

export const WHATSAPP_MEDIA_SLOTS: readonly WhatsAppMediaSlot[] = [
  {
    id: 'slot_1',
    order: 1,
    defaultFileName: '3923.png',
    label: 'New Year Offer 2027 / Digital Power',
    labelHi: 'नया साल ऑफर 2027 / डिजिटल पावर',
  },
  {
    id: 'slot_2',
    order: 2,
    defaultFileName: '3925.png',
    label: 'Smart Dukan Kranti',
    labelHi: 'स्मार्ट दुकान क्रांति',
  },
  {
    id: 'slot_3',
    order: 3,
    defaultFileName: '3926.png',
    label: 'Custom Smart Shop App',
    labelHi: 'कस्टम स्मार्ट शॉप ऐप',
  },
];

export const PRESET_PROMO_PHOTOS: readonly PresetPromoPhoto[] = [
  {
    id: 'owner_counter',
    label: 'Owner Counter App',
    labelHi: 'ओनर काउंटर ऐप',
    fileName: 'laxmi-owner-counter.jpg',
    url: heroOwnerCounter,
  },
  {
    id: 'shop_family',
    label: 'Digital Shop Banner',
    labelHi: 'डिजिटल शॉप बैनर',
    fileName: 'laxmi-digital-shop.jpg',
    url: heroShopFamily,
  },
  {
    id: 'owner_panel',
    label: 'Owner Control Panel',
    labelHi: 'ओनर कंट्रोल पैनल',
    fileName: 'laxmi-owner-panel.jpg',
    url: featOwnerPanel,
  },
  {
    id: 'repair_90min',
    label: '90-Min Repair Card',
    labelHi: '90-मिनट रिपेयर कार्ड',
    fileName: 'laxmi-repair-90min.jpg',
    url: featRepair90Min,
  },
  {
    id: 'voice_ai',
    label: 'Voice AI & Exchange',
    labelHi: 'वॉइस AI व एक्सचेंज',
    fileName: 'laxmi-voice-ai.jpg',
    url: featVoiceAi,
  },
  {
    id: 'golden_card',
    label: 'Golden QR Card',
    labelHi: 'गोल्डन QR कार्ड',
    fileName: 'laxmi-golden-qr.jpg',
    url: featGoldenCard,
  },
];

const DB_NAME = 'laxmi_wa_media_kit_v1';
const STORE_NAME = 'photos';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open photo store.'));
  });
}

export async function loadWhatsAppPhotos(): Promise<Record<string, StoredWhatsAppPhoto>> {
  try {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const map: Record<string, StoredWhatsAppPhoto> = {};
        const items = (req.result as StoredWhatsAppPhoto[]) || [];
        for (const item of items) {
          if (item?.slotId && item.blob) map[item.slotId] = item;
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read photos.'));
    });
  } catch {
    return {};
  }
}

export async function saveWhatsAppPhoto(
  slotId: WhatsAppMediaSlot['id'],
  fileName: string,
  blob: Blob
): Promise<StoredWhatsAppPhoto> {
  const record: StoredWhatsAppPhoto = {
    slotId,
    fileName: fileName || `${slotId}.png`,
    mimeType: blob.type || 'image/png',
    blob,
    updatedAt: Date.now(),
  };
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save photo.'));
  });
  return record;
}

export async function savePresetToWhatsAppSlot(
  slotId: WhatsAppMediaSlot['id'],
  preset: PresetPromoPhoto
): Promise<StoredWhatsAppPhoto> {
  const res = await fetch(preset.url);
  const blob = await res.blob();
  return saveWhatsAppPhoto(slotId, preset.fileName, blob);
}

export async function deleteWhatsAppPhoto(slotId: WhatsAppMediaSlot['id']): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(slotId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to remove photo.'));
  });
}

export function getOrderedPhotos(
  map: Record<string, StoredWhatsAppPhoto>
): StoredWhatsAppPhoto[] {
  return WHATSAPP_MEDIA_SLOTS.map((s) => map[s.id]).filter(
    (p): p is StoredWhatsAppPhoto => Boolean(p?.blob)
  );
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function sharePitchWithPhotos(opts: {
  text: string;
  phone?: string;
  title?: string;
}): Promise<{
  mode: 'native_share' | 'desktop_fallback' | 'text_only';
  photoCount: number;
  whatsappUrl: string | null;
}> {
  const stored = await loadWhatsAppPhotos();
  const ordered = getOrderedPhotos(stored);
  const whatsappUrl = opts.phone ? buildWhatsAppShareUrl(opts.phone, opts.text) : null;

  // Always copy text cleanly as a helper
  try {
    await navigator.clipboard.writeText(opts.text);
  } catch {
    // clipboard may be blocked in some iframes
  }

  if (ordered.length === 0) {
    return { mode: 'text_only', photoCount: 0, whatsappUrl };
  }

  const files = ordered.map(
    (p) => new File([p.blob], p.fileName, { type: p.mimeType || 'image/png' })
  );

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files }))) {
    try {
      await nav.share({
        title: opts.title || 'Laxmi Mobile Shop APK Pitch',
        text: opts.text,
        files,
      });
      return { mode: 'native_share', photoCount: files.length, whatsappUrl };
    } catch (err) {
      // User cancelled share sheet OR iframe blocked Web Share → fall back to download + link
      if (err instanceof Error && err.name === 'AbortError') {
        return { mode: 'native_share', photoCount: files.length, whatsappUrl };
      }
    }
  }

  // Desktop / iframe fallback: download attached photos in exact order 1 → 2 → 3
  ordered.forEach((p, idx) => {
    window.setTimeout(() => downloadBlob(p.blob, `${idx + 1}_${p.fileName}`), idx * 250);
  });
  return { mode: 'desktop_fallback', photoCount: files.length, whatsappUrl };
}
