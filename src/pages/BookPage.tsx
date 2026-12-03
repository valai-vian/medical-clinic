import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type SVGProps,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarPlus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppointmentStatusBadge } from '../components/AppointmentStatusBadge';
import {
  FieldErrorMessage,
  FloatingInputField,
  FloatingSelectField,
  FloatingTextareaField,
} from '../components/BookingField';
import { DatePickerField } from '../components/DatePickerField';
import { LeafBroad, LeafDivider, LeafOval, LeafSplit, LeafTapered } from '../components/Leaf';
import { SlotPicker } from '../components/SlotPicker';
import { WhatsAppIcon } from '../components/SocialIcons';
import { WhatsAppBookingTab } from '../components/WhatsAppBookingTab';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useT } from '../i18n';
import { haptics, Magnetic, Ripple, Spotlight, tap, TiltCard } from '../interactions';
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
  MOTION_TRANSITION,
  Reveal,
  useLiteMode,
} from '../motion';
import {
  cancelAppointmentByPatient,
  createAppointment,
  findAppointmentByBookingAndMobile,
  getAppointmentsByDoctorAndDate,
  getAppointmentsByMobile,
  getDepartments,
  getDoctors,
  getSavedPatientMobile,
  getServices,
  rescheduleAppointment,
  savePatientMobile,
  SlotTakenError,
} from '../services/storage';
import type {
  Appointment,
  Department,
  Doctor,
  PatientGender,
  ServiceItem,
} from '../types/clinic';
import { downloadAppointmentIcs } from '../utils/calendar';
import {
  generateDoctorSlots,
  getLocalDateString,
  getMaxBookingDateString,
} from '../utils/slots';
import {
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  openExternalUrlInNewTab,
} from '../utils/whatsapp';
import { useDocumentTitle } from '../utils/useDocumentTitle';

type FormField =
  | 'patientName'
  | 'mobile'
  | 'email'
  | 'age'
  | 'departmentId'
  | 'doctorId'
  | 'appointmentDate'
  | 'selectedTime'
  | 'reason';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

const CONFIRMATION_BURST: Array<{
  x: number;
  y: number;
  rotate: number;
  scale: number;
  colorClass: string;
  Component: ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;
}> = [
  { x: -46, y: -38, rotate: -48, scale: 0.9, colorClass: 'text-tan', Component: LeafSplit },
  { x: -8, y: -52, rotate: 20, scale: 0.85, colorClass: 'text-green-leaf', Component: LeafOval },
  { x: 38, y: -44, rotate: 54, scale: 0.95, colorClass: 'text-tan', Component: LeafTapered },
  { x: 58, y: -6, rotate: 82, scale: 0.85, colorClass: 'text-green-deep dark:text-[#8cc896]', Component: LeafBroad },
  { x: 42, y: 36, rotate: 118, scale: 0.88, colorClass: 'text-tan', Component: LeafSplit },
  { x: -12, y: 44, rotate: -135, scale: 0.8, colorClass: 'text-green-leaf', Component: LeafOval },
  { x: -52, y: 20, rotate: -86, scale: 0.9, colorClass: 'text-tan', Component: LeafTapered },
];

function formatDateTimeDisplay(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoStr;
  }
}

export function BookPage() {
  const t = useT();
  const { settings } = useClinicSite();
  useDocumentTitle(t.bookPage.title);
  const { isLite, isReducedMotion } = useLiteMode();
  const prefersReducedMotion = isReducedMotion;
  const [searchParams] = useSearchParams();
  const manageSectionRef = useRef<HTMLElement | null>(null);

  const todayStr = useMemo(() => getLocalDateString(), []);
  const maxDateStr = useMemo(() => getMaxBookingDateString(60), []);

  // Catalog state
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);

  // Form state
  const [patientName, setPatientName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<PatientGender | ''>('');
  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState<string | undefined>(undefined);
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');

  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>({});
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [slotTakenError, setSlotTakenError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Slot bookings for selected doctor + date
  const [doctorDateBookings, setDoctorDateBookings] = useState<Appointment[]>([]);

  // Active booking tab ('online' | 'whatsapp')
  const [activeTab, setActiveTab] = useState<'online' | 'whatsapp'>(() =>
    searchParams.get('tab') === 'whatsapp' ? 'whatsapp' : 'online',
  );
  const [directChatError, setDirectChatError] = useState<string | null>(null);

  // Confirmation card state & celebration leaf burst
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [showSuccessBurst, setShowSuccessBurst] = useState(false);
  const burstTimerRef = useRef<number | null>(null);

  // Track / Manage state
  const [trackBookingId, setTrackBookingId] = useState('');
  const [trackMobile, setTrackMobile] = useState('');
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedAppointment, setTrackedAppointment] = useState<Appointment | null>(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  // Reschedule state
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleBookings, setRescheduleBookings] = useState<Appointment[]>([]);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleSuccess, setRescheduleSuccess] = useState<string | null>(null);
  const [isSavingReschedule, setIsSavingReschedule] = useState(false);

  // Browser history state
  const [savedMobile, setSavedMobile] = useState<string>(() => getSavedPatientMobile());
  const [historyAppointments, setHistoryAppointments] = useState<Appointment[]>([]);

  // Maps for quick name lookups
  const departmentMap = useMemo(() => {
    const map: Record<string, Department> = {};
    for (const d of departments) {
      map[d.id] = d;
    }
    return map;
  }, [departments]);

  const doctorMap = useMemo(() => {
    const map: Record<string, Doctor> = {};
    for (const d of doctors) {
      map[d.id] = d;
    }
    return map;
  }, [doctors]);

  const refreshHistory = useCallback(async (mobileNumber?: string) => {
    const targetMobile = mobileNumber ?? getSavedPatientMobile();
    setSavedMobile(targetMobile);
    if (!targetMobile) {
      setHistoryAppointments([]);
      return;
    }
    try {
      const list = await getAppointmentsByMobile(targetMobile);
      setHistoryAppointments(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error('Failed to load browser appointment history:', error);
    }
  }, []);

  // Load initial catalog + query string preselection + saved mobile history
  useEffect(() => {
    let active = true;

    async function init() {
      setIsLoadingCatalog(true);
      try {
        const [deptList, docList, srvList] = await Promise.all([
          getDepartments(),
          getDoctors(),
          getServices(),
        ]);
        if (!active) return;

        const safeDepts = Array.isArray(deptList) ? deptList : [];
        const safeDocs = Array.isArray(docList) ? docList : [];
        const safeServices = Array.isArray(srvList) ? srvList : [];

        setDepartments(safeDepts);
        setDoctors(safeDocs);
        setServices(safeServices);

        const qDoctor = searchParams.get('doctor');
        const qDept = searchParams.get('dept');
        const qService = searchParams.get('service');
        const qTab = searchParams.get('tab');

        if (qTab === 'whatsapp') {
          setActiveTab('whatsapp');
        }

        if (qDoctor) {
          const foundDoc = safeDocs.find((d) => d.id === qDoctor);
          if (foundDoc) {
            setDepartmentId(foundDoc.departmentId);
            setDoctorId(foundDoc.id);
          }
        } else if (qService) {
          const foundSrv = safeServices.find((s) => s.id === qService);
          if (foundSrv) {
            setDepartmentId(foundSrv.departmentId);
            setServiceId(foundSrv.id);
            setReason((prev) => (prev.trim() === '' ? foundSrv.name : prev));
          }
        } else if (qDept) {
          const foundDept = safeDepts.find((d) => d.id === qDept);
          if (foundDept) {
            setDepartmentId(foundDept.id);
          }
        }

        const initialSaved = getSavedPatientMobile();
        if (initialSaved) {
          setTrackMobile((prev) => prev || initialSaved);
          setMobile((prev) => prev || initialSaved);
          const list = await getAppointmentsByMobile(initialSaved);
          if (active) {
            setHistoryAppointments(Array.isArray(list) ? list : []);
          }
        }
      } catch (error) {
        console.error('Failed to initialize booking page:', error);
      } finally {
        if (active) {
          setIsLoadingCatalog(false);
        }
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [searchParams]);

  // Doctors filtered by selected department
  const filteredDoctors = useMemo(() => {
    if (!departmentId) {
      return [];
    }
    return doctors.filter((doc) => doc.departmentId === departmentId);
  }, [doctors, departmentId]);

  const selectedDoctor = useMemo(
    () => (doctorId ? doctorMap[doctorId] ?? null : null),
    [doctorId, doctorMap],
  );

  // Fetch booked slots whenever doctor or date changes
  const refreshDoctorDateSlots = useCallback(async (docId: string, dateVal: string) => {
    if (!docId || !dateVal) {
      setDoctorDateBookings([]);
      return;
    }
    try {
      const bookings = await getAppointmentsByDoctorAndDate(docId, dateVal);
      setDoctorDateBookings(bookings);
    } catch (error) {
      console.error('Failed to load doctor slots:', error);
    }
  }, []);

  useEffect(() => {
    void refreshDoctorDateSlots(doctorId, appointmentDate);
  }, [doctorId, appointmentDate, refreshDoctorDateSlots]);

  const slotResult = useMemo(
    () =>
      generateDoctorSlots({
        doctor: selectedDoctor,
        dateStr: appointmentDate,
        existingAppointments: doctorDateBookings,
      }),
    [selectedDoctor, appointmentDate, doctorDateBookings],
  );

  // Clear selected time if it becomes disabled or unavailable
  useEffect(() => {
    if (!selectedTime) return;
    const stillAvailable = slotResult.slots.some(
      (s) => s.time === selectedTime && !s.disabled,
    );
    if (!stillAvailable) {
      setSelectedTime('');
    }
  }, [slotResult, selectedTime]);

  // Fetch reschedule bookings when reschedule panel is open
  const refreshRescheduleSlots = useCallback(async (docId: string, dateVal: string) => {
    if (!docId || !dateVal) {
      setRescheduleBookings([]);
      return;
    }
    try {
      const bookings = await getAppointmentsByDoctorAndDate(docId, dateVal);
      setRescheduleBookings(bookings);
    } catch (error) {
      console.error('Failed to load reschedule slots:', error);
    }
  }, []);

  useEffect(() => {
    if (isRescheduling && trackedAppointment) {
      void refreshRescheduleSlots(trackedAppointment.doctorId, rescheduleDate);
    }
  }, [isRescheduling, trackedAppointment, rescheduleDate, refreshRescheduleSlots]);

  const rescheduleSlotResult = useMemo(() => {
    if (!trackedAppointment) {
      return { slots: [], reason: 'no-slots' as const };
    }
    const doc = doctorMap[trackedAppointment.doctorId] ?? null;
    return generateDoctorSlots({
      doctor: doc,
      dateStr: rescheduleDate,
      existingAppointments: rescheduleBookings,
      excludeAppointmentId: trackedAppointment.id,
    });
  }, [trackedAppointment, doctorMap, rescheduleDate, rescheduleBookings]);

  // Escape key closes cancel confirmation dialog
  useEffect(() => {
    if (!showCancelDialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCancelDialog(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showCancelDialog]);

  // Validation computation
  const fieldErrors = useMemo(() => {
    const errors: Partial<Record<FormField, string>> = {};

    if (patientName.trim().length < 2) {
      errors.patientName = t.bookPage.validation.nameRequired;
    }

    const cleanedMobile = mobile.replace(/\D/g, '');
    if (!INDIAN_MOBILE_PATTERN.test(cleanedMobile)) {
      errors.mobile = t.bookPage.validation.mobileInvalid;
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = t.bookPage.validation.emailInvalid;
    }

    const parsedAge = Number(age);
    if (
      age.trim() === '' ||
      !Number.isInteger(parsedAge) ||
      parsedAge < 0 ||
      parsedAge > 120
    ) {
      errors.age = t.bookPage.validation.ageInvalid;
    }

    if (!departmentId) {
      errors.departmentId = t.bookPage.validation.departmentRequired;
    }

    if (!doctorId) {
      errors.doctorId = t.bookPage.validation.doctorRequired;
    }

    if (!appointmentDate || appointmentDate < todayStr || appointmentDate > maxDateStr) {
      errors.appointmentDate = t.bookPage.validation.dateInvalid;
    }

    if (!selectedTime) {
      errors.selectedTime = t.bookPage.validation.slotRequired;
    }

    if (reason.trim().length < 5) {
      errors.reason = t.bookPage.validation.reasonRequired;
    }

    return errors;
  }, [
    patientName,
    mobile,
    email,
    age,
    departmentId,
    doctorId,
    appointmentDate,
    todayStr,
    maxDateStr,
    selectedTime,
    reason,
    t,
  ]);

  const markTouched = (field: FormField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleDepartmentChange = (nextDeptId: string) => {
    setDepartmentId(nextDeptId);
    markTouched('departmentId');
    setSlotTakenError(null);

    if (doctorId) {
      const currentDoc = doctorMap[doctorId];
      if (!currentDoc || currentDoc.departmentId !== nextDeptId) {
        setDoctorId('');
        setSelectedTime('');
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSlotTakenError(null);

    const allFields: FormField[] = [
      'patientName',
      'mobile',
      'email',
      'age',
      'departmentId',
      'doctorId',
      'appointmentDate',
      'selectedTime',
      'reason',
    ];
    const allTouched: Partial<Record<FormField, boolean>> = {};
    for (const f of allFields) {
      allTouched[f] = true;
    }
    setTouched(allTouched);

    if (Object.keys(fieldErrors).length > 0) {
      setSubmitAttempt((prev) => prev + 1);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createAppointment({
        patientName: patientName.trim(),
        patientPhone: mobile.replace(/\D/g, ''),
        patientEmail: email.trim(),
        patientAge: Number(age),
        patientGender: gender || undefined,
        departmentId,
        doctorId,
        serviceId,
        preferredDate: appointmentDate,
        preferredTime: selectedTime,
        notes: reason.trim(),
      });

      haptics.tap(20);
      setConfirmedAppointment(created);
      if (!isLite) {
        setShowSuccessBurst(true);
        if (burstTimerRef.current !== null) {
          window.clearTimeout(burstTimerRef.current);
        }
        burstTimerRef.current = window.setTimeout(() => {
          burstTimerRef.current = null;
          setShowSuccessBurst(false);
        }, 850);
      }
      setTrackBookingId(created.id);
      setTrackMobile(created.patientPhone);
      await refreshDoctorDateSlots(doctorId, appointmentDate);
      await refreshHistory(created.patientPhone);
    } catch (error) {
      if (error instanceof SlotTakenError || (error as { code?: string })?.code === 'SLOT_TAKEN') {
        setSlotTakenError(t.bookPage.validation.slotJustTaken);
        setSelectedTime('');
        await refreshDoctorDateSlots(doctorId, appointmentDate);
      } else {
        console.error('Booking failed:', error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmedAppointment(null);
    setSelectedTime('');
    setReason('');
    setSlotTakenError(null);
    setTouched({});
  };

  const handleTrackLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTrackError(null);
    setRescheduleSuccess(null);
    setRescheduleError(null);
    setIsRescheduling(false);

    const cleanId = trackBookingId.trim().toUpperCase();
    const cleanMobile = trackMobile.replace(/\D/g, '');

    if (!cleanId || !INDIAN_MOBILE_PATTERN.test(cleanMobile)) {
      setTrackError(t.bookPage.manage.lookupInvalid);
      setTrackedAppointment(null);
      return;
    }

    const found = await findAppointmentByBookingAndMobile(cleanId, cleanMobile);
    if (!found) {
      setTrackError(t.bookPage.manage.notFoundMessage);
      setTrackedAppointment(null);
      return;
    }

    savePatientMobile(cleanMobile);
    await refreshHistory(cleanMobile);
    setTrackedAppointment(found);
  };

  const handleConfirmCancel = async () => {
    if (!trackedAppointment) return;
    setIsCancelling(true);
    try {
      const updated = await cancelAppointmentByPatient(trackedAppointment.id);
      if (updated) {
        setTrackedAppointment(updated);
        if (confirmedAppointment?.id === updated.id) {
          setConfirmedAppointment(updated);
        }
        await refreshDoctorDateSlots(updated.doctorId, updated.preferredDate);
        await refreshHistory();
      }
      setShowCancelDialog(false);
      setIsRescheduling(false);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleStartReschedule = () => {
    if (!trackedAppointment) return;
    const initialDate =
      trackedAppointment.preferredDate >= todayStr && trackedAppointment.preferredDate <= maxDateStr
        ? trackedAppointment.preferredDate
        : todayStr;
    setRescheduleDate(initialDate);
    setRescheduleTime('');
    setRescheduleError(null);
    setRescheduleSuccess(null);
    setIsRescheduling(true);
  };

  const handleSaveReschedule = async () => {
    if (!trackedAppointment) return;
    if (!rescheduleDate || rescheduleDate < todayStr || rescheduleDate > maxDateStr) {
      setRescheduleError(t.bookPage.validation.dateInvalid);
      return;
    }
    if (!rescheduleTime) {
      setRescheduleError(t.bookPage.validation.slotRequired);
      return;
    }

    setIsSavingReschedule(true);
    setRescheduleError(null);
    try {
      const updated = await rescheduleAppointment(
        trackedAppointment.id,
        rescheduleDate,
        rescheduleTime,
      );
      if (updated) {
        setTrackedAppointment(updated);
        if (confirmedAppointment?.id === updated.id) {
          setConfirmedAppointment(updated);
        }
        setIsRescheduling(false);
        setRescheduleSuccess(t.bookPage.manage.rescheduleSuccess);
        await refreshDoctorDateSlots(updated.doctorId, updated.preferredDate);
        await refreshHistory();
      }
    } catch (error) {
      if (error instanceof SlotTakenError || (error as { code?: string })?.code === 'SLOT_TAKEN') {
        setRescheduleError(t.bookPage.validation.slotJustTaken);
        setRescheduleTime('');
        await refreshRescheduleSlots(trackedAppointment.doctorId, rescheduleDate);
      } else {
        console.error('Reschedule failed:', error);
      }
    } finally {
      setIsSavingReschedule(false);
    }
  };

  const handleManageFromItem = (apt: Appointment) => {
    setTrackBookingId(apt.id);
    setTrackMobile(apt.patientPhone);
    setTrackError(null);
    setRescheduleSuccess(null);
    setRescheduleError(null);
    setIsRescheduling(false);
    setTrackedAppointment(apt);
    manageSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const handleDirectWhatsAppChat = () => {
    if (!isValidWhatsAppNumber(settings.whatsappNumber)) {
      tap();
      setDirectChatError(t.bookPage.whatsappTab.placeholderError);
      return;
    }
    haptics.tap(15);
    setDirectChatError(null);
    openExternalUrlInNewTab(buildWhatsAppUrl(undefined, settings.whatsappNumber));
  };

  const handleWhatsAppBookingCreated = async (created: Appointment) => {
    setTrackBookingId(created.id);
    setTrackMobile(created.patientPhone);
    if (created.doctorId === doctorId && created.preferredDate === appointmentDate) {
      await refreshDoctorDateSlots(doctorId, appointmentDate);
    }
    await refreshHistory(created.patientPhone);
  };

  const tabSpringTransition = prefersReducedMotion
    ? { duration: MOTION_DURATION.press }
    : MOTION_SPRING.standard;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Page Header */}
      <Reveal>
        <section className="no-print glass-panel rounded-3xl p-7 sm:p-10 lg:p-12 space-y-6">
          <div>
            <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
              {t.bookPage.eyebrow}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
              {t.bookPage.title}
            </h1>
            <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
              {t.bookPage.subtitle}
            </p>
          </div>

          {/* Direct Chat on WhatsApp (no form needed) */}
          <div className="rounded-2xl border border-green-deep/18 dark:border-tan/22 bg-white/60 dark:bg-[#1e1813]/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold text-sm sm:text-base text-ink dark:text-cream">
                {t.bookPage.whatsappTab.directChatHeading}
              </p>
              <p className="text-xs sm:text-sm text-ink/75 dark:text-cream/75">
                {t.bookPage.whatsappTab.directChatBody}
              </p>
              {directChatError ? (
                <p role="alert" className="text-xs sm:text-sm font-medium text-brown dark:text-tan pt-1">
                  {directChatError}
                </p>
              ) : null}
            </div>
            <Magnetic className="inline-block shrink-0">
              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={MOTION_TRANSITION.press}
                  onClick={handleDirectWhatsAppChat}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-green-deep text-cream hover:bg-green-leaf focus-visible:bg-green-leaf px-5 py-2.5 text-sm font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-tan"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>{t.bookPage.whatsappTab.directChatButton}</span>
                </motion.button>
              </Ripple>
            </Magnetic>
          </div>
        </section>
      </Reveal>

      {/* Booking Tabs */}
      <Reveal delay={0.04}>
        <div className="space-y-6">
          <div
            role="tablist"
            aria-label={t.bookPage.title}
            className="no-print inline-flex flex-wrap gap-2 border-b border-brown/15 dark:border-tan/20 pb-1"
          >
            <Ripple className="inline-flex rounded-xl">
              <motion.button
                type="button"
                role="tab"
                aria-selected={activeTab === 'online'}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => {
                  tap();
                  setActiveTab('online');
                }}
                className={`relative px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                  activeTab === 'online'
                    ? 'text-green-deep dark:text-tan'
                    : 'text-ink/75 dark:text-cream/75 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan'
                }`}
              >
                <span>{t.bookPage.whatsappTab.onlineTabLabel}</span>
                {activeTab === 'online' ? (
                  <motion.span
                    layoutId="booking-tab-underline"
                    transition={tabSpringTransition}
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-1 h-[3px] rounded-full bg-green-deep dark:bg-tan"
                  />
                ) : null}
              </motion.button>
            </Ripple>

            <Ripple className="inline-flex rounded-xl">
              <motion.button
                type="button"
                role="tab"
                aria-selected={activeTab === 'whatsapp'}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => {
                  tap();
                  setActiveTab('whatsapp');
                }}
                className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                  activeTab === 'whatsapp'
                    ? 'text-green-deep dark:text-tan'
                    : 'text-ink/75 dark:text-cream/75 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan'
                }`}
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>{t.bookPage.whatsappTab.whatsappTabLabel}</span>
                {activeTab === 'whatsapp' ? (
                  <motion.span
                    layoutId="booking-tab-underline"
                    transition={tabSpringTransition}
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-1 h-[3px] rounded-full bg-green-deep dark:bg-tan"
                  />
                ) : null}
              </motion.button>
            </Ripple>
          </div>

          {activeTab === 'whatsapp' ? (
            <Spotlight className="rounded-3xl no-print">
              <section className="glass-panel rounded-3xl p-6 sm:p-10">
                {isLoadingCatalog ? (
                  <div className="space-y-4 animate-pulse">
                    <div className="h-11 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                    <div className="h-11 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                    <div className="h-28 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                  </div>
                ) : (
                  <WhatsAppBookingTab
                    doctors={doctors}
                    departmentsMap={departmentMap}
                    preselectedDoctorId={searchParams.get('doctor') ?? undefined}
                    todayStr={todayStr}
                    maxDateStr={maxDateStr}
                    savedMobile={savedMobile}
                    onBookingCreated={handleWhatsAppBookingCreated}
                  />
                )}
              </section>
            </Spotlight>
          ) : confirmedAppointment ? (
          <motion.div
            key={confirmedAppointment.id}
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.94, y: prefersReducedMotion ? 0 : 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: MOTION_DURATION.press }
                : MOTION_SPRING.standard
            }
            className="max-w-3xl mx-auto"
          >
            <TiltCard maxTilt={5} className="rounded-3xl">
              <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
                <div className="flex items-start gap-4 mb-6">
                  <div className="relative w-12 h-12 rounded-full bg-green-deep text-cream flex items-center justify-center shrink-0">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M5 12.5l4.2 4.2L19 7"
                        initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{
                          duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.reveal,
                          delay: 0.12,
                          ease: MOTION_EASE,
                        }}
                      />
                    </svg>

                    {showSuccessBurst && !isLite ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
                      >
                        {CONFIRMATION_BURST.map((particle, idx) => {
                          const LeafIcon = particle.Component;
                          return (
                            <motion.span
                              key={idx}
                              initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.45, rotate: 0 }}
                              animate={{
                                opacity: 0,
                                x: particle.x,
                                y: particle.y,
                                scale: particle.scale,
                                rotate: particle.rotate,
                              }}
                              transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE }}
                              style={{ willChange: 'transform, opacity' }}
                              className={`absolute ${particle.colorClass}`}
                            >
                              <LeafIcon className="w-4 h-4" />
                            </motion.span>
                          );
                        })}
                      </span>
                    ) : null}
                  </div>
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
                      {t.bookPage.confirmation.title}
                    </h2>
                    <p className="text-sm text-ink/75 dark:text-cream/75 mt-1">
                      {t.bookPage.confirmation.note}
                    </p>
                  </div>
                </div>

                <LeafDivider className="w-40 h-6 text-green-deep/50 dark:text-tan/50 mb-6" />

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-white/65 dark:bg-[#1e1813] border border-brown/12 dark:border-tan/15 p-6 mb-7 text-sm">
              <div>
                <dt className="text-xs text-ink/60 dark:text-cream/60">
                  {t.bookPage.confirmation.bookingIdLabel}
                </dt>
                <dd className="font-semibold text-base text-green-deep dark:text-tan tabular-nums mt-0.5">
                  {confirmedAppointment.id}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-ink/60 dark:text-cream/60">
                  {t.bookPage.confirmation.statusLabel}
                </dt>
                <dd className="mt-1">
                  <AppointmentStatusBadge status={confirmedAppointment.status} />
                </dd>
              </div>

              <div>
                <dt className="text-xs text-ink/60 dark:text-cream/60">
                  {t.bookPage.confirmation.patientLabel}
                </dt>
                <dd className="font-medium text-ink dark:text-cream mt-0.5">
                  {confirmedAppointment.patientName}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-ink/60 dark:text-cream/60">
                  {t.bookPage.confirmation.departmentLabel}
                </dt>
                <dd className="font-medium text-ink dark:text-cream mt-0.5">
                  {departmentMap[confirmedAppointment.departmentId]?.name ?? ''}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-ink/60 dark:text-cream/60">
                  {t.bookPage.confirmation.doctorLabel}
                </dt>
                <dd className="font-medium text-ink dark:text-cream mt-0.5">
                  {doctorMap[confirmedAppointment.doctorId]?.name ?? ''}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-ink/60 dark:text-cream/60">
                  {t.bookPage.confirmation.dateLabel} & {t.bookPage.confirmation.timeLabel}
                </dt>
                <dd className="font-medium text-ink dark:text-cream tabular-nums mt-0.5">
                  {confirmedAppointment.preferredDate} · {confirmedAppointment.preferredTime}
                </dd>
              </div>
            </dl>

            <div className="no-print flex flex-wrap items-center gap-3">
              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => {
                    tap();
                    downloadAppointmentIcs({
                      appointment: confirmedAppointment,
                      doctorName:
                        doctorMap[confirmedAppointment.doctorId]?.name ?? 'Consulting Physician',
                      departmentName:
                        departmentMap[confirmedAppointment.departmentId]?.name ?? '',
                    });
                  }}
                  className="tan-pill-btn text-xs sm:text-sm"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>{t.bookPage.confirmation.addToCalendar}</span>
                </motion.button>
              </Ripple>

              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={MOTION_TRANSITION.press}
                  onClick={() => {
                    tap();
                    window.print();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold border border-green-deep/25 dark:border-tan/30 text-green-deep dark:text-tan hover:bg-green-deep/8 focus-visible:bg-green-deep/8 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t.bookPage.confirmation.printButton}</span>
                </motion.button>
              </Ripple>

              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={MOTION_TRANSITION.press}
                  onClick={() => {
                    tap();
                    handleManageFromItem(confirmedAppointment);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-ink/80 dark:text-cream/80 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                >
                  {t.bookPage.confirmation.trackThis}
                </motion.button>
              </Ripple>

              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => {
                  tap();
                  handleBookAnother();
                }}
                className="ml-auto text-xs sm:text-sm font-semibold text-green-deep dark:text-tan hover:underline focus-visible:underline underline-offset-4 rounded-sm focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                {t.bookPage.confirmation.bookAnother}
              </motion.button>
            </div>
              </section>
            </TiltCard>
          </motion.div>
        ) : (
          <Spotlight className="rounded-3xl no-print">
            <section className="glass-panel rounded-3xl p-6 sm:p-10">
            <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-6">
              {t.bookPage.formHeading}
            </h2>

            {isLoadingCatalog ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-11 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                <div className="h-11 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                <div className="h-28 rounded-2xl bg-brown/10 dark:bg-tan/10" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {/* Patient Name */}
                  <FloatingInputField
                    id="book-name"
                    type="text"
                    label={t.bookPage.fields.patientName}
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    onBlur={() => markTouched('patientName')}
                    placeholder={t.bookPage.fields.patientNamePlaceholder}
                    error={touched.patientName ? fieldErrors.patientName : undefined}
                    shakeTrigger={submitAttempt}
                  />

                  {/* 10-digit Indian Mobile */}
                  <FloatingInputField
                    id="book-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    label={t.bookPage.fields.mobile}
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onBlur={() => markTouched('mobile')}
                    placeholder={t.bookPage.fields.mobilePlaceholder}
                    error={touched.mobile ? fieldErrors.mobile : undefined}
                    shakeTrigger={submitAttempt}
                    inputClassName="tabular-nums"
                  />

                  {/* Email */}
                  <FloatingInputField
                    id="book-email"
                    type="email"
                    label={t.bookPage.fields.email}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => markTouched('email')}
                    placeholder={t.bookPage.fields.emailPlaceholder}
                    error={touched.email ? fieldErrors.email : undefined}
                    shakeTrigger={submitAttempt}
                  />

                  {/* Age (0-120) */}
                  <FloatingInputField
                    id="book-age"
                    type="number"
                    min={0}
                    max={120}
                    label={t.bookPage.fields.age}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    onBlur={() => markTouched('age')}
                    placeholder={t.bookPage.fields.agePlaceholder}
                    error={touched.age ? fieldErrors.age : undefined}
                    shakeTrigger={submitAttempt}
                    inputClassName="tabular-nums"
                  />

                  {/* Gender (optional) */}
                  <FloatingSelectField
                    id="book-gender"
                    label={t.bookPage.fields.gender}
                    value={gender}
                    onChange={(e) => setGender(e.target.value as PatientGender | '')}
                  >
                    <option value="">{t.bookPage.genders.none}</option>
                    <option value="male">{t.bookPage.genders.male}</option>
                    <option value="female">{t.bookPage.genders.female}</option>
                    <option value="other">{t.bookPage.genders.other}</option>
                    <option value="prefer-not-to-say">{t.bookPage.genders['prefer-not-to-say']}</option>
                  </FloatingSelectField>

                  {/* Department */}
                  <FloatingSelectField
                    id="book-dept"
                    label={t.bookPage.fields.department}
                    required
                    value={departmentId}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    onBlur={() => markTouched('departmentId')}
                    error={touched.departmentId ? fieldErrors.departmentId : undefined}
                    shakeTrigger={submitAttempt}
                  >
                    <option value="">{t.bookPage.fields.selectDepartment}</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </FloatingSelectField>

                  {/* Doctor (filtered by department) */}
                  <FloatingSelectField
                    id="book-doctor"
                    label={t.bookPage.fields.doctor}
                    required
                    value={doctorId}
                    disabled={!departmentId}
                    onChange={(e) => {
                      setDoctorId(e.target.value);
                      setSelectedTime('');
                      setSlotTakenError(null);
                    }}
                    onBlur={() => markTouched('doctorId')}
                    error={touched.doctorId ? fieldErrors.doctorId : undefined}
                    shakeTrigger={submitAttempt}
                    containerClassName="lg:col-span-2"
                  >
                    <option value="">{t.bookPage.fields.selectDoctor}</option>
                    {filteredDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name} — {doc.specialization} ({t.doctorsPage.availability[doc.availabilityStatus]})
                      </option>
                    ))}
                  </FloatingSelectField>

                  {/* Appointment Date (today onward, max 60 days) */}
                  <DatePickerField
                    id="book-date"
                    label={t.bookPage.fields.date}
                    required
                    min={todayStr}
                    max={maxDateStr}
                    value={appointmentDate}
                    onChange={(nextDate) => {
                      setAppointmentDate(nextDate);
                      setSelectedTime('');
                      setSlotTakenError(null);
                      markTouched('appointmentDate');
                    }}
                    onBlur={() => markTouched('appointmentDate')}
                    error={touched.appointmentDate ? fieldErrors.appointmentDate : undefined}
                    shakeTrigger={submitAttempt}
                  />
                </div>

                {/* Available 30-minute Time Slots */}
                <div>
                  <span className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-2">
                    {t.bookPage.fields.slots} *
                  </span>

                  {slotTakenError ? (
                    <div
                      role="alert"
                      className="mb-3 rounded-2xl border border-brown/30 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
                    >
                      {slotTakenError}
                    </div>
                  ) : null}

                  <SlotPicker
                    result={slotResult}
                    selectedTime={selectedTime}
                    onSelectTime={(time) => {
                      setSelectedTime(time);
                      markTouched('selectedTime');
                      setSlotTakenError(null);
                    }}
                    hasDoctorAndDate={Boolean(selectedDoctor && appointmentDate)}
                  />

                  <FieldErrorMessage
                    error={touched.selectedTime ? fieldErrors.selectedTime : undefined}
                  />
                </div>

                {/* Reason for Appointment */}
                <FloatingTextareaField
                  id="book-reason"
                  rows={3}
                  label={t.bookPage.fields.reason}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  onBlur={() => markTouched('reason')}
                  placeholder={t.bookPage.fields.reasonPlaceholder}
                  error={touched.reason ? fieldErrors.reason : undefined}
                  shakeTrigger={submitAttempt}
                />

                <div className="pt-2">
                  <Magnetic className="inline-block">
                    <Ripple className="inline-flex rounded-full">
                      <motion.button
                        type="submit"
                        disabled={isSubmitting}
                        whileTap={
                          isSubmitting || prefersReducedMotion ? undefined : { scale: 0.97 }
                        }
                        onClick={() => tap()}
                        className="tan-pill-btn text-sm sm:text-base px-7 py-3 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? t.bookPage.submittingButton : t.bookPage.submitButton}
                      </motion.button>
                    </Ripple>
                  </Magnetic>
                </div>
              </form>
            )}
          </section>
          </Spotlight>
          )}
        </div>
      </Reveal>

      {/* Track / Manage Appointment & Browser History */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Track / Manage Appointment */}
        <Reveal className="lg:col-span-7">
          <Spotlight className="rounded-3xl">
            <section
              ref={manageSectionRef}
              className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6"
            >
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-1.5">
                {t.bookPage.manage.heading}
              </h2>
              <p className="text-sm text-ink/75 dark:text-cream/75">
                {t.bookPage.manage.subtitle}
              </p>
            </div>

            <form onSubmit={handleTrackLookup} noValidate className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <FloatingInputField
                id="track-id"
                type="text"
                label={t.bookPage.manage.bookingIdLabel}
                value={trackBookingId}
                onChange={(e) => setTrackBookingId(e.target.value.toUpperCase())}
                placeholder={t.bookPage.manage.bookingIdPlaceholder}
                containerClassName="sm:col-span-5"
                inputClassName="tabular-nums"
              />

              <FloatingInputField
                id="track-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                label={t.bookPage.manage.mobileLabel}
                value={trackMobile}
                onChange={(e) => setTrackMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder={t.bookPage.manage.mobilePlaceholder}
                containerClassName="sm:col-span-4"
                inputClassName="tabular-nums"
              />

              <div className="sm:col-span-3">
                <Ripple className="w-full rounded-full">
                  <motion.button
                    type="submit"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    onClick={() => tap()}
                    className="tan-pill-btn text-xs sm:text-sm w-full justify-center py-3"
                  >
                    <Search className="w-4 h-4" />
                    <span>{t.bookPage.manage.lookupButton}</span>
                  </motion.button>
                </Ripple>
              </div>
            </form>

            {trackError ? (
              <p role="alert" className="text-sm font-medium text-brown dark:text-tan">
                {trackError}
              </p>
            ) : null}

            {rescheduleSuccess ? (
              <p role="status" className="text-sm font-medium text-green-deep dark:text-green-leaf">
                {rescheduleSuccess}
              </p>
            ) : null}

            {trackedAppointment ? (
              <div className="rounded-2xl bg-white/75 dark:bg-[#1e1813] border border-brown/14 dark:border-tan/18 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-ink/60 dark:text-cream/60 block">
                      {t.bookPage.confirmation.bookingIdLabel}
                    </span>
                    <span className="font-display text-xl font-semibold text-ink dark:text-cream tabular-nums">
                      {trackedAppointment.id}
                    </span>
                  </div>
                  <AppointmentStatusBadge status={trackedAppointment.status} />
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-ink/60 dark:text-cream/60">
                      {t.bookPage.confirmation.patientLabel}
                    </dt>
                    <dd className="font-medium text-ink dark:text-cream">
                      {trackedAppointment.patientName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink/60 dark:text-cream/60">
                      {t.bookPage.confirmation.doctorLabel}
                    </dt>
                    <dd className="font-medium text-ink dark:text-cream">
                      {doctorMap[trackedAppointment.doctorId]?.name ?? ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink/60 dark:text-cream/60">
                      {t.bookPage.confirmation.departmentLabel}
                    </dt>
                    <dd className="font-medium text-ink dark:text-cream">
                      {departmentMap[trackedAppointment.departmentId]?.name ?? ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink/60 dark:text-cream/60">
                      {t.bookPage.confirmation.dateLabel} & {t.bookPage.confirmation.timeLabel}
                    </dt>
                    <dd className="font-medium text-ink dark:text-cream tabular-nums">
                      {trackedAppointment.preferredDate} · {trackedAppointment.preferredTime}
                    </dd>
                  </div>
                </dl>

                {/* Sequential Status Timeline */}
                <div className="pt-4 border-t border-brown/10 dark:border-tan/12">
                  <h3 className="text-xs font-semibold text-ink/70 dark:text-cream/70 mb-3">
                    {t.bookPage.manage.timelineHeading}
                  </h3>
                  <motion.ol
                    key={`${trackedAppointment.id}-${trackedAppointment.statusHistory?.length ?? 1}`}
                    initial="hidden"
                    animate="visible"
                    variants={{
                      hidden: {},
                      visible: {
                        transition: {
                          staggerChildren: prefersReducedMotion ? 0 : 0.11,
                        },
                      },
                    }}
                    className="space-y-2.5"
                  >
                    {(trackedAppointment.statusHistory && trackedAppointment.statusHistory.length > 0
                      ? trackedAppointment.statusHistory
                      : [{ status: trackedAppointment.status, at: trackedAppointment.createdAt }]
                    ).map((entry, idx) => (
                      <motion.li
                        key={`${entry.status}-${idx}`}
                        variants={{
                          hidden: { opacity: 0, x: prefersReducedMotion ? 0 : -10 },
                          visible: {
                            opacity: 1,
                            x: 0,
                            transition: {
                              duration: prefersReducedMotion
                                ? MOTION_DURATION.press
                                : MOTION_DURATION.hover,
                              ease: MOTION_EASE,
                            },
                          },
                        }}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <AppointmentStatusBadge status={entry.status} />
                        </div>
                        <span className="text-ink/60 dark:text-cream/60 tabular-nums">
                          {formatDateTimeDisplay(entry.at)}
                        </span>
                      </motion.li>
                    ))}
                  </motion.ol>
                </div>

                {/* Actions if not completed or cancelled */}
                {trackedAppointment.status !== 'cancelled' &&
                trackedAppointment.status !== 'completed' ? (
                  <div className="pt-4 border-t border-brown/10 dark:border-tan/12 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <Ripple className="inline-flex rounded-full">
                        <motion.button
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                          transition={MOTION_TRANSITION.press}
                          onClick={() => {
                            tap();
                            handleStartReschedule();
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-green-deep/30 dark:border-tan/35 text-green-deep dark:text-tan hover:bg-green-deep/8 focus-visible:bg-green-deep/8 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{t.bookPage.manage.rescheduleButton}</span>
                        </motion.button>
                      </Ripple>

                      <Ripple className="inline-flex rounded-full">
                        <motion.button
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                          transition={MOTION_TRANSITION.press}
                          onClick={() => {
                            tap();
                            setShowCancelDialog(true);
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-brown/25 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown/10 focus-visible:bg-brown/10 dark:hover:bg-brown/25 dark:focus-visible:bg-brown/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.bookPage.manage.cancelButton}</span>
                        </motion.button>
                      </Ripple>
                    </div>

                    {/* Reschedule Slot Picker */}
                    {isRescheduling ? (
                      <div className="rounded-2xl bg-cream/65 dark:bg-[#16120e] border border-brown/15 dark:border-tan/20 p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                          <DatePickerField
                            id="reschedule-date"
                            label={t.bookPage.fields.date}
                            min={todayStr}
                            max={maxDateStr}
                            value={rescheduleDate}
                            onChange={(nextDate) => {
                              setRescheduleDate(nextDate);
                              setRescheduleTime('');
                              setRescheduleError(null);
                            }}
                            containerClassName="sm:w-64"
                          />

                          <button
                            type="button"
                            onClick={() => setIsRescheduling(false)}
                            className="text-xs font-semibold text-ink/70 dark:text-cream/70 hover:underline focus-visible:underline self-start sm:self-end py-2 rounded-sm focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                          >
                            {t.bookPage.manage.closeReschedule}
                          </button>
                        </div>

                        {rescheduleError ? (
                          <p role="alert" className="text-xs font-medium text-brown dark:text-tan">
                            {rescheduleError}
                          </p>
                        ) : null}

                        <SlotPicker
                          result={rescheduleSlotResult}
                          selectedTime={rescheduleTime}
                          onSelectTime={(time) => {
                            setRescheduleTime(time);
                            setRescheduleError(null);
                          }}
                          hasDoctorAndDate={Boolean(rescheduleDate)}
                        />

                        <Ripple className="inline-flex rounded-full">
                          <motion.button
                            type="button"
                            disabled={isSavingReschedule}
                            whileTap={
                              isSavingReschedule || prefersReducedMotion
                                ? undefined
                                : { scale: 0.97 }
                            }
                            onClick={() => {
                              tap();
                              void handleSaveReschedule();
                            }}
                            className="tan-pill-btn text-xs sm:text-sm py-2 px-5 disabled:opacity-60"
                          >
                            {isSavingReschedule
                              ? t.bookPage.manage.savingReschedule
                              : t.bookPage.manage.saveReschedule}
                          </motion.button>
                        </Ripple>
                      </div>
                    ) : null}
                  </div>
                ) : trackedAppointment.status === 'cancelled' ? (
                  <p className="text-xs text-ink/65 dark:text-cream/65 pt-2">
                    {t.bookPage.manage.cancelledNotice}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>
          </Spotlight>
        </Reveal>

        {/* Browser Appointment History */}
        <Reveal delay={0.05} className="lg:col-span-5">
          <Spotlight className="rounded-3xl">
            <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-1">
                  {t.bookPage.history.heading}
                </h2>
                {savedMobile ? (
                  <p className="text-xs text-ink/70 dark:text-cream/70 tabular-nums">
                    {t.bookPage.history.subtitlePrefix}: {savedMobile}
                  </p>
                ) : null}
              </div>

              {historyAppointments.length === 0 ? (
                <p className="text-sm text-ink/70 dark:text-cream/70 leading-relaxed py-4">
                  {t.bookPage.history.empty}
                </p>
              ) : (
                <ul className="space-y-3">
                  {historyAppointments.map((apt) => (
                    <li
                      key={apt.id}
                      className="rounded-2xl bg-white/75 dark:bg-[#1e1813] border border-brown/12 dark:border-tan/15 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-green-deep dark:text-tan tabular-nums">
                            {apt.id}
                          </span>
                          <AppointmentStatusBadge status={apt.status} />
                        </div>
                        <p className="text-sm font-medium text-ink dark:text-cream truncate">
                          {doctorMap[apt.doctorId]?.name ?? apt.doctorId}
                        </p>
                        <p className="text-xs text-ink/65 dark:text-cream/65 tabular-nums">
                          {apt.preferredDate} · {apt.preferredTime}
                        </p>
                      </div>

                      <Ripple className="inline-flex rounded-full shrink-0">
                        <motion.button
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                          transition={MOTION_TRANSITION.press}
                          onClick={() => {
                            tap();
                            handleManageFromItem(apt);
                          }}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-green-deep/25 dark:border-tan/30 text-green-deep dark:text-tan hover:bg-green-deep/8 focus-visible:bg-green-deep/8 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          {t.bookPage.history.manageLink}
                        </motion.button>
                      </Ripple>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Spotlight>
        </Reveal>
      </div>

      {/* In-Page Cancel Confirmation Dialog */}
      <AnimatePresence>
        {showCancelDialog ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.hover,
              ease: MOTION_EASE,
            }}
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm px-4"
            onClick={() => setShowCancelDialog(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-dialog-title"
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.94, y: prefersReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95, y: prefersReducedMotion ? 0 : 8 }}
              transition={
                prefersReducedMotion
                  ? { duration: MOTION_DURATION.press }
                  : MOTION_SPRING.standard
              }
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="cancel-dialog-title"
                  className="font-display text-xl font-semibold text-ink dark:text-cream"
                >
                  {t.bookPage.manage.cancelDialogTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCancelDialog(false)}
                  aria-label={t.controls.closeMenu}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink/65 dark:text-cream/65 hover:bg-brown/10 focus-visible:bg-brown/10 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-ink/80 dark:text-cream/80 leading-relaxed">
                {t.bookPage.manage.cancelDialogBody}
              </p>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Ripple className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    transition={MOTION_TRANSITION.press}
                    onClick={() => {
                      tap();
                      setShowCancelDialog(false);
                    }}
                    className="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-brown/8 focus-visible:bg-brown/8 dark:hover:bg-tan/12 dark:focus-visible:bg-tan/12 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                  >
                    {t.bookPage.manage.cancelKeep}
                  </motion.button>
                </Ripple>
                <Ripple className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    disabled={isCancelling}
                    whileTap={
                      isCancelling || prefersReducedMotion ? undefined : { scale: 0.97 }
                    }
                    transition={MOTION_TRANSITION.press}
                    onClick={() => {
                      tap();
                      void handleConfirmCancel();
                    }}
                    className="px-5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-brown text-cream hover:bg-brown-dark focus-visible:bg-brown-dark transition-colors duration-200 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    {t.bookPage.manage.cancelConfirm}
                  </motion.button>
                </Ripple>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
