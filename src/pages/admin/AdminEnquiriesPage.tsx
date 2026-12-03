import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Mail, MailOpen, MessagesSquare, Phone, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { useToast } from '../../components/admin/ToastContext';
import {
  deleteInquiry,
  getInquiries,
  updateInquiryStatus,
} from '../../services/storage';
import type { ContactInquiry } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

export function AdminEnquiriesPage() {
  useDocumentTitle('Contact Enquiries');
  const { showSuccess, showError } = useToast();

  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'new' | 'reviewed'>('all');
  const [deleteTarget, setDeleteTarget] = useState<ContactInquiry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getInquiries();
      setInquiries(Array.isArray(list) ? list : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const sorted = [...inquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === 'all') return sorted;
    return sorted.filter((item) => item.status === filter);
  }, [inquiries, filter]);

  const unreadCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries],
  );

  const handleToggleRead = async (inq: ContactInquiry) => {
    const nextStatus: 'new' | 'reviewed' = inq.status === 'new' ? 'reviewed' : 'new';
    try {
      const updated = await updateInquiryStatus(inq.id, nextStatus);
      if (updated) {
        setInquiries((prev) => prev.map((item) => (item.id === inq.id ? updated : item)));
        showSuccess(
          nextStatus === 'reviewed' ? 'Enquiry marked as read.' : 'Enquiry marked as unread.',
        );
      }
    } catch {
      showError('Failed to update enquiry status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInquiry(deleteTarget.id);
      setInquiries((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showSuccess('Enquiry deleted.');
      setDeleteTarget(null);
    } catch {
      showError('Could not delete enquiry.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                : 'bg-white/70 dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 text-ink/80 dark:text-cream/80'
            }`}
          >
            All ({inquiries.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('new')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filter === 'new'
                ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                : 'bg-white/70 dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 text-ink/80 dark:text-cream/80'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('reviewed')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filter === 'reviewed'
                ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                : 'bg-white/70 dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 text-ink/80 dark:text-cream/80'
            }`}
          >
            Read ({inquiries.length - unreadCount})
          </button>
        </div>
      </section>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-32 rounded-3xl bg-brown/10 dark:bg-tan/10" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <section className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <MessagesSquare className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            No contact enquiries yet
          </h2>
          <p className="text-sm text-ink/70 dark:text-cream/70 max-w-md mx-auto">
            Messages submitted through the Contact page form will appear here for follow-up.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => {
            const isUnread = inq.status === 'new';
            return (
              <article
                key={inq.id}
                className={`glass-panel rounded-3xl p-6 space-y-4 border-l-4 ${
                  isUnread
                    ? 'border-l-green-deep dark:border-l-tan'
                    : 'border-l-transparent'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                        {inq.subject}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          isUnread
                            ? 'bg-tan/70 text-brown-dark dark:bg-tan/25 dark:text-tan'
                            : 'bg-green-leaf/18 text-green-deep dark:bg-green-leaf/25 dark:text-green-leaf'
                        }`}
                      >
                        {isUnread ? 'Unread' : 'Read'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/70 dark:text-cream/70">
                      <span className="font-semibold text-ink dark:text-cream">{inq.name}</span>
                      <a
                        href={`tel:${inq.phone}`}
                        className="inline-flex items-center gap-1 hover:text-green-deep dark:hover:text-tan tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{inq.phone}</span>
                      </a>
                      <a
                        href={`mailto:${inq.email}`}
                        className="inline-flex items-center gap-1 hover:text-green-deep dark:hover:text-tan"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{inq.email}</span>
                      </a>
                      <span className="tabular-nums">
                        {new Date(inq.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleRead(inq)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors"
                    >
                      {isUnread ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-deep dark:text-tan" />
                          <span>Mark Read</span>
                        </>
                      ) : (
                        <>
                          <MailOpen className="w-3.5 h-3.5" />
                          <span>Mark Unread</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(inq)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <p className="text-sm text-ink/85 dark:text-cream/85 leading-relaxed whitespace-pre-line">
                  {inq.message}
                </p>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        description={
          deleteTarget
            ? `Delete the contact message from ${deleteTarget.name} regarding "${deleteTarget.subject}"?`
            : ''
        }
        confirmLabel="Delete Enquiry"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
