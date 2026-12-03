import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Edit3, GripVertical, Images, Plus, Trash2, X } from 'lucide-react';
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
  deleteGalleryItem,
  getGalleryItems,
  saveGalleryItem,
  saveGalleryOrder,
} from '../../services/storage';
import type { GalleryItem } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

const SUGGESTED_CATEGORIES = [
  'Reception & Lounge',
  'Consultation Rooms',
  'Diagnostics & Lab',
  'Pharmacy & Care',
  'Garden & Courtyard',
];

function createEmptyGalleryItem(): GalleryItem {
  return {
    id: '',
    title: '',
    category: 'Reception & Lounge',
    caption: '',
    photoSeed: 'https://picsum.photos/seed/clinic-interior-calm/800/600',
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

interface GalleryReorderCardProps {
  item: GalleryItem;
  onEdit: (item: GalleryItem) => void;
  onDelete: (item: GalleryItem) => void;
  onDragComplete: () => void;
}

function GalleryReorderCard({
  item,
  onEdit,
  onDelete,
  onDragComplete,
}: GalleryReorderCardProps) {
  const dragControls = useDragControls();
  const prefersReducedMotion = useReducedMotion();

  return (
    <Reorder.Item
      value={item}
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
          aria-label={`Drag to reorder ${item.title}`}
          title="Drag to reorder"
          className="touch-none select-none cursor-grab active:cursor-grabbing w-11 h-11 rounded-2xl border border-brown/12 dark:border-tan/18 bg-white/60 dark:bg-[#1e1813] text-ink/55 dark:text-cream/55 hover:text-green-deep dark:hover:text-tan flex items-center justify-center shrink-0 transition-colors"
        >
          <GripVertical className="w-5 h-5" />
        </button>

        <div className="w-24 h-16 sm:w-28 sm:h-20 rounded-2xl overflow-hidden shrink-0">
          <ClinicImage seed={item.photoSeed} alt={item.title} className="w-full h-full" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <span className="inline-block text-xs font-semibold text-green-deep dark:text-tan">
            {item.category}
          </span>
          <h2 className="font-display text-lg font-semibold text-ink dark:text-cream truncate">
            {item.title}
          </h2>
          {item.caption ? (
            <p className="text-xs text-ink/75 dark:text-cream/75 leading-relaxed line-clamp-2">
              {item.caption}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0">
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
          onClick={() => {
            tap();
            onEdit(item);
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
            onDelete(item);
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

export function AdminGalleryPage() {
  useDocumentTitle('Manage Gallery');
  const { showSuccess, showError } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const latestItemsRef = useRef<GalleryItem[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<GalleryItem>(() => createEmptyGalleryItem());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getGalleryItems();
      const safe = Array.isArray(list) ? list : [];
      setItems(safe);
      latestItemsRef.current = safe;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setModalOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalOpen, saving]);

  const categories = useMemo(() => {
    const unique = new Set<string>(['All']);
    for (const item of items) {
      if (item.category) unique.add(item.category);
    }
    return Array.from(unique);
  }, [items]);

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'All') return items;
    return items.filter((item) => item.category === categoryFilter);
  }, [items, categoryFilter]);

  const handleReorderGallery = (nextFiltered: GalleryItem[]) => {
    setItems((prev) => {
      const merged = mergeOrderedSubset(prev, nextFiltered);
      latestItemsRef.current = merged;
      return merged;
    });
  };

  const handlePersistOrder = async () => {
    try {
      await saveGalleryOrder(latestItemsRef.current);
      showSuccess('Gallery order saved.');
    } catch {
      showError('Failed to save gallery order.');
    }
  };

  const openAdd = () => {
    tap();
    setFormState(createEmptyGalleryItem());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: GalleryItem) => {
    setFormState({ ...item });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (formState.title.trim().length < 2) {
      setFormError('Please enter a title for the photo.');
      return;
    }
    if (!formState.category.trim()) {
      setFormError('Please specify a gallery category.');
      return;
    }
    if (!formState.photoSeed.trim()) {
      setFormError('Please provide an image URL or seed keyword.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveGalleryItem({
        ...formState,
        title: formState.title.trim(),
        category: formState.category.trim(),
        caption: formState.caption.trim(),
        photoSeed: formState.photoSeed.trim(),
      });
      setItems((prev) => {
        const exists = prev.some((i) => i.id === saved.id);
        const next = exists ? prev.map((i) => (i.id === saved.id ? saved : i)) : [...prev, saved];
        latestItemsRef.current = next;
        return next;
      });
      setModalOpen(false);
      showSuccess(`"${saved.title}" saved to gallery.`);
    } catch {
      showError('Failed to save gallery item.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGalleryItem(deleteTarget.id);
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== deleteTarget.id);
        latestItemsRef.current = next;
        return next;
      });
      showSuccess(`"${deleteTarget.title}" removed from gallery.`);
      setDeleteTarget(null);
    } catch {
      showError('Could not delete gallery photo.');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <motion.button
              key={cat}
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              onClick={() => {
                tap();
                setCategoryFilter(cat);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                  : 'bg-white/70 dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 text-ink/80 dark:text-cream/80 hover:bg-tan/25'
              }`}
            >
              {cat}
            </motion.button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden md:inline-block text-xs text-ink/60 dark:text-cream/60">
            Drag handle to reorder
          </span>
          <Ripple className="inline-flex rounded-full">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
              onClick={openAdd}
              className="tan-pill-btn text-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Photo</span>
            </motion.button>
          </Ripple>
        </div>
      </section>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-28 rounded-3xl bg-brown/10 dark:bg-tan/10" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <section className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <Images className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            No gallery items in this category
          </h2>
          <p className="text-sm text-ink/70 dark:text-cream/70">
            Add clinic facility photos with a URL and category to showcase your space.
          </p>
        </section>
      ) : (
        <Reorder.Group
          axis="y"
          values={filteredItems}
          onReorder={handleReorderGallery}
          className="space-y-3"
        >
          {filteredItems.map((item) => (
            <GalleryReorderCard
              key={item.id}
              item={item}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onDragComplete={() => void handlePersistOrder()}
            />
          ))}
        </Reorder.Group>
      )}

      <AnimatePresence>
        {modalOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-modal-title"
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
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 p-6 sm:p-8 shadow-earthy space-y-5"
            >
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="gallery-modal-title"
                  className="font-display text-2xl font-semibold text-ink dark:text-cream"
                >
                  {formState.id ? 'Edit Gallery Photo' : 'Add Gallery Photo'}
                </h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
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

              <form onSubmit={handleSave} noValidate className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={formState.title}
                    onChange={(e) => setFormState((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Sunlit Reception Lounge"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    list="gallery-category-options"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, category: e.target.value }))
                    }
                    placeholder="Reception & Lounge"
                    className={inputClass}
                  />
                  <datalist id="gallery-category-options">
                    {SUGGESTED_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Image URL or Seed *
                  </label>
                  <input
                    type="text"
                    value={formState.photoSeed}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, photoSeed: e.target.value }))
                    }
                    placeholder="https://picsum.photos/seed/clinic/800/600"
                    className={inputClass}
                  />
                </div>

                {formState.photoSeed.trim() ? (
                  <div className="h-36 rounded-2xl overflow-hidden border border-brown/12 dark:border-tan/15">
                    <ClinicImage
                      seed={formState.photoSeed}
                      alt={formState.title || 'Gallery preview'}
                      className="w-full h-full"
                    />
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Caption
                  </label>
                  <textarea
                    rows={2}
                    value={formState.caption}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, caption: e.target.value }))
                    }
                    placeholder="Brief description shown under the photo..."
                    className={`${inputClass} resize-y`}
                  />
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
                      className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream"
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
                      {saving ? 'Saving...' : 'Save Photo'}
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
        title="Delete Gallery Photo"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from the clinic gallery?`
            : ''
        }
        confirmLabel="Delete Photo"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
