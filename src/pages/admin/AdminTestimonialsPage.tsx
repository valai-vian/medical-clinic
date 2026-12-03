import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Edit3, EyeOff, MessageSquareQuote, Star, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { useToast } from '../../components/admin/ToastContext';
import {
  deleteTestimonial,
  getAllTestimonials,
  getDepartments,
  saveTestimonial,
} from '../../services/storage';
import type { Department, Testimonial, TestimonialStatus } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

const STATUS_BADGES: Record<TestimonialStatus, string> = {
  approved:
    'bg-green-leaf/18 text-green-deep border-green-deep/30 dark:bg-green-leaf/25 dark:text-green-leaf dark:border-green-leaf/40',
  pending:
    'bg-tan/65 text-brown-dark border-brown/25 dark:bg-tan/20 dark:text-tan dark:border-tan/35',
  hidden:
    'bg-ink/10 text-ink/70 border-ink/20 dark:bg-cream/10 dark:text-cream/65 dark:border-cream/20',
};

export function AdminTestimonialsPage() {
  useDocumentTitle('Manage Testimonials');
  const { showSuccess, showError } = useToast();

  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<TestimonialStatus | 'all'>('all');

  const [editTarget, setEditTarget] = useState<Testimonial | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [list, depts] = await Promise.all([getAllTestimonials(), getDepartments()]);
      setTestimonials(Array.isArray(list) ? list : []);
      setDepartments(Array.isArray(depts) ? depts : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!editTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setEditTarget(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editTarget, saving]);

  const deptMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of departments) map[d.id] = d.name;
    return map;
  }, [departments]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return testimonials;
    return testimonials.filter((item) => (item.status ?? 'approved') === statusFilter);
  }, [testimonials, statusFilter]);

  const handleQuickStatus = async (item: Testimonial, nextStatus: TestimonialStatus) => {
    try {
      const updated = await saveTestimonial({ ...item, status: nextStatus });
      setTestimonials((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showSuccess(`Testimonial from ${item.patientName} marked as ${nextStatus}.`);
    } catch {
      showError('Could not update testimonial status.');
    }
  };

  const handleSaveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) return;
    setFormError(null);

    if (editTarget.patientName.trim().length < 2) {
      setFormError('Patient name is required.');
      return;
    }
    if (editTarget.quote.trim().length < 10) {
      setFormError('Testimonial quote must be at least 10 characters.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveTestimonial({
        ...editTarget,
        patientName: editTarget.patientName.trim(),
        visitContext: editTarget.visitContext.trim(),
        quote: editTarget.quote.trim(),
        status: editTarget.status ?? 'approved',
      });
      setTestimonials((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
      setEditTarget(null);
      showSuccess('Testimonial updated.');
    } catch {
      showError('Failed to save testimonial.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTestimonial(deleteTarget.id);
      setTestimonials((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      showSuccess(`Deleted testimonial from ${deleteTarget.patientName}.`);
      setDeleteTarget(null);
    } catch {
      showError('Could not delete testimonial.');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream focus:outline-none focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'approved', 'hidden'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                  : 'bg-white/70 dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 text-ink/80 dark:text-cream/80 hover:bg-tan/25'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
        <span className="text-xs text-ink/65 dark:text-cream/65">
          Only Approved testimonials appear on the public website.
        </span>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-44 rounded-3xl bg-brown/10 dark:bg-tan/10" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <section className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <MessageSquareQuote className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            No testimonials in this view
          </h2>
          <p className="text-sm text-ink/70 dark:text-cream/70">
            Patient reviews submitted on the Testimonials page start as Pending until approved here.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => {
            const currentStatus: TestimonialStatus = item.status ?? 'approved';
            return (
              <article
                key={item.id}
                className="glass-panel rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                        {item.patientName}
                      </h2>
                      <p className="text-xs text-ink/65 dark:text-cream/65">
                        {item.visitContext}
                        {deptMap[item.departmentId] ? ` · ${deptMap[item.departmentId]}` : ''} ·{' '}
                        <span className="tabular-nums">{item.date}</span>
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize shrink-0 ${STATUS_BADGES[currentStatus]}`}
                    >
                      {currentStatus}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-brown dark:text-tan">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < item.rating ? 'fill-current' : 'opacity-25'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-sm text-ink/85 dark:text-cream/85 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-brown/10 dark:border-tan/12 flex flex-wrap items-center justify-end gap-2">
                  {currentStatus !== 'approved' ? (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(item, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-green-deep text-cream hover:bg-green-leaf transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  ) : null}

                  {currentStatus !== 'hidden' ? (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(item, 'hidden')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setEditTarget({ ...item, status: currentStatus });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {editTarget ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="testimonial-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!saving) setEditTarget(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 p-6 sm:p-8 shadow-earthy space-y-5"
            >
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="testimonial-modal-title"
                  className="font-display text-2xl font-semibold text-ink dark:text-cream"
                >
                  Edit Testimonial
                </h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditTarget(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10"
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

              <form onSubmit={handleSaveEdit} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Patient Name *
                    </label>
                    <input
                      type="text"
                      value={editTarget.patientName}
                      onChange={(e) =>
                        setEditTarget((prev) =>
                          prev ? { ...prev, patientName: e.target.value } : null,
                        )
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Visit Context
                    </label>
                    <input
                      type="text"
                      value={editTarget.visitContext}
                      onChange={(e) =>
                        setEditTarget((prev) =>
                          prev ? { ...prev, visitContext: e.target.value } : null,
                        )
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Department
                    </label>
                    <select
                      value={editTarget.departmentId}
                      onChange={(e) =>
                        setEditTarget((prev) =>
                          prev ? { ...prev, departmentId: e.target.value } : null,
                        )
                      }
                      className={inputClass}
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Status
                    </label>
                    <select
                      value={editTarget.status ?? 'approved'}
                      onChange={(e) =>
                        setEditTarget((prev) =>
                          prev ? { ...prev, status: e.target.value as TestimonialStatus } : null,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="approved">Approved</option>
                      <option value="pending">Pending</option>
                      <option value="hidden">Hidden</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Quote *
                  </label>
                  <textarea
                    rows={4}
                    value={editTarget.quote}
                    onChange={(e) =>
                      setEditTarget((prev) => (prev ? { ...prev, quote: e.target.value } : null))
                    }
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setEditTarget(null)}
                    className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="tan-pill-btn text-sm disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Testimonial"
        description={
          deleteTarget
            ? `Permanently delete the testimonial submitted by ${deleteTarget.patientName}?`
            : ''
        }
        confirmLabel="Delete"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
