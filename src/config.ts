export interface SocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  linkedin: string;
}

export interface DayHours {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  open: string;
  close: string;
  isClosed: boolean;
}

export const CLINIC_NAME = 'Medical Clinic';

// Country code + 10-digit number, digits only (format: 91XXXXXXXXXX)
export const WHATSAPP_NUMBER = '919840012345';

export const PHONE = '+91 44 2815 4320';
export const EMAIL = 'care@medicalclinic.example';
export const ADDRESS = '42 Banyan Grove Road, Alwarpet, Chennai, Tamil Nadu 600018';

export const MAPS_EMBED_URL =
  'https://www.openstreetmap.org/export/embed.html?bbox=80.245%2C13.028%2C80.265%2C13.042&layer=mapnik';

export const SOCIAL_LINKS: SocialLinks = {
  instagram: 'https://instagram.com/medicalclinic.example',
  facebook: 'https://facebook.com/medicalclinic.example',
  youtube: 'https://youtube.com/@medicalclinicexample',
  linkedin: 'https://linkedin.com/company/medical-clinic-example',
};

export const DEFAULT_HOURS: DayHours[] = [
  { day: 'monday', open: '08:00', close: '20:00', isClosed: false },
  { day: 'tuesday', open: '08:00', close: '20:00', isClosed: false },
  { day: 'wednesday', open: '08:00', close: '20:00', isClosed: false },
  { day: 'thursday', open: '08:00', close: '20:00', isClosed: false },
  { day: 'friday', open: '08:00', close: '20:00', isClosed: false },
  { day: 'saturday', open: '08:30', close: '18:00', isClosed: false },
  { day: 'sunday', open: '09:00', close: '13:00', isClosed: false },
];

// Sample statistics for the Home About section animated counters
export const CLINIC_SAMPLE_STATS = {
  yearsOfCare: 18,
  patientsServed: 24000,
  specialistDoctors: 8,
} as const;

// Demo-only admin credentials (replace with real authentication before launch)
export const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admin123',
} as const;
