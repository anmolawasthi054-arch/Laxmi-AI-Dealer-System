import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  CheckCircle2,
  Edit2,
  XCircle,
  Trash2,
  Film,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { formatDateTime } from '../lib/utils';
import { btnPrimaryClass, btnSecondaryClass, btnDangerClass } from './ui/Shared';

interface CompactReelQueueCardProps {
  title: string;
  subtitle: string;
  body: string;
  createdAt: Parameters<typeof formatDateTime>[0];
  deleting?: boolean;
  onApprove: () => void;
  onEdit: () => void;
  onReject: () => void;
  onDelete: () => void;
}

interface ParsedStep {
  id: string;
  range: string;
  label: string;
  labelHi: string;
  text: string;
  accent: string;
}

function parseReelSteps(title: string, body: string): ParsedStep[] {
  const cleanLines = body
    .split('\n')
    .map((l) => l.replace(/^[•*\-\d.)\s]+/, '').trim())
    .filter(Boolean);

  const hookMatch = body.match(/(?:Hook|हुक)\s*[:\-]\s*([\s\S]*?)(?=(?:\n\s*(?:Script|स्क्रिप्ट|Problem|समस्या|Call To Action|CTA|कॉल)|$))/i);
  const scriptMatch = body.match(/(?:Script|स्क्रिप्ट)\s*[:\-]\s*([\s\S]*?)(?=(?:\n\s*(?:Call To Action|CTA|कॉल)|$))/i);
  const ctaMatch = body.match(/(?:Call To Action|CTA|कॉल-टू-एक्शन)\s*[:\-]\s*([\s\S]*?)$/i);

  const scriptLines = (scriptMatch?.[1] ?? '')
    .split('\n')
    .map((l) => l.replace(/^[•*\-\d.)\s]+/, '').trim())
    .filter(Boolean);

  const fallbackHook = hookMatch?.[1]?.trim() || cleanLines[0] || title;
  const fallbackProblem =
    scriptLines[0] ||
    cleanLines.find((l) => /problem|samasya|register|parchi|miss|loss|दिक्कत|समस्या/i.test(l)) ||
    cleanLines[1] ||
    'Manual register aur miss hue follow-ups se roz bikri kam hoti hai.';
  const fallbackApk =
    scriptLines[1] ||
    cleanLines.find((l) => /laxmi|apk|theme|logo|branding|white-label|ऐप|थीम|लोगो/i.test(l)) ||
    cleanLines[2] ||
    'Laxmi Mobile Shop APK: 1-tap logo + 6 themes, Device ID aur PIN-locked owner panel.';
  const fallbackTrial =
    scriptLines[2] ||
    cleanLines.find((l) => /10[\s-]*day|trial|499|2,?499|299|soft-lock|ट्रायल|लॉक/i.test(l)) ||
    cleanLines[3] ||
    '10-Day Free Demo (Data 100% safe soft-lock) · Monthly ₹499 / 6-Monthly ₹2,499 · Add-On Book ₹299.';
  const fallbackCta =
    ctaMatch?.[1]?.trim() ||
    cleanLines[cleanLines.length - 1] ||
    "DM 'TRIAL' karein aur 10-day free Demo APK paayein.";

  return [
    {
      id: 'hook',
      range: '0–5s',
      label: 'Hook',
      labelHi: 'हुक',
      text: fallbackHook.slice(0, 220),
      accent: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    },
    {
      id: 'problem',
      range: '5–12s',
      label: 'Problem',
      labelHi: 'समस्या',
      text: fallbackProblem.slice(0, 220),
      accent: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    },
    {
      id: 'apk',
      range: '12–25s',
      label: 'Laxmi APK',
      labelHi: 'लक्ष्मी APK',
      text: fallbackApk.slice(0, 220),
      accent: 'border-gold-400/50 bg-gold-500/15 text-gold-200',
    },
    {
      id: 'trial',
      range: '25–33s',
      label: '10-Day Trial',
      labelHi: '10-दिन ट्रायल',
      text: fallbackTrial.slice(0, 220),
      accent: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    },
    {
      id: 'cta',
      range: '33–40s',
      label: 'CTA',
      labelHi: 'अपील (CTA)',
      text: fallbackCta.slice(0, 220),
      accent: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
    },
  ];
}

export function CompactReelQueueCard({
  title,
  subtitle,
  body,
  createdAt,
  deleting = false,
  onApprove,
  onEdit,
  onReject,
  onDelete,
}: CompactReelQueueCardProps) {
  const { lang, t } = useLanguage();
  const steps = useMemo(() => parseReelSteps(title, body), [title, body]);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => (prev + 1) % steps.length);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [stepIdx, playing, steps.length]);

  const active = steps[stepIdx];

  return (
    <div className="px-5 py-4 space-y-3">
      {/* Top Meta Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 min-w-0">
          <Film className="w-3.5 h-3.5 text-gold-400 shrink-0" />
          <span className="font-semibold text-slate-100 truncate">{title}</span>
          <span aria-hidden="true">·</span>
          <span>{subtitle}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatDateTime(createdAt)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{playing ? t('Pause', 'रोकें') : t('Play', 'चलाएं')}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{expanded ? t('Chhupayein', 'छुपाएं') : t('Poori Script', 'पूरी स्क्रिप्ट')}</span>
          </button>
        </div>
      </div>

      {/* Compact 5-Step Interactive Reel Timeline */}
      <div className="rounded-xl border border-gold-500/25 bg-[#071124] p-3 space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {steps.map((s, idx) => {
            const isCurrent = idx === stepIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIdx(idx);
                }}
                className={`text-left rounded-lg border px-2 py-1.5 transition-all cursor-pointer ${
                  isCurrent
                    ? `${s.accent} shadow-sm`
                    : 'border-slate-800 bg-obsidian/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="font-mono text-[10px] opacity-85">{s.range}</div>
                <div className="text-[11px] font-semibold truncate">
                  {lang === 'hindi' ? s.labelHi : s.label}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Step Spotlight */}
        <div className="rounded-lg border border-slate-800 bg-obsidian/90 px-3 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="min-w-0">
            <span className="font-mono text-[11px] font-semibold text-gold-300 mr-2">
              {active.range} · {lang === 'hindi' ? active.labelHi : active.label}:
            </span>
            <span className="text-slate-100 leading-relaxed">{active.text}</span>
          </div>
          <span className="text-[10px] font-mono text-slate-500 shrink-0">
            {stepIdx + 1}/{steps.length}
          </span>
        </div>

        {expanded && (
          <pre className="whitespace-pre-wrap text-xs text-slate-300 font-sans bg-obsidian border border-slate-800 rounded-lg p-3 max-h-48 overflow-y-auto leading-relaxed">
            {body}
          </pre>
        )}
      </div>

      {/* 1-Click Approval Gate Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button type="button" onClick={onApprove} className={btnPrimaryClass}>
          <CheckCircle2 className="w-4 h-4" />
          <span>{t('Approve', 'स्वीकृत')}</span>
        </button>
        <button type="button" onClick={onEdit} className={btnSecondaryClass}>
          <Edit2 className="w-3.5 h-3.5" />
          <span>{t('Edit', 'संपादित')}</span>
        </button>
        <button type="button" onClick={onReject} className={btnSecondaryClass}>
          <XCircle className="w-4 h-4 text-rose-400" />
          <span>{t('Reject', 'अस्वीकृत')}</span>
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={onDelete}
          aria-label={t('Delete draft', 'ड्राफ्ट हटाएं')}
          title={t('Delete draft', 'ड्राफ्ट हटाएं')}
          className={btnDangerClass}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
