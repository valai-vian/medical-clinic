import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Info, X } from 'lucide-react';
import { AppointmentStatusBadge } from '../../components/AppointmentStatusBadge';
import { WhatsAppIcon } from '../../components/SocialIcons';
import { useToast } from '../../components/admin/ToastContext';
import {
  getAppointments,
  getDepartments,
  getDoctors,
  updateAppointmentStatus,
} from '../../services/storage';
import type { Appointment, Department, Doctor } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

export function AdminWhatsAppPage() {
  useDocumentTitle('WhatsApp Enquiries');
  const { showSuccess, showError } = useToast();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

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
    const map: Record<string, string> = {};
    for (const d of doctors) map[d.id] = d.name;
    return map;
  }, [doctors]);

  const deptMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of departments) map[d.id] = d.name;
    return map;
  }, [departments]);

  const whatsappRequests = useMemo(() => {
    return appointments
      .filter(
        (apt) =>
          apt.status === 'sent-to-whatsapp' ||
          apt.statusHistory?.some((entry) => entry.status === 'sent-to-whatsapp'),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [appointments]);

  const handleStatusChange = async (apt: Appointment, status: 'approved' | 'cancelled') => {
    try {
      const updated = await updateAppointmentStatus(apt.id, status);
      if (updated) {
        setAppointments((prev) => prev.map((item) => (item.id === apt.id ? updated : item)));
        showSuccess(`WhatsApp request ${apt.id} marked as ${status}.`);
      }
    } catch {
      showError('Failed to update WhatsApp request status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Important Clarification Banner */}
      <div
        role="note"
        className="rounded-3xl border border-green-deep/25 dark:border-tan/30 bg-green-deep/8 dark:bg-tan/12 p-5 sm:p-6 flex items-start gap-3.5 text-sm text-ink dark:text-cream"
      >
        <Info className="w-5 h-5 text-green-deep dark:text-tan shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-green-deep dark:text-tan">
            Website-initiated WhatsApp requests log
          </p>
          <p className="text-ink/80 dark:text-cream/80 leading-relaxed">
            These entries record appointment requests started from the website&apos;s &ldquo;Book via WhatsApp&rdquo; tab — they are not confirmed WhatsApp chat messages. Confirm the slot with the patient on WhatsApp before clicking Approve.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-24 rounded-3xl bg-brown/10 dark:bg-tan/10" />
          ))}
        </div>
      ) : whatsappRequests.length === 0 ? (
        <section className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-green-deep/12 dark:bg-tan/15 text-green-deep dark:text-tan flex items-center justify-center mx-auto">
            <WhatsAppIcon className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            No WhatsApp booking requests yet
          </h2>
          <p className="text-sm text-ink/70 dark:text-cream/70 max-w-md mx-auto">
            When patients submit the &ldquo;Book via WhatsApp&rdquo; form on /book, their request details and preferred slot will appear here.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {whatsappRequests.map((apt) => (
            <article
              key={apt.id}
              className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-semibold text-green-deep dark:text-tan tabular-nums">
                    {apt.id}
                  </span>
                  <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                    {apt.patientName}
                  </h2>
                  <span className="text-xs text-ink/65 dark:text-cream/65 tabular-nums">
                    {apt.patientPhone}
                  </span>
                  <AppointmentStatusBadge status={apt.status} />
                </div>

                <p className="text-sm text-ink/80 dark:text-cream/80">
                  {doctorMap[apt.doctorId] ?? 'Doctor'}
                  {deptMap[apt.departmentId] ? ` (${deptMap[apt.departmentId]})` : ''} ·{' '}
                  <span className="font-medium tabular-nums">
                    {apt.preferredDate} at {apt.preferredTime}
                  </span>
                </p>

                {apt.notes ? (
                  <p className="text-xs text-ink/70 dark:text-cream/70 leading-relaxed">
                    Reason: {apt.notes}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {apt.status !== 'approved' && apt.status !== 'completed' ? (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(apt, 'approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-green-deep text-cream hover:bg-green-leaf transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Approved</span>
                  </button>
                ) : null}

                {apt.status !== 'cancelled' && apt.status !== 'completed' ? (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(apt, 'cancelled')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
