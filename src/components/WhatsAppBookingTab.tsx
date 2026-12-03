import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useT } from '../i18n';
import { haptics, Magnetic, Ripple, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING, MOTION_TRANSITION } from '../motion';
import {
  createAppointment,
  getAppointmentsByDoctorAndDate,
  SlotTakenError,
} from '../services/storage';
import type { Appointment, Department, Doctor } from '../types/clinic';
import { generateDoctorSlots } from '../utils/slots';
import {
  buildWhatsAppBookingMessage,
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  openExternalUrlInNewTab,
} from '../utils/whatsapp';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import {
  FieldErrorMessage,
  FloatingInputField,
  FloatingSelectField,
  FloatingTextareaField,
} from './BookingField';
import { DatePickerField } from './DatePickerField';
import { SlotPicker } from './SlotPicker';
import { WhatsAppIcon } from './SocialIcons';

type WhatsAppField =
  | 'doctorId'
  | 'appointmentDate'
  | 'selectedTime'
  | 'patientName'
  | 'mobile'
  | 'reason';

const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

interface WhatsAppBookingTabProps {
  doctors: Doctor[];
  departmentsMap: Record<string, Department>;
  preselectedDoctorId?: string;
  todayStr: string;
  maxDateStr: string;
  savedMobile: string;
  onBookingCreated: (appointment: Appointment) => Promise<void> | void;
}

export function WhatsAppBookingTab({
  doctors,
  departmentsMap,
  preselectedDoctorId,
  todayStr,
  maxDateStr,
  savedMobile,
  onBookingCreated,
}: WhatsAppBookingTabProps) {
  const t = useT();
  const { settings } = useClinicSite();
  const prefersReducedMotion = useReducedMotion();

  const [doctorId, setDoctorId] = useState(preselectedDoctorId ?? '');
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [selectedTime, setSelectedTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [mobile, setMobile] = useState(savedMobile);
  const [reason, setReason] = useState('');

  const [touched, setTouched] = useState<Partial<Record<WhatsAppField, boolean>>>({});
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [slotTakenError, setSlotTakenError] = useState<string | null>(null);
  const [whatsappConfigError, setWhatsappConfigError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [doctorDateBookings, setDoctorDateBookings] = useState<Appointment[]>([]);
  const [sentResult, setSentResult] = useState<{
    appointment: Appointment;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedDoctorId && !doctorId) {
      setDoctorId(preselectedDoctorId);
    }
  }, [preselectedDoctorId, doctorId]);

  useEffect(() => {
    if (savedMobile && !mobile) {
      setMobile(savedMobile);
    }
  }, [savedMobile, mobile]);

  const selectedDoctor = useMemo(
    () => doctors.find((doc) => doc.id === doctorId) ?? null,
    [doctors, doctorId],
  );

  const refreshSlots = useCallback(async (docId: string, dateVal: string) => {
    if (!docId || !dateVal) {
      setDoctorDateBookings([]);
      return;
    }
    try {
      const bookings = await getAppointmentsByDoctorAndDate(docId, dateVal);
      setDoctorDateBookings(bookings);
    } catch (error) {
      console.error('Failed to load WhatsApp booking slots:', error);
    }
  }, []);

  useEffect(() => {
    void refreshSlots(doctorId, appointmentDate);
  }, [doctorId, appointmentDate, refreshSlots]);

  const slotResult = useMemo(
    () =>
      generateDoctorSlots({
        doctor: selectedDoctor,
        dateStr: appointmentDate,
        existingAppointments: doctorDateBookings,
      }),
    [selectedDoctor, appointmentDate, doctorDateBookings],
  );

  useEffect(() => {
    if (!selectedTime) return;
    const stillAvailable = slotResult.slots.some(
      (slot) => slot.time === selectedTime && !slot.disabled,
    );
    if (!stillAvailable) {
      setSelectedTime('');
    }
  }, [slotResult, selectedTime]);

  const fieldErrors = useMemo(() => {
    const errors: Partial<Record<WhatsAppField, string>> = {};

    if (!doctorId) {
      errors.doctorId = t.bookPage.validation.doctorRequired;
    }

    if (!appointmentDate || appointmentDate < todayStr || appointmentDate > maxDateStr) {
      errors.appointmentDate = t.bookPage.validation.dateInvalid;
    }

    if (!selectedTime) {
      errors.selectedTime = t.bookPage.validation.slotRequired;
    }

    if (patientName.trim().length < 2) {
      errors.patientName = t.bookPage.validation.nameRequired;
    }

    const cleanedMobile = mobile.replace(/\D/g, '');
    if (!INDIAN_MOBILE_PATTERN.test(cleanedMobile)) {
      errors.mobile = t.bookPage.validation.mobileInvalid;
    }

    if (reason.trim().length < 5) {
      errors.reason = t.bookPage.validation.reasonRequired;
    }

    return errors;
  }, [doctorId, appointmentDate, todayStr, maxDateStr, selectedTime, patientName, mobile, reason, t]);

  const markTouched = (field: WhatsAppField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSlotTakenError(null);
    setWhatsappConfigError(null);

    const allFields: WhatsAppField[] = [
      'doctorId',
      'appointmentDate',
      'selectedTime',
      'patientName',
      'mobile',
      'reason',
    ];
    const allTouched: Partial<Record<WhatsAppField, boolean>> = {};
    for (const field of allFields) {
      allTouched[field] = true;
    }
    setTouched(allTouched);

    if (Object.keys(fieldErrors).length > 0 || !selectedDoctor) {
      setSubmitAttempt((prev) => prev + 1);
      return;
    }

    if (!isValidWhatsAppNumber(settings.whatsappNumber)) {
      setWhatsappConfigError(t.bookPage.whatsappTab.placeholderError);
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanedName = patientName.trim();
      const cleanedMobile = mobile.replace(/\D/g, '');
      const cleanedReason = reason.trim();

      const created = await createAppointment({
        patientName: cleanedName,
        patientPhone: cleanedMobile,
        patientEmail: '',
        departmentId: selectedDoctor.departmentId,
        doctorId: selectedDoctor.id,
        preferredDate: appointmentDate,
        preferredTime: selectedTime,
        notes: cleanedReason,
        initialStatus: 'sent-to-whatsapp',
      });

      const message = buildWhatsAppBookingMessage({
        name: cleanedName,
        doctor: selectedDoctor.name,
        date: appointmentDate,
        time: selectedTime,
        reason: cleanedReason,
        clinicName: settings.clinicName,
      });
      const whatsappUrl = buildWhatsAppUrl(message, settings.whatsappNumber);

      haptics.tap(15);
      openExternalUrlInNewTab(whatsappUrl);
      setSentResult({ appointment: created, whatsappUrl });
      await refreshSlots(selectedDoctor.id, appointmentDate);
      await onBookingCreated(created);
    } catch (error) {
      if (error instanceof SlotTakenError || (error as { code?: string })?.code === 'SLOT_TAKEN') {
        setSlotTakenError(t.bookPage.validation.slotJustTaken);
        setSelectedTime('');
        await refreshSlots(doctorId, appointmentDate);
      } else {
        console.error('WhatsApp booking failed:', error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSentResult(null);
    setSelectedTime('');
    setReason('');
    setSlotTakenError(null);
    setWhatsappConfigError(null);
    setTouched({});
    void refreshSlots(doctorId, appointmentDate);
  };

  if (sentResult) {
    const docName =
      doctors.find((d) => d.id === sentResult.appointment.doctorId)?.name ?? '';
    const deptName = departmentsMap[sentResult.appointment.departmentId]?.name ?? '';

    return (
      <div className="space-y-6">
        <motion.div
          role="status"
          initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.96, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: MOTION_DURATION.press }
              : MOTION_SPRING.standard
          }
          className="rounded-3xl border border-green-leaf/35 dark:border-tan/30 bg-green-leaf/12 dark:bg-green-deep/30 p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-full bg-green-deep text-cream flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <motion.path
                  d="M5 12.5l4.2 4.2L19 7"
                  initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.reveal,
                    delay: 0.1,
                    ease: MOTION_EASE,
                  }}
                />
              </svg>
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-xl sm:text-2xl font-semibold text-ink dark:text-cream">
                {t.bookPage.whatsappTab.sentNotice}
              </p>
              <div className="pt-1">
                <AppointmentStatusBadge status={sentResult.appointment.status} />
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl bg-white/70 dark:bg-[#1e1813] border border-brown/12 dark:border-tan/15 p-5 text-sm">
            <div>
              <dt className="text-xs text-ink/60 dark:text-cream/60">
                {t.bookPage.confirmation.bookingIdLabel}
              </dt>
              <dd className="font-semibold text-green-deep dark:text-tan tabular-nums mt-0.5">
                {sentResult.appointment.id}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink/60 dark:text-cream/60">
                {t.bookPage.confirmation.doctorLabel}
              </dt>
              <dd className="font-medium text-ink dark:text-cream mt-0.5">
                {docName}
                {deptName ? (
                  <span className="block text-xs text-ink/60 dark:text-cream/60">{deptName}</span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink/60 dark:text-cream/60">
                {t.bookPage.confirmation.dateLabel}
              </dt>
              <dd className="font-medium text-ink dark:text-cream tabular-nums mt-0.5">
                {sentResult.appointment.preferredDate}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink/60 dark:text-cream/60">
                {t.bookPage.confirmation.timeLabel}
              </dt>
              <dd className="font-medium text-ink dark:text-cream tabular-nums mt-0.5">
                {sentResult.appointment.preferredTime}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3">
            <Ripple className="inline-flex rounded-full">
              <motion.a
                href={sentResult.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => haptics.tap(15)}
                className="inline-flex items-center gap-2 rounded-full bg-green-deep text-cream hover:bg-green-leaf focus-visible:bg-green-leaf px-5 py-2.5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-tan"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>{t.bookPage.whatsappTab.openAgainLink}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </motion.a>
            </Ripple>

            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => {
                  tap();
                  handleReset();
                }}
                className="tan-pill-btn text-sm"
              >
                {t.bookPage.whatsappTab.bookAnotherButton}
              </motion.button>
            </Ripple>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-1.5">
          {t.bookPage.whatsappTab.heading}
        </h2>
        <p className="text-sm text-ink/75 dark:text-cream/75 max-w-2xl">
          {t.bookPage.whatsappTab.subtitle}
        </p>
      </div>

      {whatsappConfigError ? (
        <div
          role="alert"
          className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
        >
          {whatsappConfigError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Doctor */}
          <FloatingSelectField
            id="wa-doctor"
            label={t.bookPage.fields.doctor}
            required
            value={doctorId}
            onChange={(e) => {
              setDoctorId(e.target.value);
              setSelectedTime('');
              setSlotTakenError(null);
            }}
            onBlur={() => markTouched('doctorId')}
            error={touched.doctorId ? fieldErrors.doctorId : undefined}
            shakeTrigger={submitAttempt}
            containerClassName="md:col-span-2"
          >
            <option value="">{t.bookPage.fields.selectDoctor}</option>
            {doctors.map((doc) => {
              const deptName = departmentsMap[doc.departmentId]?.name;
              return (
                <option key={doc.id} value={doc.id}>
                  {doc.name}
                  {deptName ? ` (${deptName})` : ''} — {doc.specialization} (
                  {t.doctorsPage.availability[doc.availabilityStatus]})
                </option>
              );
            })}
          </FloatingSelectField>

          {/* Date */}
          <DatePickerField
            id="wa-date"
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

        {/* Preferred Time Slot */}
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

          <FieldErrorMessage error={touched.selectedTime ? fieldErrors.selectedTime : undefined} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Patient Name */}
          <FloatingInputField
            id="wa-name"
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

          {/* Mobile Number */}
          <FloatingInputField
            id="wa-mobile"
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
        </div>

        {/* Reason for Appointment */}
        <FloatingTextareaField
          id="wa-reason"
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

        <div className="pt-1">
          <Magnetic className="inline-block">
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="submit"
                disabled={isSubmitting}
                whileTap={
                  isSubmitting || prefersReducedMotion ? undefined : { scale: 0.97 }
                }
                transition={MOTION_TRANSITION.press}
                onClick={() => tap()}
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-green-deep text-cream hover:bg-green-leaf focus-visible:bg-green-leaf px-7 py-3 text-sm sm:text-base font-semibold transition-colors duration-200 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-tan"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>
                  {isSubmitting
                    ? t.bookPage.whatsappTab.sendingButton
                    : t.bookPage.whatsappTab.sendButton}
                </span>
              </motion.button>
            </Ripple>
          </Magnetic>
        </div>
      </form>
    </div>
  );
}
