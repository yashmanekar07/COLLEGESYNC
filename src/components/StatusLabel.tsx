import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  Unlock,
} from 'lucide-react';

export type SemanticTone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

const TONE_STYLES: Record<SemanticTone, string> = {
  green: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  amber: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  red: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
  blue: 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/30',
  slate: 'text-slate-300 bg-slate-800/80 border-slate-700',
};

export function StatusLabel({
  label,
  tone = 'slate',
  icon = 'none',
}: {
  label: string;
  tone?: SemanticTone;
  icon?: 'check' | 'warn' | 'alert' | 'clock' | 'lock' | 'unlock' | 'none';
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${TONE_STYLES[tone]}`}
    >
      {icon === 'check' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {icon === 'warn' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {icon === 'alert' && <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {icon === 'clock' && <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {icon === 'lock' && <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {icon === 'unlock' && <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
