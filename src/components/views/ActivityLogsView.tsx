import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { DealerDataset } from '../../types';
import { formatDateTime } from '../../lib/utils';
import { useLanguage } from '../../lib/i18n';
import { PageHeader, EmptyState, StatusText, inputClass } from '../ui/Shared';

export function ActivityLogsView({ data }: { data: DealerDataset }) {
  const { t, statusText } = useLanguage();
  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.activityLogs.filter((l) => {
      if (actorFilter !== 'all' && l.actorType !== actorFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q)
      );
    });
  }, [data.activityLogs, search, actorFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Activity & Audit Logs (Itihas)', 'एक्टिविटी और ऑडिट लॉग्स (इतिहास)')}
        description={t(
          'AI Manager, specialist agents, approvals, lead imports aur payment verifications ka surakshit itihas (delete nahi ho sakta).',
          'AI मैनेजर, विशेषज्ञ एजेंट, मंज़ूरी, लीड इम्पोर्ट और पेमेंट वेरिफिकेशन का सुरक्षित इतिहास (डिलीट नहीं हो सकता)।'
        )}
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Action, actor ya summary search karein...', 'एक्शन, नाम या सारांश खोजें...')}
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className={`${inputClass} sm:w-52`}
        >
          <option value="all">{t('Sabhi Actors', 'सभी')}</option>
          <option value="admin">{t('Admin', 'एडमिन')}</option>
          <option value="ai_manager">{t('AI Manager', 'AI मैनेजर')}</option>
          <option value="specialist_agent">{t('Specialist Agents', 'स्पेशलिस्ट एजेंट')}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t('Koi activity log nahi mila', 'कोई एक्टिविटी लॉग नहीं मिला')}
          description={t(
            'Laxmi AI Dealer ka har zaroori kaam yahan hamesha ke liye record hota hai.',
            'लक्ष्मी AI डीलर का हर ज़रूरी काम यहाँ हमेशा के लिए रिकॉर्ड होता है।'
          )}
        />
      ) : (
        <div className="bg-navy-950 border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-obsidian border-b border-slate-800/90 text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('Samay (Time)', 'समय')}</th>
                  <th className="px-4 py-3">{t('Kisne Kiya', 'किसने किया')}</th>
                  <th className="px-4 py-3">{t('Action', 'काम')}</th>
                  <th className="px-4 py-3">{t('Summary', 'विवरण')}</th>
                  <th className="px-4 py-3">{t('Status', 'स्थिति')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-navy-900/50 transition-colors">
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-slate-100">{log.actorName}</div>
                      <div className="text-slate-400">{statusText(log.actorType)}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-gold-300 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300 max-w-md">{log.summary}</td>
                    <td className="px-4 py-3 text-xs">
                      <StatusText status={log.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
