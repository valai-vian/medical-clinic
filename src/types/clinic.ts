export type Language = 'en' | 'ta';
export type ThemeMode = 'light' | 'dark';

export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type AvailabilityStatus = 'available' | 'on-leave' | 'by-appointment';

export type AppointmentStatus =
  | 'pending'
  | 'approved'
  | 'rescheduled'
  | 'completed'
  | 'cancelled'
  | 'sent-to-whatsapp';

export type PatientGender = 'male' | 'female' | 'other' | 'prefer-not-to-say';

export interface ConsultationTiming {
  weekday: Weekday;
  slots: string;
  isAvailable: boolean;
}

export interface Department {
  id: string;
  name: string;
  shortDescription: string;
  overview: string;
  photoSeed: string;
  floorLocation: string;
}

export interface Doctor {
  id: string;
  name: string;
  photoSeed: string;
  qualifications: string;
  specialization: string;
  departmentId: string;
  yearsExperience: number;
  consultationTimings: Record<Weekday, string>;
  availabilityStatus: AvailabilityStatus;
  fee: number;
  bio: string;
}

export interface ServiceItem {
  id: string;
  departmentId: string;
  name: string;
  description: string;
  treatmentInfo: string;
  fee?: number;
  durationMinutes: number;
  photoSeed: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  caption: string;
  photoSeed: string;
}

export type TestimonialStatus = 'approved' | 'pending' | 'hidden';

export interface Testimonial {
  id: string;
  patientName: string;
  visitContext: string;
  departmentId: string;
  rating: number;
  quote: string;
  date: string;
  status?: TestimonialStatus;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string[];
  authorDoctorId: string;
  authorName: string;
  category: string;
  publishedAt: string;
  readTimeMinutes: number;
  photoSeed: string;
}

export interface AppointmentStatusEntry {
  status: AppointmentStatus;
  at: string;
}

export interface Appointment {
  id: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  patientAge?: number;
  patientGender?: PatientGender;
  departmentId: string;
  doctorId: string;
  serviceId?: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt?: string;
  statusHistory?: AppointmentStatusEntry[];
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt: string;
}

export interface ClinicSocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  linkedin: string;
}

export interface ClinicDayHours {
  day: Weekday;
  open: string;
  close: string;
  isClosed: boolean;
}

export interface LocalizedTextPair {
  en: string;
  ta: string;
}

export interface WebsiteContent {
  heroHeadline: LocalizedTextPair;
  heroDescription: LocalizedTextPair;
  aboutHeading: LocalizedTextPair;
  aboutParagraphOne: LocalizedTextPair;
  aboutParagraphTwo: LocalizedTextPair;
}

export interface ClinicSettings {
  clinicName: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  emergencyNote: string;
  socialLinks: ClinicSocialLinks;
  workingHours: ClinicDayHours[];
  content: WebsiteContent;
}

export interface AdminSession {
  authenticated: boolean;
  username: string;
  signedInAt: string;
}
