import React, { useEffect, useState } from 'react';
import { Plus, UserCheck, UserX } from 'lucide-react';
import type { AdminRecord } from '../../types';
import { addTeamAdmin, listAdmins, logActivity, updateTeamAdmin } from '../../lib/firestoreService';
import { formatDateTime } from '../../lib/utils';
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

export function TeamView({ currentAdmin }: { currentAdmin: AdminRecord }) {
  const { t, roleLabel } = useLanguage();
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'admin' | 'reviewer' | 'super_admin'>('admin');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listAdmins();
      setAdmins(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin team.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!uid.trim() || !email.trim() || !displayName.trim()) {
      setFormError(t('Saari fields bharna zaroori hai.', 'सभी फ़ील्ड भरना अनिवार्य है।'));
      return;
    }
    setSaving(true);
    try {
      await addTeamAdmin({
        uid: uid.trim(),
        email: email.trim(),
        displayName: displayName.trim(),
        role,
        active: true,
      });
      await logActivity({
        actorType: 'admin',
        actorName: currentAdmin.displayName,
        action: t('Naya team admin joda', 'नया टीम एडमिन जोड़ा'),
        entityType: 'admins',
        entityId: uid.trim(),
        summary: `${email.trim()} (${role}) ko dashboard access diya gaya.`,
        status: 'completed',
      });
      setOpen(false);
      setUid('');
      setEmail('');
      setDisplayName('');
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add admin.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: AdminRecord) => {
    if (item.uid === currentAdmin.uid) return;
    await updateTeamAdmin(item.id, {
      displayName: item.displayName,
      role: item.role,
      active: !item.active,
    });
    await logActivity({
      actorType: 'admin',
      actorName: currentAdmin.displayName,
      action: !item.active ? t('Admin active kiya', 'एडमिन सक्रिय किया') : t('Admin pause kiya', 'एडमिन रोका'),
      entityType: 'admins',
      entityId: item.uid,
      summary: `${item.email} access set to active=${!item.active}.`,
      status: 'completed',
    });
    await load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Multi-Admin Team Access', 'मल्टी-एडमिन टीम एक्सेस')}
        description={t(
          'Authorized admins ko add karein ya unka dashboard access control karein. Team members ka Google account verified hona zaroori hai.',
          'अधिकृत एडमिन जोड़ें या उनका डैशबोर्ड एक्सेस नियंत्रित करें। सभी सदस्यों का Google खाता सत्यापित होना जरूरी है।'
        )}
        actions={
          <button type="button" onClick={() => { setFormError(null); setOpen(true); }} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>{t('Admin Jodein', 'एडमिन जोड़ें')}</span>
          </button>
        }
      />

      <div className="bg-navy-900/60 border border-gold-500/25 rounded-xl px-5 py-3.5 text-xs text-slate-200 leading-relaxed">
        {t(
          'Note: Naye member ko Firestore mein add karne ke saath agar unhein AI Manager endpoints bhi use karne hain, to server environment mein ADMIN_EMAILS variable mein unka email bhi add karein.',
          'नोट: नए सदस्य को Firestore में जोड़ने के साथ यदि उन्हें AI मैनेजर का उपयोग भी करना है, तो सर्वर के ADMIN_EMAILS वेरिएबल में उनका ईमेल भी जोड़ें।'
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{error}</div>
      )}

      {loading ? (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-8 text-center text-sm text-slate-400">
          {t('Team load ho rahi hai...', 'टीम लोड हो रही है...')}
        </div>
      ) : admins.length === 0 ? (
        <EmptyState
          title={t('Koi team record nahi mila', 'कोई टीम रिकॉर्ड नहीं मिला')}
          description={t('Apni dealer team ko safe access dene ke liye admin jodein.', 'अपनी टीम को सुरक्षित एक्सेस देने के लिए एडमिन जोड़ें।')}
          actionLabel={t('Admin Jodein', 'एडमिन जोड़ें')}
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Naam & Email', 'नाम और ईमेल')}</th>
                  <th className="px-4 py-3">{t('Role', 'भूमिका')}</th>
                  <th className="px-4 py-3">{t('Status', 'स्थिति')}</th>
                  <th className="px-4 py-3">{t('Updated', 'अपडेट')}</th>
                  <th className="px-4 py-3 text-right">{t('Action', 'कार्रवाई')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {admins.map((a) => (
                  <tr key={a.id} className="hover:bg-navy-900/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">
                        {a.displayName}{' '}
                        {a.uid === currentAdmin.uid && (
                          <span className="text-xs text-gold-300 font-normal">({t('Aap', 'आप')})</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 font-mono">{a.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-200">
                      {roleLabel(a.role)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <StatusText
                        status={a.active ? 'active' : 'expired'}
                        label={a.active ? t('Active', 'सक्रिय') : t('Disabled', 'निष्क्रिय')}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums text-slate-400">
                      {formatDateTime(a.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {a.uid !== currentAdmin.uid && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(a)}
                          className={btnSecondaryClass}
                        >
                          {a.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          <span>{a.active ? t('Access Rokein', 'एक्सेस रोकें') : t('Active Karein', 'सक्रिय करें')}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={open}
        title={t('Naya Authorized Admin Jodein', 'नया अधिकृत एडमिन जोड़ें')}
        subtitle={t(
          'Firebase Authentication se member ka verified UID aur email dalein.',
          'Firebase Authentication से सदस्य का सत्यापित UID और ईमेल दर्ज करें।'
        )}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleAdd} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{formError}</div>
          )}
          <Field label="Firebase Auth UID" required>
            <input
              type="text"
              required
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Google Email" required>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t('Naam (Display Name)', 'नाम')} required>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t('Role', 'भूमिका')}>
            <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className={inputClass}>
              <option value="admin">{roleLabel('admin')}</option>
              <option value="reviewer">{roleLabel('reviewer')}</option>
              <option value="super_admin">{roleLabel('super_admin')}</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryClass}>
              {t('Cancel', 'रद्द करें')}
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryClass}>
              {saving ? t('Saving...', 'सेव हो रहा...') : t('Admin Save Karein', 'एडमिन सेव करें')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
