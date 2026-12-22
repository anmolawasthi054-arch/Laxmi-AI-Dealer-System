import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { DealerDataset } from '../../types';
import { formatCurrencyINR } from '../../lib/utils';
import { useLanguage } from '../../lib/i18n';
import { PageHeader, EmptyState } from '../ui/Shared';

export function AnalyticsView({ data }: { data: DealerDataset }) {
  const { t, statusText } = useLanguage();
  const bySource = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of data.leads) {
      const key = l.leadSource || 'Unspecified';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [data.leads]);

  const byCity = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of data.leads) {
      const key = l.city || 'Unspecified';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [data.leads]);

  const byStatus = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of data.leads) {
      const key = statusText(l.followUpStatus);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [data.leads, statusText]);

  const revenueByPlan = useMemo(() => {
    const totals = new Map<string, number>();
    for (const p of data.payments) {
      if (p.verificationStatus !== 'verified') continue;
      totals.set(p.selectedPlan, (totals.get(p.selectedPlan) ?? 0) + (Number(p.amount) || 0));
    }
    return Array.from(totals.entries()).map(([name, amount]) => ({ name, amount }));
  }, [data.payments]);

  const hasAnyData = data.leads.length > 0 || data.payments.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Analytics & Reports', 'एनालिटिक्स और रिपोर्ट')}
        description={t(
          'Aapke asli Firestore leads, trials, subscriptions aur admin-verified payments se bani live report.',
          'आपके असली Firestore लीड, ट्रायल, सब्सक्रिप्शन और एडमिन-सत्यापित पेमेंट से बनी लाइव रिपोर्ट।'
        )}
      />

      {!hasAnyData ? (
        <EmptyState
          title={t('Abhi koi analytics data nahi hai', 'अभी कोई एनालिटिक्स डेटा नहीं है')}
          description={t(
            'Jaise hi aap asli mobile shop leads jodenge aur UPI payment verify karenge, yahan charts dikhne lagenge.',
            'जैसे ही आप असली मोबाइल शॉप लीड जोड़ेंगे और UPI पेमेंट वेरिफाई करेंगे, यहाँ चार्ट दिखने लगेंगे।'
          )}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-100">
              {t('Source Ke Hisaab Se Leads', 'सोर्स के अनुसार लीड')}
            </h3>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bySource} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#334155' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#091326', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                    cursor={{ fill: 'rgba(217, 154, 38, 0.08)' }}
                  />
                  <Bar dataKey="count" name={t('Leads', 'लीड')} fill="#d99a26" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-100">
              {t('City Ke Hisaab Se Leads', 'शहर के अनुसार लीड')}
            </h3>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCity} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#334155' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#091326', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                    cursor={{ fill: 'rgba(240, 185, 75, 0.08)' }}
                  />
                  <Bar dataKey="count" name={t('Leads', 'लीड')} fill="#f0b94b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-100">
              {t('Pipeline Status Breakdown', 'पाइपलाइन स्थिति विवरण')}
            </h3>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byStatus} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#334155' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#091326', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                    cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
                  />
                  <Bar dataKey="count" name={t('Leads', 'लीड')} fill="#38bdf8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-navy-950 border border-slate-800/90 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-100">
              {t('Plan Ke Hisaab Se Verified Kamai', 'प्लान के अनुसार सत्यापित कमाई')}
            </h3>
            {revenueByPlan.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                {t('Abhi koi verified payment nahi hai.', 'अभी कोई सत्यापित पेमेंट नहीं है।')}
              </div>
            ) : (
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByPlan} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#091326', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                      formatter={(val: unknown) => formatCurrencyINR(Number(val) || 0)}
                      cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }}
                    />
                    <Bar dataKey="amount" name={t('Verified INR', 'सत्यापित ₹')} fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
