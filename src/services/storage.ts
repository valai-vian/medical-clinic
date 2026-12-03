import {
  SEED_BLOG_POSTS,
  SEED_DEPARTMENTS,
  SEED_DOCTORS,
  SEED_FAQS,
  SEED_GALLERY,
  SEED_SERVICES,
  SEED_SETTINGS,
  SEED_TESTIMONIALS,
} from '../data/seed';
import type {
  AdminSession,
  Appointment,
  AppointmentStatus,
  AppointmentStatusEntry,
  BlogPost,
  ClinicSettings,
  ContactInquiry,
  Department,
  Doctor,
  FAQItem,
  GalleryItem,
  Language,
  PatientGender,
  ServiceItem,
  Testimonial,
  ThemeMode,
} from '../types/clinic';

const STORAGE_KEYS = {
  seeded: 'mc_seeded_v1',
  departments: 'mc_departments_v1',
  doctors: 'mc_doctors_v1',
  services: 'mc_services_v1',
  gallery: 'mc_gallery_v1',
  testimonials: 'mc_testimonials_v1',
  faqs: 'mc_faqs_v1',
  blogPosts: 'mc_blog_posts_v1',
  appointments: 'mc_appointments_v1',
  inquiries: 'mc_inquiries_v1',
  settings: 'mc_settings_v1',
  adminSession: 'mc_admin_session_v1',
  theme: 'mc_theme_v1',
  language: 'mc_language_v1',
  newsletter: 'mc_newsletter_subscribers_v1',
  patientMobile: 'mc_patient_mobile_v1',
} as const;

const memoryFallback = new Map<string, string>();
const sessionMemoryFallback = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fallback to memory store if localStorage is unavailable
  }
  return memoryFallback.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Fallback to memory store if localStorage is unavailable
  }
  memoryFallback.set(key, value);
}

function removeRaw(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
      return;
    }
  } catch {
    // Ignore storage removal errors
  }
  memoryFallback.delete(key);
}

function readSessionRaw(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // Fallback to memory store if sessionStorage is unavailable
  }
  return sessionMemoryFallback.get(key) ?? null;
}

function writeSessionRaw(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
      return;
    }
  } catch {
    // Fallback to memory store if sessionStorage is unavailable
  }
  sessionMemoryFallback.set(key, value);
}

function removeSessionRaw(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
      return;
    }
  } catch {
    // Ignore sessionStorage removal errors
  }
  sessionMemoryFallback.delete(key);
}

function readJson<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (!raw) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, data: T): void {
  writeRaw(key, JSON.stringify(data));
}

function createId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
}

function ensureSeeded(): void {
  const alreadySeeded = readRaw(STORAGE_KEYS.seeded);
  if (alreadySeeded === 'true') {
    return;
  }

  writeJson(STORAGE_KEYS.departments, SEED_DEPARTMENTS);
  writeJson(STORAGE_KEYS.doctors, SEED_DOCTORS);
  writeJson(STORAGE_KEYS.services, SEED_SERVICES);
  writeJson(STORAGE_KEYS.gallery, SEED_GALLERY);
  writeJson(STORAGE_KEYS.testimonials, SEED_TESTIMONIALS);
  writeJson(STORAGE_KEYS.faqs, SEED_FAQS);
  writeJson(STORAGE_KEYS.blogPosts, SEED_BLOG_POSTS);
  writeJson(STORAGE_KEYS.appointments, [] as Appointment[]);
  writeJson(STORAGE_KEYS.inquiries, [] as ContactInquiry[]);
  writeJson(STORAGE_KEYS.settings, SEED_SETTINGS);
  writeRaw(STORAGE_KEYS.seeded, 'true');
}

export async function initializeStorage(): Promise<void> {
  ensureSeeded();
}

export async function resetToSeedData(): Promise<void> {
  removeRaw(STORAGE_KEYS.seeded);
  ensureSeeded();
}

// Theme & Language preferences
export function getStoredTheme(): ThemeMode {
  const value = readRaw(STORAGE_KEYS.theme);
  return value === 'dark' ? 'dark' : 'light';
}

export function setStoredTheme(theme: ThemeMode): void {
  writeRaw(STORAGE_KEYS.theme, theme);
}

export function getStoredLanguage(): Language {
  const value = readRaw(STORAGE_KEYS.language);
  return value === 'ta' ? 'ta' : 'en';
}

export function setStoredLanguage(language: Language): void {
  writeRaw(STORAGE_KEYS.language, language);
}

// Departments
export async function getDepartments(): Promise<Department[]> {
  ensureSeeded();
  const list = readJson<Department[]>(STORAGE_KEYS.departments, SEED_DEPARTMENTS);
  return Array.isArray(list) ? list : SEED_DEPARTMENTS;
}

export async function getDepartmentById(id: string): Promise<Department | null> {
  const list = await getDepartments();
  return list.find((item) => item.id === id) ?? null;
}

export async function saveDepartment(department: Department): Promise<Department> {
  const list = await getDepartments();
  const id = department.id || createId('dept');
  const nextItem: Department = { ...department, id };
  const idx = list.findIndex((item) => item.id === id);
  const updated = idx >= 0 ? list.map((item, i) => (i === idx ? nextItem : item)) : [...list, nextItem];
  writeJson(STORAGE_KEYS.departments, updated);
  return nextItem;
}

export async function deleteDepartment(id: string): Promise<void> {
  const list = await getDepartments();
  writeJson(
    STORAGE_KEYS.departments,
    list.filter((item) => item.id !== id),
  );
}

// Doctors
export async function getDoctors(): Promise<Doctor[]> {
  ensureSeeded();
  const list = readJson<Doctor[]>(STORAGE_KEYS.doctors, SEED_DOCTORS);
  return Array.isArray(list) ? list : SEED_DOCTORS;
}

export async function getDoctorById(id: string): Promise<Doctor | null> {
  const list = await getDoctors();
  return list.find((item) => item.id === id) ?? null;
}

export async function saveDoctor(doctor: Doctor): Promise<Doctor> {
  const list = await getDoctors();
  const id = doctor.id || createId('doc');
  const nextItem: Doctor = { ...doctor, id };
  const idx = list.findIndex((item) => item.id === id);
  const updated = idx >= 0 ? list.map((item, i) => (i === idx ? nextItem : item)) : [...list, nextItem];
  writeJson(STORAGE_KEYS.doctors, updated);
  return nextItem;
}

export async function deleteDoctor(id: string): Promise<void> {
  const list = await getDoctors();
  writeJson(
    STORAGE_KEYS.doctors,
    list.filter((item) => item.id !== id),
  );
}

export async function saveDoctorsOrder(orderedDoctors: Doctor[]): Promise<Doctor[]> {
  writeJson(STORAGE_KEYS.doctors, orderedDoctors);
  return orderedDoctors;
}

// Services
export async function getServices(): Promise<ServiceItem[]> {
  ensureSeeded();
  const list = readJson<ServiceItem[]>(STORAGE_KEYS.services, SEED_SERVICES);
  return Array.isArray(list) ? list : SEED_SERVICES;
}

export async function getServicesByDepartment(departmentId: string): Promise<ServiceItem[]> {
  const list = await getServices();
  return list.filter((item) => item.departmentId === departmentId);
}

export async function getServiceById(id: string): Promise<ServiceItem | null> {
  const list = await getServices();
  return list.find((item) => item.id === id) ?? null;
}

export async function saveService(service: ServiceItem): Promise<ServiceItem> {
  const list = await getServices();
  const id = service.id || createId('srv');
  const nextItem: ServiceItem = { ...service, id };
  const idx = list.findIndex((item) => item.id === id);
  const updated = idx >= 0 ? list.map((item, i) => (i === idx ? nextItem : item)) : [...list, nextItem];
  writeJson(STORAGE_KEYS.services, updated);
  return nextItem;
}

export async function deleteService(id: string): Promise<void> {
  const list = await getServices();
  writeJson(
    STORAGE_KEYS.services,
    list.filter((item) => item.id !== id),
  );
}

export async function saveServicesOrder(orderedServices: ServiceItem[]): Promise<ServiceItem[]> {
  writeJson(STORAGE_KEYS.services, orderedServices);
  return orderedServices;
}

// Gallery
export async function getGalleryItems(): Promise<GalleryItem[]> {
  ensureSeeded();
  const list = readJson<GalleryItem[]>(STORAGE_KEYS.gallery, SEED_GALLERY);
  return Array.isArray(list) ? list : SEED_GALLERY;
}

export async function saveGalleryItem(item: GalleryItem): Promise<GalleryItem> {
  const list = await getGalleryItems();
  const id = item.id || createId('gal');
  const nextItem: GalleryItem = { ...item, id };
  const idx = list.findIndex((entry) => entry.id === id);
  const updated = idx >= 0 ? list.map((entry, i) => (i === idx ? nextItem : entry)) : [...list, nextItem];
  writeJson(STORAGE_KEYS.gallery, updated);
  return nextItem;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const list = await getGalleryItems();
  writeJson(
    STORAGE_KEYS.gallery,
    list.filter((item) => item.id !== id),
  );
}

export async function saveGalleryOrder(orderedItems: GalleryItem[]): Promise<GalleryItem[]> {
  writeJson(STORAGE_KEYS.gallery, orderedItems);
  return orderedItems;
}

// Testimonials
export async function getAllTestimonials(): Promise<Testimonial[]> {
  ensureSeeded();
  const list = readJson<Testimonial[]>(STORAGE_KEYS.testimonials, SEED_TESTIMONIALS);
  return Array.isArray(list) ? list : SEED_TESTIMONIALS;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  const list = await getAllTestimonials();
  return list.filter((item) => (item.status ?? 'approved') === 'approved');
}

export async function saveTestimonial(item: Testimonial): Promise<Testimonial> {
  const list = await getAllTestimonials();
  const id = item.id || createId('test');
  const nextItem: Testimonial = { ...item, id, status: item.status ?? 'approved' };
  const idx = list.findIndex((entry) => entry.id === id);
  const updated = idx >= 0 ? list.map((entry, i) => (i === idx ? nextItem : entry)) : [nextItem, ...list];
  writeJson(STORAGE_KEYS.testimonials, updated);
  return nextItem;
}

export interface SubmitTestimonialInput {
  patientName: string;
  visitContext: string;
  departmentId: string;
  rating: number;
  quote: string;
}

export async function submitTestimonial(input: SubmitTestimonialInput): Promise<Testimonial> {
  const list = await getAllTestimonials();
  const nextItem: Testimonial = {
    id: createId('test'),
    patientName: input.patientName,
    visitContext: input.visitContext,
    departmentId: input.departmentId,
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    quote: input.quote,
    date: new Date().toISOString().slice(0, 10),
    status: 'pending',
  };
  writeJson(STORAGE_KEYS.testimonials, [nextItem, ...list]);
  return nextItem;
}

export async function deleteTestimonial(id: string): Promise<void> {
  const list = await getAllTestimonials();
  writeJson(
    STORAGE_KEYS.testimonials,
    list.filter((item) => item.id !== id),
  );
}

// FAQs
export async function getFAQs(): Promise<FAQItem[]> {
  ensureSeeded();
  const list = readJson<FAQItem[]>(STORAGE_KEYS.faqs, SEED_FAQS);
  return Array.isArray(list) ? list : SEED_FAQS;
}

export async function saveFAQ(faq: FAQItem): Promise<FAQItem> {
  const list = await getFAQs();
  const id = faq.id || createId('faq');
  const nextItem: FAQItem = { ...faq, id };
  const idx = list.findIndex((entry) => entry.id === id);
  const updated = idx >= 0 ? list.map((entry, i) => (i === idx ? nextItem : entry)) : [...list, nextItem];
  writeJson(STORAGE_KEYS.faqs, updated);
  return nextItem;
}

export async function deleteFAQ(id: string): Promise<void> {
  const list = await getFAQs();
  writeJson(
    STORAGE_KEYS.faqs,
    list.filter((item) => item.id !== id),
  );
}

// Blog Posts
export async function getBlogPosts(): Promise<BlogPost[]> {
  ensureSeeded();
  const list = readJson<BlogPost[]>(STORAGE_KEYS.blogPosts, SEED_BLOG_POSTS);
  return Array.isArray(list) ? list : SEED_BLOG_POSTS;
}

export async function getBlogPostById(id: string): Promise<BlogPost | null> {
  const list = await getBlogPosts();
  return list.find((item) => item.id === id) ?? null;
}

export async function saveBlogPost(post: BlogPost): Promise<BlogPost> {
  const list = await getBlogPosts();
  const id = post.id || createId('blog');
  const nextItem: BlogPost = { ...post, id };
  const idx = list.findIndex((entry) => entry.id === id);
  const updated = idx >= 0 ? list.map((entry, i) => (i === idx ? nextItem : entry)) : [...list, nextItem];
  writeJson(STORAGE_KEYS.blogPosts, updated);
  return nextItem;
}

export async function deleteBlogPost(id: string): Promise<void> {
  const list = await getBlogPosts();
  writeJson(
    STORAGE_KEYS.blogPosts,
    list.filter((item) => item.id !== id),
  );
}

// Appointments
export async function getAppointments(): Promise<Appointment[]> {
  ensureSeeded();
  const list = readJson<Appointment[]>(STORAGE_KEYS.appointments, []);
  return Array.isArray(list) ? list : [];
}

export async function getAppointmentById(id: string): Promise<Appointment | null> {
  const list = await getAppointments();
  return list.find((item) => item.id === id) ?? null;
}

export class SlotTakenError extends Error {
  readonly code = 'SLOT_TAKEN';

  constructor(message = 'The selected appointment slot is no longer available.') {
    super(message);
    this.name = 'SlotTakenError';
  }
}

function normalizeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

function generateBookingId(existing: Appointment[]): string {
  const existingIds = new Set(existing.map((a) => a.id.toUpperCase()));
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const candidate = `MC-${code}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `MC-${Date.now().toString().slice(-6)}`;
}

export function getSavedPatientMobile(): string {
  return readRaw(STORAGE_KEYS.patientMobile) ?? '';
}

export function savePatientMobile(mobile: string): void {
  const normalized = normalizeMobile(mobile);
  if (/^[6-9]\d{9}$/.test(normalized)) {
    writeRaw(STORAGE_KEYS.patientMobile, normalized);
  }
}

export async function getAppointmentsByDoctorAndDate(
  doctorId: string,
  preferredDate: string,
): Promise<Appointment[]> {
  const list = await getAppointments();
  return list.filter(
    (item) =>
      item.doctorId === doctorId &&
      item.preferredDate === preferredDate &&
      item.status !== 'cancelled',
  );
}

export async function getAppointmentsByMobile(mobile: string): Promise<Appointment[]> {
  const normalized = normalizeMobile(mobile);
  if (!normalized) {
    return [];
  }
  const list = await getAppointments();
  return list.filter((item) => normalizeMobile(item.patientPhone) === normalized);
}

export async function findAppointmentByBookingAndMobile(
  bookingId: string,
  mobile: string,
): Promise<Appointment | null> {
  const normalizedId = bookingId.trim().toUpperCase();
  const normalizedMobile = normalizeMobile(mobile);
  if (!normalizedId || !normalizedMobile) {
    return null;
  }
  const list = await getAppointments();
  return (
    list.find(
      (item) =>
        item.id.toUpperCase() === normalizedId &&
        normalizeMobile(item.patientPhone) === normalizedMobile,
    ) ?? null
  );
}

export interface CreateAppointmentInput {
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
  initialStatus?: 'pending' | 'sent-to-whatsapp';
}

export async function createAppointment(input: CreateAppointmentInput): Promise<Appointment> {
  const list = await getAppointments();

  // Re-check double-booking immediately before saving
  const isAlreadyBooked = list.some(
    (item) =>
      item.doctorId === input.doctorId &&
      item.preferredDate === input.preferredDate &&
      item.preferredTime === input.preferredTime &&
      item.status !== 'cancelled',
  );

  if (isAlreadyBooked) {
    throw new SlotTakenError();
  }

  const now = new Date().toISOString();
  const normalizedPhone = normalizeMobile(input.patientPhone);
  const status: AppointmentStatus = input.initialStatus ?? 'pending';
  const initialHistory: AppointmentStatusEntry[] = [{ status, at: now }];
  const { initialStatus: _ignored, ...rest } = input;

  const nextAppointment: Appointment = {
    ...rest,
    patientPhone: normalizedPhone,
    id: generateBookingId(list),
    status,
    createdAt: now,
    updatedAt: now,
    statusHistory: initialHistory,
  };

  writeJson(STORAGE_KEYS.appointments, [nextAppointment, ...list]);
  savePatientMobile(normalizedPhone);
  return nextAppointment;
}

export async function updateAppointment(
  id: string,
  patch: Partial<Omit<Appointment, 'id' | 'createdAt'>>,
): Promise<Appointment | null> {
  const list = await getAppointments();
  let updatedItem: Appointment | null = null;
  const now = new Date().toISOString();
  const nextList = list.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedItem = { ...item, ...patch, updatedAt: now };
    return updatedItem;
  });
  writeJson(STORAGE_KEYS.appointments, nextList);
  return updatedItem;
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<Appointment | null> {
  const existing = await getAppointmentById(id);
  if (!existing) {
    return null;
  }
  const now = new Date().toISOString();
  const prevHistory = Array.isArray(existing.statusHistory)
    ? existing.statusHistory
    : [{ status: existing.status, at: existing.createdAt }];

  return updateAppointment(id, {
    status,
    statusHistory: [...prevHistory, { status, at: now }],
  });
}

export async function rescheduleAppointment(
  id: string,
  preferredDate: string,
  preferredTime: string,
): Promise<Appointment | null> {
  const list = await getAppointments();
  const target = list.find((item) => item.id === id);
  if (!target) {
    return null;
  }

  // Re-check double-booking immediately before saving
  const isConflict = list.some(
    (item) =>
      item.id !== id &&
      item.doctorId === target.doctorId &&
      item.preferredDate === preferredDate &&
      item.preferredTime === preferredTime &&
      item.status !== 'cancelled',
  );

  if (isConflict) {
    throw new SlotTakenError();
  }

  const now = new Date().toISOString();
  const prevHistory = Array.isArray(target.statusHistory)
    ? target.statusHistory
    : [{ status: target.status, at: target.createdAt }];

  const updated: Appointment = {
    ...target,
    preferredDate,
    preferredTime,
    status: 'rescheduled',
    updatedAt: now,
    statusHistory: [...prevHistory, { status: 'rescheduled', at: now }],
  };

  writeJson(
    STORAGE_KEYS.appointments,
    list.map((item) => (item.id === id ? updated : item)),
  );
  return updated;
}

export async function cancelAppointmentByPatient(id: string): Promise<Appointment | null> {
  return updateAppointmentStatus(id, 'cancelled');
}

export async function deleteAppointment(id: string): Promise<void> {
  const list = await getAppointments();
  writeJson(
    STORAGE_KEYS.appointments,
    list.filter((item) => item.id !== id),
  );
}

// Contact Inquiries
export async function getInquiries(): Promise<ContactInquiry[]> {
  ensureSeeded();
  const list = readJson<ContactInquiry[]>(STORAGE_KEYS.inquiries, []);
  return Array.isArray(list) ? list : [];
}

export interface CreateInquiryInput {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}

export async function createInquiry(input: CreateInquiryInput): Promise<ContactInquiry> {
  const list = await getInquiries();
  const nextInquiry: ContactInquiry = {
    ...input,
    id: createId('inq'),
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  writeJson(STORAGE_KEYS.inquiries, [nextInquiry, ...list]);
  return nextInquiry;
}

export async function updateInquiryStatus(
  id: string,
  status: 'new' | 'reviewed',
): Promise<ContactInquiry | null> {
  const list = await getInquiries();
  let updatedItem: ContactInquiry | null = null;
  const nextList = list.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedItem = { ...item, status };
    return updatedItem;
  });
  writeJson(STORAGE_KEYS.inquiries, nextList);
  return updatedItem;
}

export async function deleteInquiry(id: string): Promise<void> {
  const list = await getInquiries();
  writeJson(
    STORAGE_KEYS.inquiries,
    list.filter((item) => item.id !== id),
  );
}

export const CLINIC_SETTINGS_UPDATED_EVENT = 'mc:settings-updated';

function mergeClinicSettings(stored: Partial<ClinicSettings> | null | undefined): ClinicSettings {
  const safe = stored ?? {};
  return {
    ...SEED_SETTINGS,
    ...safe,
    socialLinks: {
      ...SEED_SETTINGS.socialLinks,
      ...(safe.socialLinks ?? {}),
    },
    workingHours:
      Array.isArray(safe.workingHours) && safe.workingHours.length === 7
        ? safe.workingHours
        : SEED_SETTINGS.workingHours.map((item) => ({ ...item })),
    content: {
      heroHeadline: {
        ...SEED_SETTINGS.content.heroHeadline,
        ...(safe.content?.heroHeadline ?? {}),
      },
      heroDescription: {
        ...SEED_SETTINGS.content.heroDescription,
        ...(safe.content?.heroDescription ?? {}),
      },
      aboutHeading: {
        ...SEED_SETTINGS.content.aboutHeading,
        ...(safe.content?.aboutHeading ?? {}),
      },
      aboutParagraphOne: {
        ...SEED_SETTINGS.content.aboutParagraphOne,
        ...(safe.content?.aboutParagraphOne ?? {}),
      },
      aboutParagraphTwo: {
        ...SEED_SETTINGS.content.aboutParagraphTwo,
        ...(safe.content?.aboutParagraphTwo ?? {}),
      },
    },
  };
}

// Clinic Settings
export async function getClinicSettings(): Promise<ClinicSettings> {
  ensureSeeded();
  const stored = readJson<Partial<ClinicSettings>>(STORAGE_KEYS.settings, SEED_SETTINGS);
  return mergeClinicSettings(stored);
}

export async function saveClinicSettings(settings: ClinicSettings): Promise<ClinicSettings> {
  const merged = mergeClinicSettings(settings);
  writeJson(STORAGE_KEYS.settings, merged);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CLINIC_SETTINGS_UPDATED_EVENT, { detail: merged }));
  }
  return merged;
}

// Admin Session (stored in sessionStorage)
export async function getAdminSession(): Promise<AdminSession | null> {
  const raw = readSessionRaw(STORAGE_KEYS.adminSession);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as AdminSession | null;
    if (parsed && parsed.authenticated && typeof parsed.username === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function loginAdmin(username: string): Promise<AdminSession> {
  const session: AdminSession = {
    authenticated: true,
    username,
    signedInAt: new Date().toISOString(),
  };
  writeSessionRaw(STORAGE_KEYS.adminSession, JSON.stringify(session));
  return session;
}

export async function logoutAdmin(): Promise<void> {
  removeSessionRaw(STORAGE_KEYS.adminSession);
}

// Newsletter Subscribers
export interface NewsletterSubscriptionResult {
  status: 'subscribed' | 'duplicate';
  email: string;
}

export async function getNewsletterSubscribers(): Promise<string[]> {
  const list = readJson<string[]>(STORAGE_KEYS.newsletter, []);
  return Array.isArray(list) ? list : [];
}

export async function subscribeNewsletter(email: string): Promise<NewsletterSubscriptionResult> {
  const normalized = email.trim().toLowerCase();
  const list = await getNewsletterSubscribers();
  if (list.includes(normalized)) {
    return { status: 'duplicate', email: normalized };
  }
  writeJson(STORAGE_KEYS.newsletter, [normalized, ...list]);
  return { status: 'subscribed', email: normalized };
}

