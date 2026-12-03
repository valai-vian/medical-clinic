import { ADDRESS, CLINIC_NAME } from '../config';
import type { Appointment } from '../types/clinic';
import { parseTime12hToMinutes } from './slots';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatIcsLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}00`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function downloadAppointmentIcs({
  appointment,
  doctorName,
  departmentName,
}: {
  appointment: Appointment;
  doctorName: string;
  departmentName: string;
}): void {
  const parts = appointment.preferredDate.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return;
  }

  const [year, month, day] = parts;
  const startMins = parseTime12hToMinutes(appointment.preferredTime) ?? 9 * 60;
  const startDate = new Date(year, month - 1, day, Math.floor(startMins / 60), startMins % 60, 0);
  const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
  const stamp = formatIcsLocalDateTime(new Date());

  const summary = `${CLINIC_NAME} — ${doctorName}`;
  const description = [
    `Booking ID: ${appointment.id}`,
    `Patient: ${appointment.patientName}`,
    departmentName ? `Department: ${departmentName}` : '',
    `Doctor: ${doctorName}`,
    `Status: ${appointment.status}`,
    appointment.notes ? `Reason: ${appointment.notes}` : '',
    'Note: Appointment is subject to clinic confirmation.',
  ]
    .filter(Boolean)
    .join('\n');

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Medical Clinic//Appointment Booking//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${appointment.id}@medicalclinic.example`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatIcsLocalDateTime(startDate)}`,
    `DTEND:${formatIcsLocalDateTime(endDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(ADDRESS)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `appointment-${appointment.id}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
