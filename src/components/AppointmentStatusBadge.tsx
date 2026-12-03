import { CalendarClock, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useT } from '../i18n';
import type { AppointmentStatus } from '../types/clinic';
import { WhatsAppIcon } from './SocialIcons';

interface AppointmentStatusBadgeProps {
  status: AppointmentStatus;
}

export function AppointmentStatusBadge({ status }: AppointmentStatusBadgeProps) {
  const t = useT();
  const label = t.bookPage.statuses[status];

  const styleMap: Record<AppointmentStatus, string> = {
    pending:
      'bg-tan/65 text-brown-dark border-brown/25 dark:bg-tan/20 dark:text-tan dark:border-tan/35',
    approved:
      'bg-green-leaf/18 text-green-deep border-green-deep/30 dark:bg-green-leaf/25 dark:text-green-leaf dark:border-green-leaf/40',
    rescheduled:
      'bg-brown/15 text-brown-dark border-brown/30 dark:bg-brown/35 dark:text-tan dark:border-tan/35',
    completed:
      'bg-green-deep text-cream border-green-deep dark:bg-green-deep/85 dark:text-cream dark:border-green-leaf/40',
    cancelled:
      'bg-ink/10 text-ink/75 border-ink/20 dark:bg-cream/10 dark:text-cream/70 dark:border-cream/20',
    'sent-to-whatsapp':
      'bg-green-leaf/20 text-green-deep border-green-leaf/40 dark:bg-green-deep/45 dark:text-tan dark:border-tan/35',
  };

  if (status === 'sent-to-whatsapp') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${styleMap[status]}`}
      >
        <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  const Icon =
    status === 'approved' || status === 'completed'
      ? CheckCircle2
      : status === 'rescheduled'
        ? RefreshCw
        : status === 'cancelled'
          ? XCircle
          : status === 'pending'
            ? Clock
            : CalendarClock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${styleMap[status]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
