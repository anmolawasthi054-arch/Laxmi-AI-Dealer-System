import React, { useMemo, useState } from 'react';
import { Plus, Edit2, Search, Wand2, Lock, ShieldAlert } from 'lucide-react';
import type { DealerDataset, LifecycleStatus, ShopRecord } from '../../types';
import { normalizeContact } from '../../lib/utils';
import { createRecord, logActivity, updateRecord } from '../../lib/firestoreService';
import { useLanguage } from '../../lib/i18n';
import {
  WHITE_LABEL_THEMES,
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

interface ShopsViewProps {
  data: DealerDataset;
  onChanged: () => Promise<void>;
}

const EMPTY_SHOP = {
  customerId: '',
  shopName: '',
  ownerName: '',
  contactNumber: '',
  city: '',
  area: '',
  repairingAvailable: false,
  mobileSellingAvailable: true,
  installedApkVersion: '2.0',
  lifecycleStatus: 'onboarding' as LifecycleStatus,
  deviceId: '',
  selectedTheme: WHITE_LABEL_THEMES[0].name as string,
  lockStatus: 'active' as LockStatus,
  sheetSyncStatus: 'pending' as SheetSyncStatus,
  notes: '',
};

export function ShopsView({ data, onChanged }: ShopsViewProps) {
  const { lang, t, statusText } = useLanguage();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ShopRecord | null>(null);
  const [form, setForm] = useState({ ...EMPTY_SHOP });
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.shops.filter((s) => {
      if (!q) return true;
      const parsed = parseRecordMeta(s.notes);
      return (
        s.shopName.toLowerCase().includes(q) ||
        s.customerId.toLowerCase().includes(q) ||
        (parsed.meta.deviceId ?? '').toLowerCase().includes(q) ||
        (parsed.meta.selectedTheme ?? '').toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q)
      );
    });
  }, [data.shops, search]);

  const openCreate = () => {
    const devId = generateDeviceId();
    setEditing(null);
    setForm({
      ...EMPTY_SHOP,
      customerId: devId,
      deviceId: devId,
    });
    setOpen(true);
  };

  const openEdit = (shop: ShopRecord) => {
    const parsed = parseRecordMeta(shop.notes);
    setEditing(shop);
    setForm({
      customerId: shop.customerId,
      shopName: shop.shopName,
      ownerName: shop.ownerName,
      contactNumber: shop.contactNumber,
      city: shop.city,
      area: shop.area,
      repairingAvailable: shop.repairingAvailable,
      mobileSellingAvailable: shop.mobileSellingAvailable,
      installedApkVersion: shop.installedApkVersion ?? '2.0',
      lifecycleStatus: shop.lifecycleStatus,
      deviceId: parsed.meta.deviceId || (shop.customerId.startsWith('LMS-') ? shop.customerId : generateDeviceId()),
      selectedTheme: parsed.meta.selectedTheme || WHITE_LABEL_THEMES[0].name,
      lockStatus: parsed.meta.lockStatus || (shop.lifecycleStatus === 'expired' ? 'soft_locked' : 'active'),
      sheetSyncStatus: parsed.meta.sheetSyncStatus || 'pending',
      notes: parsed.cleanText,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalized = normalizeContact(form.contactNumber);
      const serializedNotes = serializeRecordMeta(
        form.notes,
        {
          deviceId: form.deviceId.trim(),
          selectedTheme: form.selectedTheme,
          lockStatus: form.lockStatus,
          sheetSyncStatus: form.sheetSyncStatus,
        },
        1950
      );

      const payload = {
        customerId: form.customerId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
        shopName: form.shopName.trim().slice(0, 160),
        ownerName: form.ownerName.trim().slice(0, 120),
        contactNumber: form.contactNumber.trim().slice(0, 25),
        normalizedContact: normalized,
        city: form.city.trim().slice(0, 100),
        area: form.area.trim().slice(0, 120),
        repairingAvailable: form.repairingAvailable,
        mobileSellingAvailable: form.mobileSellingAvailable,
        installedApkVersion: form.installedApkVersion.trim().slice(0, 40),
        lifecycleStatus: form.lifecycleStatus,
        notes: serializedNotes,
      };

      if (editing) {
        await updateRecord('shops', editing.id, payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Shop updated',
          entityType: 'shops',
          entityId: editing.id,
          summary: `Updated customer shop ${payload.shopName} · ${form.deviceId} (${form.lockStatus}).`,
          status: 'completed',
        });
      } else {
        const id = await createRecord('shops', payload);
        await logActivity({
          actorType: 'admin',
          actorName: 'Admin',
          action: 'Shop added',
          entityType: 'shops',
          entityId: id,
          summary: `Registered shop ${payload.shopName} · ${form.deviceId} (${form.selectedTheme}).`,
          status: 'completed',
        });
      }
      setOpen(false);
      await onChanged();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Customer Shops CRM (Grahak Dukanein)', 'कस्टमर शॉप्स CRM (ग्राहक दुकानें)')}
        description={t(
          'Laxmi Mobile Shop APK white-label shops — Device ID (LMS-XXXX-XXXX), 6 themes, lockStatus aur Google Sheet sync ke saath.',
          'लक्ष्मी मोबाइल शॉप APK व्हाइट-लेबल दुकानें — Device ID (LMS-XXXX-XXXX), 6 थीम्स, लॉक स्थिति और Google Sheet सिंक के साथ।'
        )}
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>{t('Shop Jodein', 'शॉप जोड़ें')}</span>
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('Shop naam, Device ID (LMS-), theme, city search karein...', 'दुकान नाम, Device ID (LMS-), थीम, शहर खोजें...')}
          className={`${inputClass} pl-9`}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t('Abhi koi customer shop nahi hai', 'अभी कोई कस्टमर शॉप नहीं है')}
          description={t(
            'Lead CRM se kisi lead ko convert karein ya seedha mobile shop register karein.',
            'लीड CRM से किसी लीड को कन्वर्ट करें या सीधे मोबाइल शॉप रजिस्टर करें।'
          )}
          actionLabel={t('Shop Register Karein', 'शॉप रजिस्टर करें')}
          onAction={openCreate}
        />
      ) : (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Device ID / Customer', 'Device ID / ग्राहक')}</th>
                  <th className="px-4 py-3">{t('Shop & Malik', 'दुकान और मालिक')}</th>
                  <th className="px-4 py-3">{t('White-Label Theme', 'थीम')}</th>
                  <th className="px-4 py-3">{t('Lock & Sync', 'लॉक व सिंक')}</th>
                  <th className="px-4 py-3">{t('Contact', 'संपर्क')}</th>
                  <th className="px-4 py-3">{t('Lifecycle', 'स्थिति')}</th>
                  <th className="px-4 py-3 text-right">{t('Edit', 'एडिट')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((shop) => {
                  const parsed = parseRecordMeta(shop.notes);
                  const devId = parsed.meta.deviceId || shop.customerId;
                  const themeName = parsed.meta.selectedTheme || WHITE_LABEL_THEMES[0].name;
                  const themeDef = WHITE_LABEL_THEMES.find((x) => x.name === themeName);
                  const lck: LockStatus = parsed.meta.lockStatus || 'active';
                  const syn: SheetSyncStatus = parsed.meta.sheetSyncStatus || 'pending';
                  return (
                    <tr key={shop.id} className="hover:bg-navy-900/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-mono tabular-nums text-xs text-gold-300">{devId}</div>
                        {devId !== shop.customerId && (
                          <div className="font-mono text-[10px] text-slate-500">{shop.customerId}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-100">{shop.shopName}</div>
                        <div className="text-xs text-slate-400">
                          {[shop.ownerName, shop.city].filter(Boolean).join(' · ') || '—'}
                        </div>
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
                      <td className="px-4 py-3 text-xs">
                        <div
                          className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${
                            lck === 'clock_tamper' || lck === 'expiring_soon'
                              ? 'text-rose-300'
                              : lck === 'soft_locked'
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                          }`}
                        >
                          {lck === 'soft_locked' && <Lock className="w-3 h-3" />}
                          {lck === 'clock_tamper' && <ShieldAlert className="w-3 h-3" />}
                          <span>{statusText(lck)}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{statusText(syn)}</div>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-200">
                        <div>{shop.contactNumber || '—'}</div>
                        <div className="text-[10px] text-slate-500">v{shop.installedApkVersion || '2.0'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <StatusText status={shop.lifecycleStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(shop)}
                          title={t('Shop Edit karein', 'शॉप एडिट करें')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-navy-800 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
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

      <Modal
        open={open}
        title={editing ? t('Customer Shop Edit Karein', 'कस्टमर शॉप एडिट करें') : t('Customer Shop Register Karein', 'कस्टमर शॉप रजिस्टर करें')}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('Customer ID', 'कस्टमर ID')} required>
              <input
                type="text"
                required
                disabled={Boolean(editing)}
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label={t('Device ID (LMS-XXXX-XXXX)', 'Device ID (LMS-XXXX-XXXX)')} required>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  required
                  value={form.deviceId}
                  onChange={(e) => setForm({ ...form, deviceId: e.target.value.toUpperCase() })}
                  placeholder="LMS-XXXX-XXXX"
                  className={`${inputClass} font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, deviceId: generateDeviceId() })}
                  title={t('Generate Device ID', 'नया Device ID बनाएं')}
                  className="px-2.5 rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300 hover:bg-gold-500/25 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-4 h-4" />
                </button>
              </div>
            </Field>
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
            <Field label={t('White-Label Theme (6)', 'व्हाइट-लेबल थीम (6)')}>
              <select
                value={form.selectedTheme}
                onChange={(e) => setForm({ ...form, selectedTheme: e.target.value })}
                className={inputClass}
              >
                {WHITE_LABEL_THEMES.map((th) => (
                  <option key={th.name} value={th.name}>
                    {th.name} ({lang === 'hindi' ? th.nameHi : th.name})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('Lock Status', 'लॉक स्थिति')}>
              <select
                value={form.lockStatus}
                onChange={(e) => setForm({ ...form, lockStatus: e.target.value as LockStatus })}
                className={inputClass}
              >
                <option value="active">{statusText('active')}</option>
                <option value="expiring_soon">{statusText('expiring_soon')}</option>
                <option value="soft_locked">{statusText('soft_locked')}</option>
                <option value="clock_tamper">{statusText('clock_tamper')}</option>
              </select>
            </Field>
            <Field label={t('Google Sheet Sync', 'Google Sheet सिंक')}>
              <select
                value={form.sheetSyncStatus}
                onChange={(e) => setForm({ ...form, sheetSyncStatus: e.target.value as SheetSyncStatus })}
                className={inputClass}
              >
                <option value="synced">{statusText('synced')}</option>
                <option value="pending">{statusText('pending')}</option>
                <option value="offline">{statusText('offline')}</option>
                <option value="manual_check">{statusText('manual_check')}</option>
              </select>
            </Field>
            <Field label={t('Contact Number', 'संपर्क नंबर')}>
              <input
                type="tel"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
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
            <Field label={t('Installed APK Version', 'इंस्टॉल APK वर्शन')}>
              <input
                type="text"
                value={form.installedApkVersion}
                onChange={(e) => setForm({ ...form, installedApkVersion: e.target.value })}
                placeholder="2.0"
                className={inputClass}
              />
            </Field>
            <Field label={t('Lifecycle Status', 'ग्राहक स्थिति')}>
              <select
                value={form.lifecycleStatus}
                onChange={(e) => setForm({ ...form, lifecycleStatus: e.target.value as LifecycleStatus })}
                className={inputClass}
              >
                <option value="onboarding">{statusText('onboarding')}</option>
                <option value="trial">{statusText('trial')}</option>
                <option value="active_paid">{statusText('active_paid')}</option>
                <option value="expired">{statusText('expired')}</option>
                <option value="churned">{statusText('churned')}</option>
              </select>
            </Field>
          </div>
          <Field label={t('Notes', 'नोट्स')}>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryClass}>
              {saving ? t('Save ho raha hai...', 'सेव हो रहा है...') : t('Shop Save Karein', 'शॉप सेव करें')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
