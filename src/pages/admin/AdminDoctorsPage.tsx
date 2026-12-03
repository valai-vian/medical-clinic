import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Edit3, GripVertical, Plus, Search, Trash2, UserRound, X } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
  useReducedMotion,
} from 'motion/react';
import { ClinicImage } from '../../components/ClinicImage';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { useToast } from '../../components/admin/ToastContext';
import { Ripple, tap } from '../../interactions';
import {
  deleteDoctor,
  getDepartments,
  getDoctors,
  saveDoctor,
  saveDoctorsOrder,
} from '../../services/storage';
import type { AvailabilityStatus, Department, Doctor, Weekday } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

const WEEKDAYS: Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

function createEmptyDoctor(defaultDeptId: string): Doctor {
  return {
    id: '',
    name: '',
    photoSeed: 'doctor-clinic-physician',
    qualifications: '',
    specialization: '',
    departmentId: defaultDeptId,
    yearsExperience: 5,
    consultationTimings: {
      monday: '09:00 AM - 01:00 PM',
      tuesday: '09:00 AM - 01:00 PM',
      wednesday: '09:00 AM - 01:00 PM',
      thursday: '09:00 AM - 01:00 PM',
      friday: '09:00 AM - 01:00 PM',
      saturday: '09:00 AM - 12:30 PM',
      sunday: 'Closed',
    },
    availabilityStatus: 'available',
    fee: 600,
    bio: '',
  };
}

function mergeOrderedSubset<T extends { id: string }>(fullList: T[], reorderedSubset: T[]): T[] {
  if (fullList.length === reorderedSubset.length) {
    return reorderedSubset;
  }
  const subsetIds = new Set(reorderedSubset.map((item) => item.id));
  let idx = 0;
  return fullList.map((item) => {
    if (subsetIds.has(item.id)) {
      const replacement = reorderedSubset[idx];
      idx += 1;
      return replacement ?? item;
    }
    return item;
  });
}

interface DoctorReorderCardProps {
  doc: Doctor;
  deptName: string;
  onEdit: (doc: Doctor) => void;
  onDelete: (doc: Doctor) => void;
  onDragComplete: () => void;
}

function DoctorReorderCard({
  doc,
  deptName,
  onEdit,
  onDelete,
  onDragComplete,
}: DoctorReorderCardProps) {
  const dragControls = useDragControls();
  const prefersReducedMotion = useReducedMotion();

  return (
    <Reorder.Item
      value={doc}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={onDragComplete}
      whileDrag={
        prefersReducedMotion
          ? undefined
          : { scale: 1.01, boxShadow: '0 18px 40px -12px rgba(27, 67, 50, 0.25)' }
      }
      className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onPointerDown={(e) => {
            tap();
            dragControls.start(e);
          }}
          aria-label={`Drag to reorder ${doc.name}`}
          title="Drag to reorder"
          className="touch-none select-none cursor-grab active:cursor-grabbing w-11 h-11 rounded-2xl border border-brown/12 dark:border-tan/18 bg-white/60 dark:bg-[#1e1813] text-ink/55 dark:text-cream/55 hover:text-green-deep dark:hover:text-tan flex items-center justify-center shrink-0 transition-colors"
        >
          <GripVertical className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0">
          <ClinicImage seed={doc.photoSeed} alt={doc.name} className="w-full h-full" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-ink dark:text-cream truncate">
              {doc.name}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cream/90 dark:bg-[#16120e]/90 border border-brown/12 dark:border-tan/20 text-ink dark:text-cream">
              {doc.availabilityStatus}
            </span>
          </div>
          <p className="text-xs font-medium text-brown dark:text-tan">{doc.qualifications}</p>
          <p className="text-sm text-ink/80 dark:text-cream/80 truncate">{doc.specialization}</p>
          <p className="text-xs text-ink/65 dark:text-cream/65 tabular-nums">
            {deptName} · {doc.yearsExperience} yrs experience ·{' '}
            <span className="font-semibold text-green-deep dark:text-tan">₹{doc.fee}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0 sm:pl-2">
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
          onClick={() => {
            tap();
            onEdit(doc);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
          onClick={() => {
            tap();
            onDelete(doc);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </motion.button>
      </div>
    </Reorder.Item>
  );
}

export function AdminDoctorsPage() {
  useDocumentTitle('Manage Doctors');
  const { showSuccess, showError } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const latestDoctorsRef = useRef<Doctor[]>([]);

  // Modal & Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<Doctor>(() => createEmptyDoctor(''));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [docs, depts] = await Promise.all([getDoctors(), getDepartments()]);
      const safeDocs = Array.isArray(docs) ? docs : [];
      setDoctors(safeDocs);
      latestDoctorsRef.current = safeDocs;
      setDepartments(Array.isArray(depts) ? depts : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setModalOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalOpen, saving]);

  const deptMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of departments) map[d.id] = d.name;
    return map;
  }, [departments]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (doc) =>
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.qualifications.toLowerCase().includes(q),
    );
  }, [doctors, searchQuery]);

  const handleReorderDoctors = (nextFiltered: Doctor[]) => {
    setDoctors((prev) => {
      const merged = mergeOrderedSubset(prev, nextFiltered);
      latestDoctorsRef.current = merged;
      return merged;
    });
  };

  const handlePersistOrder = async () => {
    try {
      await saveDoctorsOrder(latestDoctorsRef.current);
      showSuccess('Doctor order saved.');
    } catch {
      showError('Failed to save doctor order.');
    }
  };

  const openAddModal = () => {
    tap();
    setFormState(createEmptyDoctor(departments[0]?.id ?? ''));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (doc: Doctor) => {
    setFormState({
      ...doc,
      consultationTimings: { ...doc.consultationTimings },
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (formState.name.trim().length < 2) {
      setFormError('Please enter the doctor’s full name.');
      return;
    }
    if (!formState.qualifications.trim() || !formState.specialization.trim()) {
      setFormError('Please provide qualifications and specialization.');
      return;
    }
    if (!formState.departmentId) {
      setFormError('Please assign a department.');
      return;
    }
    if (formState.yearsExperience < 0 || formState.yearsExperience > 80) {
      setFormError('Years of experience must be between 0 and 80.');
      return;
    }
    if (formState.fee < 0) {
      setFormError('Consultation fee cannot be negative.');
      return;
    }
    if (!formState.photoSeed.trim()) {
      setFormError('Please enter a photo URL or image seed.');
      return;
    }
    if (formState.bio.trim().length < 10) {
      setFormError('Please enter a short bio (at least 10 characters).');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveDoctor({
        ...formState,
        name: formState.name.trim(),
        photoSeed: formState.photoSeed.trim(),
        qualifications: formState.qualifications.trim(),
        specialization: formState.specialization.trim(),
        bio: formState.bio.trim(),
      });
      setDoctors((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        const next = exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved];
        latestDoctorsRef.current = next;
        return next;
      });
      setModalOpen(false);
      showSuccess(`${saved.name} saved.`);
    } catch {
      showError('Failed to save doctor record.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDoctor(deleteTarget.id);
      setDoctors((prev) => {
        const next = prev.filter((item) => item.id !== deleteTarget.id);
        latestDoctorsRef.current = next;
        return next;
      });
      showSuccess(`${deleteTarget.name} removed.`);
      setDeleteTarget(null);
    } catch {
      showError('Could not delete doctor.');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink/45 dark:text-cream/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctors by name or specialization..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline-block text-xs text-ink/60 dark:text-cream/60">
            Drag handle to reorder
          </span>
          <Ripple className="inline-flex rounded-full">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
              onClick={openAddModal}
              className="tan-pill-btn text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Doctor</span>
            </motion.button>
          </Ripple>
        </div>
      </section>

      {/* Reorderable Doctors List */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-28 rounded-3xl bg-brown/10 dark:bg-tan/10" />
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <section className="glass-panel rounded-3xl p-12 text-center space-y-3">
          <UserRound className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            No doctors match your search
          </h2>
          <p className="text-sm text-ink/70 dark:text-cream/70">
            Add a physician or clear your search query to view the clinic directory.
          </p>
        </section>
      ) : (
        <Reorder.Group
          axis="y"
          values={filteredDoctors}
          onReorder={handleReorderDoctors}
          className="space-y-3"
        >
          {filteredDoctors.map((doc) => (
            <DoctorReorderCard
              key={doc.id}
              doc={doc}
              deptName={deptMap[doc.departmentId] ?? 'Department'}
              onEdit={openEditModal}
              onDelete={setDeleteTarget}
              onDragComplete={() => void handlePersistOrder()}
            />
          ))}
        </Reorder.Group>
      )}

      {/* Add / Edit Doctor Modal */}
      <AnimatePresence>
        {modalOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="doctor-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!saving) setModalOpen(false);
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
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 p-6 sm:p-8 shadow-earthy space-y-6"
            >
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="doctor-modal-title"
                  className="font-display text-2xl font-semibold text-ink dark:text-cream"
                >
                  {formState.id ? 'Edit Doctor' : 'Add New Doctor'}
                </h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10 dark:hover:bg-tan/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
                >
                  {formError}
                </div>
              ) : null}

              <form onSubmit={handleSave} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={formState.name}
                      onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Dr. Ananya Krishnan"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Photo URL or Seed *
                    </label>
                    <input
                      type="text"
                      value={formState.photoSeed}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, photoSeed: e.target.value }))
                      }
                      placeholder="https://... or doctor-seed"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Qualifications *
                    </label>
                    <input
                      type="text"
                      value={formState.qualifications}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, qualifications: e.target.value }))
                      }
                      placeholder="MBBS, MD (Internal Medicine)"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Specialization *
                    </label>
                    <input
                      type="text"
                      value={formState.specialization}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, specialization: e.target.value }))
                      }
                      placeholder="Senior Consultant Physician"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Department *
                    </label>
                    <select
                      value={formState.departmentId}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, departmentId: e.target.value }))
                      }
                      className={inputClass}
                    >
                      <option value="">Select department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Availability Status
                    </label>
                    <select
                      value={formState.availabilityStatus}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          availabilityStatus: e.target.value as AvailabilityStatus,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="available">Available</option>
                      <option value="by-appointment">Limited / By Appointment</option>
                      <option value="on-leave">On Leave</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Years of Experience *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={formState.yearsExperience}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          yearsExperience: Number(e.target.value) || 0,
                        }))
                      }
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Consultation Fee (₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={formState.fee}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          fee: Number(e.target.value) || 0,
                        }))
                      }
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                </div>

                {formState.photoSeed.trim() ? (
                  <div className="flex items-center gap-4 rounded-2xl bg-white/60 dark:bg-[#16120e] border border-brown/10 dark:border-tan/15 p-3">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                      <ClinicImage
                        seed={formState.photoSeed}
                        alt={formState.name || 'Preview'}
                        className="w-full h-full"
                      />
                    </div>
                    <p className="text-xs text-ink/70 dark:text-cream/70">
                      Live photo preview. Accepts a full image URL (https://...) or a photo seed keyword.
                    </p>
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Bio *
                  </label>
                  <textarea
                    rows={3}
                    value={formState.bio}
                    onChange={(e) => setFormState((prev) => ({ ...prev, bio: e.target.value }))}
                    placeholder="Short clinical biography..."
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-ink/85 dark:text-cream/85">
                      Consultation Timings by Weekday
                    </h3>
                    <p className="text-[11px] text-ink/60 dark:text-cream/60">
                      Use format like &quot;09:00 AM - 01:00 PM&quot; or &quot;Closed&quot; so booking slots generate accurately.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {WEEKDAYS.map((day) => (
                      <div key={day} className="flex items-center gap-2">
                        <label className="w-24 text-xs font-medium text-ink/75 dark:text-cream/75 shrink-0">
                          {WEEKDAY_LABELS[day]}
                        </label>
                        <input
                          type="text"
                          value={formState.consultationTimings[day] ?? ''}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              consultationTimings: {
                                ...prev.consultationTimings,
                                [day]: e.target.value,
                              },
                            }))
                          }
                          placeholder="09:00 AM - 01:00 PM"
                          className={`${inputClass} py-2 text-xs`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="button"
                      disabled={saving}
                      whileTap={saving || prefersReducedMotion ? undefined : { scale: 0.96 }}
                      onClick={() => {
                        tap();
                        setModalOpen(false);
                      }}
                      className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-brown/8"
                    >
                      Cancel
                    </motion.button>
                  </Ripple>
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="submit"
                      disabled={saving}
                      whileTap={saving || prefersReducedMotion ? undefined : { scale: 0.96 }}
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save Doctor'}
                    </motion.button>
                  </Ripple>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Doctor"
        description={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.name} from the clinic directory?`
            : ''
        }
        confirmLabel="Delete Doctor"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
