import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, RefreshCw, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react';
import { AppointmentStatusBadge } from '../../components/AppointmentStatusBadge';
import { DatePickerField } from '../../components/DatePickerField';
import { SlotPicker } from '../../components/SlotPicker';
import { useToast } from '../../components/admin/ToastContext';
import { Ripple, tap, useInputMode } from '../../interactions';
import { MOTION_DURATION } from '../../motion';
import {
  getAppointments,
  getAppointmentsByDoctorAndDate,
  getDepartments,
  getDoctors,
  rescheduleAppointment,
  SlotTakenError,
  updateAppointmentStatus,
} from '../../services/storage';
import type { Appointment, AppointmentStatus, Department, Doctor } from '../../types/clinic';
import {
  generateDoctorSlots,
  getLocalDateString,
  getMaxBookingDateString,
} from '../../utils/slots';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

const ALL_STATUSES: AppointmentStatus[] = [
  'pending',
  'sent-to-whatsapp',
  'approved',
  'rescheduled',
  'completed',
  'cancelled',
];

interface SwipeableAppointmentRowProps {
  apt: Appointment;
  docName: string;
  deptName: string;
  onStatusUpdate: (apt: Appointment, nextStatus: AppointmentStatus) => void;
  onReschedule: (apt: Appointment) => void;
}

function SwipeableAppointmentRow({
  apt,
  docName,
  deptName,
  onStatusUpdate,
  onReschedule,
}: SwipeableAppointmentRowProps) {
  const [swipedOpen, setSwipedOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const canApprove = apt.status !== 'approved' && apt.status !== 'completed';
  const canCancel = apt.status !== 'cancelled' && apt.status !== 'completed';
  const canQuickAction = canApprove || canCancel;

  const drawerWidth = canApprove && canCancel ? 152 : canQuickAction ? 84 : 0;

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!canQuickAction) return;
    if (info.offset.x < -52 || info.velocity.x < -280) {
      tap();
      setSwipedOpen(true);
    } else if (info.offset.x > 28 || info.velocity.x > 240) {
      setSwipedOpen(false);
    }
  };

  return (
    <div className="relative overflow-hidden border-b last:border-b-0 border-brown/10 dark:border-tan/10">
      {/* Swipe-revealed Approve / Cancel tray underneath */}
      {canQuickAction ? (
        <div
          aria-hidden={!swipedOpen}
          className="absolute inset-y-0 right-0 flex items-stretch justify-end bg-cream/90 dark:bg-[#16120e]"
        >
          {canApprove ? (
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              onClick={() => {
                tap();
                setSwipedOpen(false);
                onStatusUpdate(apt, 'approved');
              }}
              className="w-[76px] flex flex-col items-center justify-center gap-1 bg-green-deep text-cream text-[11px] font-semibold"
            >
              <Check className="w-4 h-4" />
              <span>Approve</span>
            </motion.button>
          ) : null}
          {canCancel ? (
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              onClick={() => {
                tap();
                setSwipedOpen(false);
                onStatusUpdate(apt, 'cancelled');
              }}
              className="w-[76px] flex flex-col items-center justify-center gap-1 bg-brown text-cream text-[11px] font-semibold"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </motion.button>
          ) : null}
        </div>
      ) : null}

      {/* Foreground Draggable Row Content */}
      <motion.div
        drag={canQuickAction ? 'x' : false}
        dragConstraints={{ left: -drawerWidth, right: 0 }}
        dragElastic={0.08}
        animate={{ x: swipedOpen ? -drawerWidth : 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0.08 }
            : { type: 'spring', stiffness: 420, damping: 34 }
        }
        onDragEnd={handleDragEnd}
        onClick={() => {
          if (swipedOpen) setSwipedOpen(false);
        }}
        className="relative z-10 touch-pan-y bg-cream/95 dark:bg-[#1e1813] p-4 sm:p-5 space-y-3 hover:bg-white/65 dark:hover:bg-[#241d17] transition-colors"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-green-deep dark:text-tan tabular-nums">
                {apt.id}
              </span>
              <span className="font-semibold text-sm text-ink dark:text-cream">
                {apt.patientName}
              </span>
            </div>
            <p className="text-xs text-ink/65 dark:text-cream/65 tabular-nums">
              {apt.patientPhone}
              {apt.patientEmail ? ` · ${apt.patientEmail}` : ''}
            </p>
            <p className="text-xs text-ink/80 dark:text-cream/80">
              {docName}
              {deptName ? ` · ${deptName}` : ''} ·{' '}
              <span className="tabular-nums font-medium">
                {apt.preferredDate} ({apt.preferredTime})
              </span>
            </p>
            {apt.notes ? (
              <p className="text-xs text-ink/70 dark:text-cream/70 line-clamp-2 pt-0.5">
                {apt.notes}
              </p>
            ) : null}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${apt.id}-${apt.status}`}
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
              transition={{ duration: prefersReducedMotion ? 0.08 : MOTION_DURATION.fast }}
              className="inline-block shrink-0"
            >
              <AppointmentStatusBadge status={apt.status} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Always-visible normal fallback buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {canQuickAction ? (
            <span className="text-[11px] text-ink/45 dark:text-cream/45">
              Swipe left for quick actions
            </span>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {canApprove ? (
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                onClick={() => {
                  tap();
                  onStatusUpdate(apt, 'approved');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-green-deep/12 dark:bg-green-leaf/25 text-green-deep dark:text-green-leaf hover:bg-green-deep hover:text-cream transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Approve</span>
              </motion.button>
            ) : null}

            {apt.status !== 'completed' && apt.status !== 'cancelled' ? (
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                onClick={() => {
                  tap();
                  onStatusUpdate(apt, 'completed');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-tan/55 dark:bg-tan/20 text-brown-dark dark:text-tan hover:bg-tan transition-colors"
              >
                <span>Complete</span>
              </motion.button>
            ) : null}

            {apt.status !== 'cancelled' && apt.status !== 'completed' ? (
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                onClick={() => {
                  tap();
                  onReschedule(apt);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reschedule</span>
              </motion.button>
            ) : null}

            {canCancel ? (
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                onClick={() => {
                  tap();
                  onStatusUpdate(apt, 'cancelled');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </motion.button>
            ) : null}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function AdminAppointmentsPage() {
  useDocumentTitle('Manage Appointments');
  const prefersReducedMotion = useReducedMotion();
  const { isTouch } = useInputMode();
  const { showSuccess, showError } = useToast();

  const todayStr = useMemo(() => getLocalDateString(), []);
  const maxDateStr = useMemo(() => getMaxBookingDateString(60), []);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleBookings, setRescheduleBookings] = useState<Appointment[]>([]);
  const [savingReschedule, setSavingReschedule] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [apts, docs, depts] = await Promise.all([
        getAppointments(),
        getDoctors(),
        getDepartments(),
      ]);
      setAppointments(Array.isArray(apts) ? apts : []);
      setDoctors(Array.isArray(docs) ? docs : []);
      setDepartments(Array.isArray(depts) ? depts : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const doctorMap = useMemo(() => {
    const map: Record<string, Doctor> = {};
    for (const d of doctors) map[d.id] = d;
    return map;
  }, [doctors]);

  const deptMap = useMemo(() => {
    const map: Record<string, Department> = {};
    for (const d of departments) map[d.id] = d;
    return map;
  }, [departments]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments
      .filter((apt) => {
        if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
        if (doctorFilter !== 'all' && apt.doctorId !== doctorFilter) return false;
        if (dateFilter && apt.preferredDate !== dateFilter) return false;
        if (!q) return true;
        const docName = (doctorMap[apt.doctorId]?.name ?? '').toLowerCase();
        return (
          apt.id.toLowerCase().includes(q) ||
          apt.patientName.toLowerCase().includes(q) ||
          apt.patientPhone.toLowerCase().includes(q) ||
          apt.patientEmail.toLowerCase().includes(q) ||
          docName.includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [appointments, statusFilter, doctorFilter, dateFilter, searchQuery, doctorMap]);

  const handleStatusUpdate = async (apt: Appointment, nextStatus: AppointmentStatus) => {
    try {
      const updated = await updateAppointmentStatus(apt.id, nextStatus);
      if (updated) {
        setAppointments((prev) => prev.map((item) => (item.id === apt.id ? updated : item)));
        showSuccess(`Appointment ${apt.id} marked as ${nextStatus}.`);
      }
    } catch {
      showError('Could not update appointment status.');
    }
  };

  // Load slots for reschedule modal
  const refreshRescheduleSlots = useCallback(async (docId: string, dateVal: string) => {
    if (!docId || !dateVal) {
      setRescheduleBookings([]);
      return;
    }
    const list = await getAppointmentsByDoctorAndDate(docId, dateVal);
    setRescheduleBookings(list);
  }, []);

  useEffect(() => {
    if (rescheduleTarget) {
      void refreshRescheduleSlots(rescheduleTarget.doctorId, rescheduleDate);
    }
  }, [rescheduleTarget, rescheduleDate, refreshRescheduleSlots]);

  useEffect(() => {
    if (!rescheduleTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingReschedule) {
        setRescheduleTarget(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [rescheduleTarget, savingReschedule]);

  const rescheduleSlotResult = useMemo(() => {
    if (!rescheduleTarget) {
      return { slots: [], reason: 'no-slots' as const };
    }
    return generateDoctorSlots({
      doctor: doctorMap[rescheduleTarget.doctorId] ?? null,
      dateStr: rescheduleDate,
      existingAppointments: rescheduleBookings,
      excludeAppointmentId: rescheduleTarget.id,
    });
  }, [rescheduleTarget, doctorMap, rescheduleDate, rescheduleBookings]);

  const openRescheduleModal = (apt: Appointment) => {
    const initialDate =
      apt.preferredDate >= todayStr && apt.preferredDate <= maxDateStr ? apt.preferredDate : todayStr;
    setRescheduleTarget(apt);
    setRescheduleDate(initialDate);
    setRescheduleTime('');
  };

  const handleSaveReschedule = async () => {
    if (!rescheduleTarget) return;
    if (!rescheduleDate || rescheduleDate < todayStr || rescheduleDate > maxDateStr) {
      showError('Please choose a valid appointment date within the next 60 days.');
      return;
    }
    if (!rescheduleTime) {
      showError('Please select an available time slot.');
      return;
    }

    setSavingReschedule(true);
    try {
      const updated = await rescheduleAppointment(
        rescheduleTarget.id,
        rescheduleDate,
        rescheduleTime,
      );
      if (updated) {
        setAppointments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        showSuccess(`Appointment ${updated.id} rescheduled to ${rescheduleDate} (${rescheduleTime}).`);
        setRescheduleTarget(null);
      }
    } catch (error) {
      if (error instanceof SlotTakenError || (error as { code?: string })?.code === 'SLOT_TAKEN') {
        showError('That time slot was just booked. Please select another slot.');
        setRescheduleTime('');
        await refreshRescheduleSlots(rescheduleTarget.doctorId, rescheduleDate);
      } else {
        showError('Failed to reschedule appointment.');
      }
    } finally {
      setSavingReschedule(false);
    }
  };

  const resetFilters = () => {
    tap();
    setSearchQuery('');
    setStatusFilter('all');
    setDoctorFilter('all');
    setDateFilter('');
  };

  const inputClass =
    'w-full px-3.5 py-2 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold text-ink/75 dark:text-cream/75 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-ink/45 dark:text-cream/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Booking ID, patient, mobile, doctor..."
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-ink/75 dark:text-cream/75 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | 'all')}
              className={inputClass}
            >
              <option value="all">All statuses</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-ink/75 dark:text-cream/75 mb-1">
              Doctor
            </label>
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all">All doctors</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-ink/75 dark:text-cream/75 mb-1">
              Date
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>

        {(searchQuery || statusFilter !== 'all' || doctorFilter !== 'all' || dateFilter) ? (
          <div className="flex items-center justify-between text-xs text-ink/70 dark:text-cream/70 pt-1">
            <span>Showing {filteredAppointments.length} matching appointments</span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-green-deep dark:text-tan hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : null}
      </section>

      {/* Appointments Table (Desktop Hover Highlight) / Swipeable Rows (Touch) */}
      <section className="glass-panel rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            <div className="h-14 rounded-2xl bg-brown/10 dark:bg-tan/10" />
            <div className="h-14 rounded-2xl bg-brown/10 dark:bg-tan/10" />
            <div className="h-14 rounded-2xl bg-brown/10 dark:bg-tan/10" />
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CalendarClock className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
            <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
              No appointments found
            </h2>
            <p className="text-sm text-ink/70 dark:text-cream/70 max-w-md mx-auto">
              {appointments.length === 0
                ? 'Appointments booked by patients will appear here for approval, completion, or rescheduling.'
                : 'Try clearing or adjusting your search filters.'}
            </p>
          </div>
        ) : isTouch ? (
          <div>
            {filteredAppointments.map((apt) => (
              <SwipeableAppointmentRow
                key={apt.id}
                apt={apt}
                docName={doctorMap[apt.doctorId]?.name ?? 'Doctor'}
                deptName={deptMap[apt.departmentId]?.name ?? ''}
                onStatusUpdate={handleStatusUpdate}
                onReschedule={openRescheduleModal}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-brown/12 dark:border-tan/15 text-xs font-semibold text-ink/65 dark:text-cream/65">
                  <th className="py-4 px-5">Booking ID</th>
                  <th className="py-4 px-5">Patient</th>
                  <th className="py-4 px-5">Doctor & Dept</th>
                  <th className="py-4 px-5">Schedule</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brown/10 dark:divide-tan/10 text-sm">
                {filteredAppointments.map((apt) => {
                  const docName = doctorMap[apt.doctorId]?.name ?? 'Doctor';
                  const deptName = deptMap[apt.departmentId]?.name ?? '';
                  return (
                    <tr
                      key={apt.id}
                      className="hover:bg-white/65 dark:hover:bg-white/[0.06] transition-colors duration-150 align-top"
                    >
                      <td className="py-4 px-5 font-semibold text-green-deep dark:text-tan tabular-nums whitespace-nowrap">
                        {apt.id}
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-semibold text-ink dark:text-cream">{apt.patientName}</p>
                        <p className="text-xs text-ink/65 dark:text-cream/65 tabular-nums">
                          {apt.patientPhone}
                          {apt.patientEmail ? ` · ${apt.patientEmail}` : ''}
                        </p>
                        {apt.notes ? (
                          <p className="text-xs text-ink/70 dark:text-cream/70 mt-1 max-w-xs line-clamp-2">
                            {apt.notes}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-medium text-ink dark:text-cream">{docName}</p>
                        <p className="text-xs text-ink/65 dark:text-cream/65">{deptName}</p>
                      </td>
                      <td className="py-4 px-5 tabular-nums whitespace-nowrap">
                        <p className="font-medium text-ink dark:text-cream">{apt.preferredDate}</p>
                        <p className="text-xs text-ink/65 dark:text-cream/65">{apt.preferredTime}</p>
                      </td>
                      <td className="py-4 px-5">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${apt.id}-${apt.status}`}
                            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
                            transition={{ duration: prefersReducedMotion ? 0.08 : MOTION_DURATION.fast }}
                            className="inline-block"
                          >
                            <AppointmentStatusBadge status={apt.status} />
                          </motion.div>
                        </AnimatePresence>
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {apt.status !== 'approved' && apt.status !== 'completed' ? (
                            <motion.button
                              type="button"
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                              onClick={() => {
                                tap();
                                void handleStatusUpdate(apt, 'approved');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-green-deep/12 dark:bg-green-leaf/25 text-green-deep dark:text-green-leaf hover:bg-green-deep hover:text-cream transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </motion.button>
                          ) : null}

                          {apt.status !== 'completed' && apt.status !== 'cancelled' ? (
                            <motion.button
                              type="button"
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                              onClick={() => {
                                tap();
                                void handleStatusUpdate(apt, 'completed');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-tan/55 dark:bg-tan/20 text-brown-dark dark:text-tan hover:bg-tan transition-colors"
                            >
                              <span>Complete</span>
                            </motion.button>
                          ) : null}

                          {apt.status !== 'cancelled' && apt.status !== 'completed' ? (
                            <motion.button
                              type="button"
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                              onClick={() => {
                                tap();
                                openRescheduleModal(apt);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Reschedule</span>
                            </motion.button>
                          ) : null}

                          {apt.status !== 'cancelled' && apt.status !== 'completed' ? (
                            <motion.button
                              type="button"
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                              onClick={() => {
                                tap();
                                void handleStatusUpdate(apt, 'cancelled');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </motion.button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reschedule Modal */}
      <AnimatePresence>
        {rescheduleTarget ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-reschedule-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!savingReschedule) setRescheduleTarget(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14, scale: prefersReducedMotion ? 1 : 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 8, scale: prefersReducedMotion ? 1 : 0.95 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.08 }
                  : { type: 'spring', stiffness: 380, damping: 28 }
              }
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 p-6 sm:p-8 shadow-earthy space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="admin-reschedule-title"
                    className="font-display text-2xl font-semibold text-ink dark:text-cream"
                  >
                    Reschedule {rescheduleTarget.id}
                  </h2>
                  <p className="text-xs text-ink/70 dark:text-cream/70 mt-0.5">
                    {rescheduleTarget.patientName} ·{' '}
                    {doctorMap[rescheduleTarget.doctorId]?.name ?? 'Doctor'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingReschedule}
                  onClick={() => setRescheduleTarget(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10 dark:hover:bg-tan/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <DatePickerField
                id="admin-reschedule-date"
                label="New Date"
                min={todayStr}
                max={maxDateStr}
                value={rescheduleDate}
                onChange={(nextDate) => {
                  setRescheduleDate(nextDate);
                  setRescheduleTime('');
                }}
                containerClassName="max-w-xs"
              />

              <div>
                <span className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-2">
                  Available Time Slots
                </span>
                <SlotPicker
                  result={rescheduleSlotResult}
                  selectedTime={rescheduleTime}
                  onSelectTime={setRescheduleTime}
                  hasDoctorAndDate={Boolean(rescheduleDate)}
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <Ripple className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    disabled={savingReschedule}
                    whileTap={savingReschedule || prefersReducedMotion ? undefined : { scale: 0.96 }}
                    onClick={() => {
                      tap();
                      setRescheduleTarget(null);
                    }}
                    className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-brown/8"
                  >
                    Cancel
                  </motion.button>
                </Ripple>
                <Ripple className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    disabled={savingReschedule || !rescheduleTime}
                    whileTap={
                      savingReschedule || !rescheduleTime || prefersReducedMotion
                        ? undefined
                        : { scale: 0.96 }
                    }
                    onClick={() => {
                      tap();
                      void handleSaveReschedule();
                    }}
                    className="tan-pill-btn text-sm disabled:opacity-60"
                  >
                    {savingReschedule ? 'Saving...' : 'Confirm Reschedule'}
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
