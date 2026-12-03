import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Building2, Edit3, GripVertical, Plus, Stethoscope, Trash2, X } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
  useReducedMotion,
} from 'motion/react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { useToast } from '../../components/admin/ToastContext';
import { Ripple, tap } from '../../interactions';
import {
  deleteDepartment,
  deleteService,
  getDepartments,
  getServices,
  saveDepartment,
  saveService,
  saveServicesOrder,
} from '../../services/storage';
import type { Department, ServiceItem } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

function createEmptyService(defaultDeptId: string): ServiceItem {
  return {
    id: '',
    departmentId: defaultDeptId,
    name: '',
    description: '',
    treatmentInfo: '',
    fee: undefined,
    durationMinutes: 30,
    photoSeed: 'service-clinic-care',
  };
}

function createEmptyDepartment(): Department {
  return {
    id: '',
    name: '',
    shortDescription: '',
    overview: '',
    photoSeed: 'dept-clinic-wing',
    floorLocation: 'Ground Floor',
  };
}

interface ServiceReorderCardProps {
  srv: ServiceItem;
  deptName: string;
  onEdit: (srv: ServiceItem) => void;
  onDelete: (srv: ServiceItem) => void;
  onDragComplete: () => void;
}

function ServiceReorderCard({
  srv,
  deptName,
  onEdit,
  onDelete,
  onDragComplete,
}: ServiceReorderCardProps) {
  const dragControls = useDragControls();
  const prefersReducedMotion = useReducedMotion();

  return (
    <Reorder.Item
      value={srv}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={onDragComplete}
      whileDrag={
        prefersReducedMotion
          ? undefined
          : { scale: 1.01, boxShadow: '0 18px 40px -12px rgba(27, 67, 50, 0.25)' }
      }
      className="glass-panel rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onPointerDown={(e) => {
            tap();
            dragControls.start(e);
          }}
          aria-label={`Drag to reorder ${srv.name}`}
          title="Drag to reorder"
          className="touch-none select-none cursor-grab active:cursor-grabbing w-11 h-11 rounded-2xl border border-brown/12 dark:border-tan/18 bg-white/60 dark:bg-[#1e1813] text-ink/55 dark:text-cream/55 hover:text-green-deep dark:hover:text-tan flex items-center justify-center shrink-0 transition-colors mt-0.5"
        >
          <GripVertical className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="inline-block text-xs font-semibold text-green-deep dark:text-tan mb-0.5">
                {deptName}
              </span>
              <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                {srv.name}
              </h2>
            </div>
            <div className="text-xs font-semibold tabular-nums text-ink/75 dark:text-cream/75 flex items-center gap-2">
              <span>{srv.durationMinutes} mins</span>
              {typeof srv.fee === 'number' ? (
                <span className="text-sm text-green-deep dark:text-tan">₹{srv.fee}</span>
              ) : null}
            </div>
          </div>
          <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
            {srv.description}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0">
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
          onClick={() => {
            tap();
            onEdit(srv);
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
            onDelete(srv);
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

export function AdminServicesPage() {
  useDocumentTitle('Services & Departments');
  const { showSuccess, showError } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<'services' | 'departments'>('services');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const latestServicesRef = useRef<ServiceItem[]>([]);

  // Service modal
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceForm, setServiceForm] = useState<ServiceItem>(() => createEmptyService(''));
  const [feeInput, setFeeInput] = useState('');
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [savingService, setSavingService] = useState(false);

  // Department modal
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptForm, setDeptForm] = useState<Department>(() => createEmptyDepartment());
  const [deptError, setDeptError] = useState<string | null>(null);
  const [savingDept, setSavingDept] = useState(false);

  // Delete targets
  const [deleteServiceTarget, setDeleteServiceTarget] = useState<ServiceItem | null>(null);
  const [deleteDeptTarget, setDeleteDeptTarget] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [srvList, deptList] = await Promise.all([getServices(), getDepartments()]);
      const safeServices = Array.isArray(srvList) ? srvList : [];
      setServices(safeServices);
      latestServicesRef.current = safeServices;
      setDepartments(Array.isArray(deptList) ? deptList : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (serviceModalOpen && !savingService) setServiceModalOpen(false);
        if (deptModalOpen && !savingDept) setDeptModalOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [serviceModalOpen, savingService, deptModalOpen, savingDept]);

  const deptMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of departments) map[d.id] = d.name;
    return map;
  }, [departments]);

  const handleReorderServices = (nextServices: ServiceItem[]) => {
    latestServicesRef.current = nextServices;
    setServices(nextServices);
  };

  const handlePersistServicesOrder = async () => {
    try {
      await saveServicesOrder(latestServicesRef.current);
      showSuccess('Service order saved.');
    } catch {
      showError('Failed to save service order.');
    }
  };

  // Service handlers
  const openAddService = () => {
    tap();
    setServiceForm(createEmptyService(departments[0]?.id ?? ''));
    setFeeInput('');
    setServiceError(null);
    setServiceModalOpen(true);
  };

  const openEditService = (srv: ServiceItem) => {
    setServiceForm({ ...srv });
    setFeeInput(typeof srv.fee === 'number' ? String(srv.fee) : '');
    setServiceError(null);
    setServiceModalOpen(true);
  };

  const handleSaveService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServiceError(null);

    if (serviceForm.name.trim().length < 2) {
      setServiceError('Please enter a service name.');
      return;
    }
    if (!serviceForm.departmentId) {
      setServiceError('Please link this service to a department.');
      return;
    }
    if (serviceForm.description.trim().length < 10) {
      setServiceError('Please provide a clear description (at least 10 characters).');
      return;
    }
    if (serviceForm.durationMinutes < 5 || serviceForm.durationMinutes > 480) {
      setServiceError('Duration must be between 5 and 480 minutes.');
      return;
    }

    const parsedFee = feeInput.trim() === '' ? undefined : Number(feeInput);
    if (parsedFee !== undefined && (Number.isNaN(parsedFee) || parsedFee < 0)) {
      setServiceError('Fee must be a valid positive number or left blank.');
      return;
    }

    setSavingService(true);
    try {
      const saved = await saveService({
        ...serviceForm,
        name: serviceForm.name.trim(),
        description: serviceForm.description.trim(),
        treatmentInfo: serviceForm.treatmentInfo.trim() || serviceForm.description.trim(),
        photoSeed: serviceForm.photoSeed.trim() || 'service-clinic-care',
        fee: parsedFee,
      });
      setServices((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        const next = exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved];
        latestServicesRef.current = next;
        return next;
      });
      setServiceModalOpen(false);
      showSuccess(`${saved.name} saved.`);
    } catch {
      showError('Failed to save medical service.');
    } finally {
      setSavingService(false);
    }
  };

  const handleConfirmDeleteService = async () => {
    if (!deleteServiceTarget) return;
    setDeleting(true);
    try {
      await deleteService(deleteServiceTarget.id);
      setServices((prev) => {
        const next = prev.filter((s) => s.id !== deleteServiceTarget.id);
        latestServicesRef.current = next;
        return next;
      });
      showSuccess(`${deleteServiceTarget.name} deleted.`);
      setDeleteServiceTarget(null);
    } catch {
      showError('Could not delete service.');
    } finally {
      setDeleting(false);
    }
  };

  // Department handlers
  const openAddDept = () => {
    tap();
    setDeptForm(createEmptyDepartment());
    setDeptError(null);
    setDeptModalOpen(true);
  };

  const openEditDept = (dept: Department) => {
    setDeptForm({ ...dept });
    setDeptError(null);
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDeptError(null);

    if (deptForm.name.trim().length < 2) {
      setDeptError('Please enter a department name.');
      return;
    }
    if (deptForm.shortDescription.trim().length < 8) {
      setDeptError('Please enter a short description.');
      return;
    }
    if (!deptForm.floorLocation.trim()) {
      setDeptError('Please enter a floor or wing location.');
      return;
    }

    setSavingDept(true);
    try {
      const saved = await saveDepartment({
        ...deptForm,
        name: deptForm.name.trim(),
        shortDescription: deptForm.shortDescription.trim(),
        overview: deptForm.overview.trim() || deptForm.shortDescription.trim(),
        floorLocation: deptForm.floorLocation.trim(),
        photoSeed: deptForm.photoSeed.trim() || 'dept-clinic-wing',
      });
      setDepartments((prev) => {
        const exists = prev.some((d) => d.id === saved.id);
        return exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [...prev, saved];
      });
      setDeptModalOpen(false);
      showSuccess(`${saved.name} department saved.`);
    } catch {
      showError('Failed to save department.');
    } finally {
      setSavingDept(false);
    }
  };

  const handleConfirmDeleteDept = async () => {
    if (!deleteDeptTarget) return;
    setDeleting(true);
    try {
      await deleteDepartment(deleteDeptTarget.id);
      setDepartments((prev) => prev.filter((d) => d.id !== deleteDeptTarget.id));
      showSuccess(`${deleteDeptTarget.name} department removed.`);
      setDeleteDeptTarget(null);
    } catch {
      showError('Could not delete department.');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-6">
      {/* Tabs & Primary CTA */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          className="inline-flex gap-2 p-1 rounded-full bg-cream/80 dark:bg-[#16120e] border border-brown/12 dark:border-tan/15"
        >
          <motion.button
            type="button"
            role="tab"
            aria-selected={activeTab === 'services'}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            onClick={() => {
              tap();
              setActiveTab('services');
            }}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === 'services'
                ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                : 'text-ink/75 dark:text-cream/75 hover:text-green-deep dark:hover:text-tan'
            }`}
          >
            Medical Services ({services.length})
          </motion.button>
          <motion.button
            type="button"
            role="tab"
            aria-selected={activeTab === 'departments'}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            onClick={() => {
              tap();
              setActiveTab('departments');
            }}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === 'departments'
                ? 'bg-green-deep text-cream dark:bg-tan dark:text-ink'
                : 'text-ink/75 dark:text-cream/75 hover:text-green-deep dark:hover:text-tan'
            }`}
          >
            Departments ({departments.length})
          </motion.button>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'services' ? (
            <>
              <span className="hidden md:inline-block text-xs text-ink/60 dark:text-cream/60">
                Drag handle to reorder
              </span>
              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                  onClick={openAddService}
                  className="tan-pill-btn text-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Service</span>
                </motion.button>
              </Ripple>
            </>
          ) : (
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                onClick={openAddDept}
                className="tan-pill-btn text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Department</span>
              </motion.button>
            </Ripple>
          )}
        </div>
      </section>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-28 rounded-3xl bg-brown/10 dark:bg-tan/10" />
          ))}
        </div>
      ) : activeTab === 'services' ? (
        services.length === 0 ? (
          <section className="glass-panel rounded-3xl p-12 text-center space-y-2">
            <Stethoscope className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
            <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
              No services configured
            </h2>
            <p className="text-sm text-ink/70 dark:text-cream/70">
              Add medical services and link them to clinic departments.
            </p>
          </section>
        ) : (
          <Reorder.Group
            axis="y"
            values={services}
            onReorder={handleReorderServices}
            className="space-y-3"
          >
            {services.map((srv) => (
              <ServiceReorderCard
                key={srv.id}
                srv={srv}
                deptName={deptMap[srv.departmentId] ?? 'Unassigned Department'}
                onEdit={openEditService}
                onDelete={setDeleteServiceTarget}
                onDragComplete={() => void handlePersistServicesOrder()}
              />
            ))}
          </Reorder.Group>
        )
      ) : departments.length === 0 ? (
        <section className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <Building2 className="w-10 h-10 mx-auto text-green-deep/60 dark:text-tan/60" />
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            No departments configured
          </h2>
          <p className="text-sm text-ink/70 dark:text-cream/70">
            Create departments to organize doctors and services.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {departments.map((dept) => {
            const linkedCount = services.filter((s) => s.departmentId === dept.id).length;
            return (
              <article
                key={dept.id}
                className="glass-panel rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-medium text-ink/60 dark:text-cream/60">
                        {dept.floorLocation}
                      </span>
                      <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                        {dept.name}
                      </h2>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-green-deep/10 dark:bg-tan/15 text-green-deep dark:text-tan tabular-nums shrink-0">
                      {linkedCount} services
                    </span>
                  </div>
                  <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                    {dept.shortDescription}
                  </p>
                </div>

                <div className="pt-3 border-t border-brown/10 dark:border-tan/12 flex items-center justify-end gap-2">
                  <motion.button
                    type="button"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                    onClick={() => {
                      tap();
                      openEditDept(dept);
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
                      setDeleteDeptTarget(dept);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-brown dark:text-tan hover:bg-brown hover:text-cream transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </motion.button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Service Modal */}
      <AnimatePresence>
        {serviceModalOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!savingService) setServiceModalOpen(false);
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
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="service-modal-title"
                  className="font-display text-2xl font-semibold text-ink dark:text-cream"
                >
                  {serviceForm.id ? 'Edit Medical Service' : 'Add Medical Service'}
                </h2>
                <button
                  type="button"
                  disabled={savingService}
                  onClick={() => setServiceModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {serviceError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
                >
                  {serviceError}
                </div>
              ) : null}

              <form onSubmit={handleSaveService} noValidate className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Service Title *
                  </label>
                  <input
                    type="text"
                    value={serviceForm.name}
                    onChange={(e) => setServiceForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Comprehensive Preventive Health Check"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Linked Department *
                    </label>
                    <select
                      value={serviceForm.departmentId}
                      onChange={(e) =>
                        setServiceForm((prev) => ({ ...prev, departmentId: e.target.value }))
                      }
                      className={inputClass}
                    >
                      <option value="">Select department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Duration (minutes) *
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={480}
                      value={serviceForm.durationMinutes}
                      onChange={(e) =>
                        setServiceForm((prev) => ({
                          ...prev,
                          durationMinutes: Number(e.target.value) || 30,
                        }))
                      }
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Consultation Fee (₹, optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      placeholder="Leave blank if variable"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Photo URL or Seed
                    </label>
                    <input
                      type="text"
                      value={serviceForm.photoSeed}
                      onChange={(e) =>
                        setServiceForm((prev) => ({ ...prev, photoSeed: e.target.value }))
                      }
                      placeholder="service-clinic-care"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    value={serviceForm.description}
                    onChange={(e) =>
                      setServiceForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Treatment Information (expandable details)
                  </label>
                  <textarea
                    rows={3}
                    value={serviceForm.treatmentInfo}
                    onChange={(e) =>
                      setServiceForm((prev) => ({ ...prev, treatmentInfo: e.target.value }))
                    }
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="button"
                      disabled={savingService}
                      whileTap={savingService || prefersReducedMotion ? undefined : { scale: 0.96 }}
                      onClick={() => {
                        tap();
                        setServiceModalOpen(false);
                      }}
                      className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream"
                    >
                      Cancel
                    </motion.button>
                  </Ripple>
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="submit"
                      disabled={savingService}
                      whileTap={savingService || prefersReducedMotion ? undefined : { scale: 0.96 }}
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm disabled:opacity-60"
                    >
                      {savingService ? 'Saving...' : 'Save Service'}
                    </motion.button>
                  </Ripple>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Department Modal */}
      <AnimatePresence>
        {deptModalOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dept-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!savingDept) setDeptModalOpen(false);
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
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="dept-modal-title"
                  className="font-display text-2xl font-semibold text-ink dark:text-cream"
                >
                  {deptForm.id ? 'Edit Department' : 'Add Department'}
                </h2>
                <button
                  type="button"
                  disabled={savingDept}
                  onClick={() => setDeptModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {deptError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
                >
                  {deptError}
                </div>
              ) : null}

              <form onSubmit={handleSaveDept} noValidate className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="General Medicine"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Floor / Wing Location *
                    </label>
                    <input
                      type="text"
                      value={deptForm.floorLocation}
                      onChange={(e) =>
                        setDeptForm((prev) => ({ ...prev, floorLocation: e.target.value }))
                      }
                      placeholder="Ground Floor, East Wing"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                      Photo URL or Seed
                    </label>
                    <input
                      type="text"
                      value={deptForm.photoSeed}
                      onChange={(e) =>
                        setDeptForm((prev) => ({ ...prev, photoSeed: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Short Description *
                  </label>
                  <textarea
                    rows={2}
                    value={deptForm.shortDescription}
                    onChange={(e) =>
                      setDeptForm((prev) => ({ ...prev, shortDescription: e.target.value }))
                    }
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
                    Detailed Overview
                  </label>
                  <textarea
                    rows={3}
                    value={deptForm.overview}
                    onChange={(e) =>
                      setDeptForm((prev) => ({ ...prev, overview: e.target.value }))
                    }
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="button"
                      disabled={savingDept}
                      whileTap={savingDept || prefersReducedMotion ? undefined : { scale: 0.96 }}
                      onClick={() => {
                        tap();
                        setDeptModalOpen(false);
                      }}
                      className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream"
                    >
                      Cancel
                    </motion.button>
                  </Ripple>
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="submit"
                      disabled={savingDept}
                      whileTap={savingDept || prefersReducedMotion ? undefined : { scale: 0.96 }}
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm disabled:opacity-60"
                    >
                      {savingDept ? 'Saving...' : 'Save Department'}
                    </motion.button>
                  </Ripple>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteServiceTarget)}
        title="Delete Medical Service"
        description={
          deleteServiceTarget
            ? `Remove "${deleteServiceTarget.name}" from the medical services catalog?`
            : ''
        }
        confirmLabel="Delete Service"
        isLoading={deleting}
        onConfirm={handleConfirmDeleteService}
        onCancel={() => setDeleteServiceTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteDeptTarget)}
        title="Delete Department"
        description={
          deleteDeptTarget
            ? `Delete the "${deleteDeptTarget.name}" department? Any linked services or doctors should be reassigned afterward.`
            : ''
        }
        confirmLabel="Delete Department"
        isLoading={deleting}
        onConfirm={handleConfirmDeleteDept}
        onCancel={() => setDeleteDeptTarget(null)}
      />
    </div>
  );
}
