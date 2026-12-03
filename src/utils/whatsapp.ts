import { CLINIC_NAME, WHATSAPP_NUMBER } from '../config';

export function isValidWhatsAppNumber(rawNumber: string = WHATSAPP_NUMBER): boolean {
  const trimmed = rawNumber.trim();
  if (!trimmed || /x/i.test(trimmed)) {
    return false;
  }
  if (!/^\d{10,15}$/.test(trimmed)) {
    return false;
  }
  if (/^0+$/.test(trimmed) || /^910+$/.test(trimmed)) {
    return false;
  }
  return true;
}

export function buildWhatsAppBookingMessage({
  name,
  doctor,
  date,
  time,
  reason,
  clinicName = CLINIC_NAME,
}: {
  name: string;
  doctor: string;
  date: string;
  time: string;
  reason: string;
  clinicName?: string;
}): string {
  return (
    `Hello ${clinicName},\n\n` +
    `I would like to book an appointment.\n\n` +
    `Patient Name: ${name}\n` +
    `Doctor: ${doctor}\n` +
    `Date: ${date}\n` +
    `Time: ${time}\n` +
    `Reason: ${reason}\n\n` +
    `Please confirm my appointment.\n\n` +
    `Thank you.`
  );
}

export function buildWhatsAppUrl(message?: string, rawNumber: string = WHATSAPP_NUMBER): string {
  const base = `https://wa.me/${rawNumber.trim()}`;
  if (!message) {
    return base;
  }
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function openExternalUrlInNewTab(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
