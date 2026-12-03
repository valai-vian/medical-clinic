import type { Appointment, Doctor, Weekday } from '../types/clinic';

export interface SlotOption {
  time: string;
  minutesFromMidnight: number;
  isPast: boolean;
  isBooked: boolean;
  disabled: boolean;
}

export interface SlotGenerationResult {
  slots: SlotOption[];
  reason: 'available' | 'on-leave' | 'closed' | 'no-slots';
}

const WEEKDAY_BY_JS_DAY: Weekday[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMaxBookingDateString(daysAhead = 60): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return getLocalDateString(date);
}

export function getWeekdayFromDateString(dateStr: string): Weekday {
  const parts = dateStr.split('-').map((part) => Number.parseInt(part, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return 'monday';
  }
  const [year, month, day] = parts;
  const localDate = new Date(year, month - 1, day);
  return WEEKDAY_BY_JS_DAY[localDate.getDay()] ?? 'monday';
}

export function parseTime12hToMinutes(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return null;
  }
  let hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  const period = match[3].toUpperCase();

  if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
    return null;
  }

  if (period === 'AM') {
    if (hours === 12) hours = 0;
  } else if (period === 'PM') {
    if (hours !== 12) hours += 12;
  }

  return hours * 60 + minutes;
}

export function formatMinutesTo12h(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function generateDoctorSlots({
  doctor,
  dateStr,
  existingAppointments,
  excludeAppointmentId,
}: {
  doctor: Doctor | null;
  dateStr: string;
  existingAppointments: Appointment[];
  excludeAppointmentId?: string;
}): SlotGenerationResult {
  if (!doctor || !dateStr) {
    return { slots: [], reason: 'no-slots' };
  }

  if (doctor.availabilityStatus === 'on-leave') {
    return { slots: [], reason: 'on-leave' };
  }

  const weekday = getWeekdayFromDateString(dateStr);
  const timingRange = (doctor.consultationTimings[weekday] ?? '').trim();

  if (!timingRange || timingRange.toLowerCase() === 'closed') {
    return { slots: [], reason: 'closed' };
  }

  const rangeParts = timingRange.split(/\s*[–-]\s*/);
  if (rangeParts.length !== 2) {
    return { slots: [], reason: 'no-slots' };
  }

  const startMinutes = parseTime12hToMinutes(rangeParts[0]);
  const endMinutes = parseTime12hToMinutes(rangeParts[1]);

  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    return { slots: [], reason: 'no-slots' };
  }

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const bookedTimes = new Set(
    existingAppointments
      .filter(
        (apt) =>
          apt.doctorId === doctor.id &&
          apt.preferredDate === dateStr &&
          apt.status !== 'cancelled' &&
          apt.id !== excludeAppointmentId,
      )
      .map((apt) => apt.preferredTime),
  );

  const slots: SlotOption[] = [];
  for (let mins = startMinutes; mins + 30 <= endMinutes; mins += 30) {
    const label = formatMinutesTo12h(mins);
    const isPast = dateStr < todayStr || (dateStr === todayStr && mins <= currentMinutes);
    const isBooked = bookedTimes.has(label);
    slots.push({
      time: label,
      minutesFromMidnight: mins,
      isPast,
      isBooked,
      disabled: isPast || isBooked,
    });
  }

  if (slots.length === 0) {
    return { slots: [], reason: 'no-slots' };
  }

  return { slots, reason: 'available' };
}
