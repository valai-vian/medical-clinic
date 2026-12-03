import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Baby,
  Bone,
  ChevronDown,
  Clock,
  HeartHandshake,
  HeartPulse,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Ripple, TiltCard, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, Reveal } from '../motion';
import { getDepartments, getServices } from '../services/storage';
import type { Department, ServiceItem } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

const DEPARTMENT_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'dept-general-medicine': Stethoscope,
  'dept-pediatrics': Baby,
  'dept-womens-health': HeartHandshake,
  'dept-cardiology': HeartPulse,
  'dept-dermatology': Sun,
  'dept-orthopedics': Bone,
};

function ServicesSkeletonGrid() {
  return (
    <div
      aria-label="Loading services"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl overflow-hidden bg-white/75 dark:bg-[#221c16] border border-brown/10 dark:border-tan/12 shadow-earthy animate-pulse"
        >
          <div className="h-48 bg-brown/12 dark:bg-tan/10" />
          <div className="p-6 space-y-3">
            <div className="h-3.5 w-32 rounded-full bg-brown/12 dark:bg-tan/15" />
            <div className="h-6 w-3/4 rounded-full bg-brown/15 dark:bg-tan/20" />
            <div className="h-4 w-full rounded-full bg-brown/10 dark:bg-tan/10" />
            <div className="h-4 w-2/3 rounded-full bg-brown/10 dark:bg-tan/10" />
            <div className="pt-4 flex items-center justify-between gap-3">
              <div className="h-5 w-20 rounded-full bg-brown/12 dark:bg-tan/15" />
              <div className="h-9 w-32 rounded-full bg-tan/50 dark:bg-tan/25" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ServicesPage() {
  const t = useT();
  useDocumentTitle(t.servicesPage.title);
  const prefersReducedMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const deptParam = searchParams.get('dept') ?? 'all';

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>(deptParam);
  const [hasFeeOnly, setHasFeeOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedDepartment(deptParam || 'all');
  }, [deptParam]);

  // Debounce search query by 250ms
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    async function loadServicesData() {
      setIsLoading(true);
      try {
        const [srvList, deptList] = await Promise.all([getServices(), getDepartments()]);
        if (!active) return;
        setServices(Array.isArray(srvList) ? srvList : []);
        setDepartments(Array.isArray(deptList) ? deptList : []);
      } catch (error) {
        console.error('Failed to load services:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadServicesData();
    return () => {
      active = false;
    };
  }, []);

  const departmentMap = useMemo(() => {
    const map: Record<string, Department> = {};
    for (const dept of departments) {
      map[dept.id] = dept;
    }
    return map;
  }, [departments]);

  const handleSelectDepartment = (deptId: string) => {
    setSelectedDepartment(deptId);
    const next = new URLSearchParams(searchParams);
    if (deptId === 'all') {
      next.delete('dept');
    } else {
      next.set('dept', deptId);
    }
    setSearchParams(next, { replace: true });
  };

  const toggleExpanded = (serviceId: string) => {
    tap();
    setExpandedIds((prev) => ({
      ...prev,
      [serviceId]: !prev[serviceId],
    }));
  };

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesDept =
        selectedDepartment === 'all' || service.departmentId === selectedDepartment;
      const matchesFee =
        !hasFeeOnly || (typeof service.fee === 'number' && service.fee > 0);
      const matchesQuery =
        debouncedSearch === '' ||
        service.name.toLowerCase().includes(debouncedSearch) ||
        service.description.toLowerCase().includes(debouncedSearch);

      return matchesDept && matchesFee && matchesQuery;
    });
  }, [services, selectedDepartment, hasFeeOnly, debouncedSearch]);

  const hasActiveFilters =
    searchInput.trim() !== '' || selectedDepartment !== 'all' || hasFeeOnly;

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setHasFeeOnly(false);
    handleSelectDepartment('all');
  };

  const chipSpringTransition = prefersReducedMotion
    ? { duration: 0.08 }
    : { type: 'spring' as const, stiffness: 420, damping: 32 };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Page Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.servicesPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.servicesPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.servicesPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Department Tabs + Search & Filters */}
      <Reveal delay={0.05}>
        <section
          aria-label="Filter medical services"
          className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5"
        >
          {/* Category Tabs with animated layoutId pill & press feedback */}
          <div
            role="tablist"
            aria-label={t.servicesPage.departmentFilterLabel}
            className="flex flex-wrap items-center gap-2"
          >
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                role="tab"
                aria-selected={selectedDepartment === 'all'}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => {
                  tap();
                  handleSelectDepartment('all');
                }}
                className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                  selectedDepartment === 'all'
                    ? 'text-cream'
                    : 'bg-white/70 dark:bg-[#1e1813] text-ink/80 dark:text-cream/80 border border-brown/15 dark:border-tan/20 hover:bg-tan/25 dark:hover:bg-tan/15'
                }`}
              >
                {selectedDepartment === 'all' ? (
                  <motion.span
                    layoutId="services-category-pill"
                    transition={chipSpringTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-green-deep shadow-sm"
                  />
                ) : null}
                <span className="relative z-10">{t.servicesPage.allCategoriesTab}</span>
              </motion.button>
            </Ripple>

            {departments.map((dept) => {
              const active = selectedDepartment === dept.id;
              return (
                <Ripple key={dept.id} className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    onClick={() => {
                      tap();
                      handleSelectDepartment(dept.id);
                    }}
                    className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                      active
                        ? 'text-cream'
                        : 'bg-white/70 dark:bg-[#1e1813] text-ink/80 dark:text-cream/80 border border-brown/15 dark:border-tan/20 hover:bg-tan/25 dark:hover:bg-tan/15'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="services-category-pill"
                        transition={chipSpringTransition}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-green-deep shadow-sm"
                      />
                    ) : null}
                    <span className="relative z-10">{dept.name}</span>
                  </motion.button>
                </Ripple>
              );
            })}
          </div>

          {/* Search, Department Select & Has Fee Filter */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
            <div className="md:col-span-5">
              <label htmlFor="service-search" className="sr-only">
                {t.servicesPage.searchPlaceholder}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-ink/50 dark:text-cream/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="service-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t.servicesPage.searchPlaceholder}
                  className="w-full pl-10 pr-10 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
                />
                {searchInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setDebouncedSearch('');
                    }}
                    aria-label={t.servicesPage.clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10 dark:hover:bg-tan/15"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="md:col-span-4">
              <label htmlFor="service-dept-select" className="sr-only">
                {t.servicesPage.departmentFilterLabel}
              </label>
              <select
                id="service-dept-select"
                value={selectedDepartment}
                onChange={(e) => handleSelectDepartment(e.target.value)}
                className="w-full px-4 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream focus:outline-none focus:border-green-deep dark:focus:border-tan"
              >
                <option value="all">{t.servicesPage.allDepartments}</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 flex md:justify-end">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium bg-white/75 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream">
                <input
                  type="checkbox"
                  checked={hasFeeOnly}
                  onChange={(e) => setHasFeeOnly(e.target.checked)}
                  className="w-4 h-4 rounded accent-green-deep"
                />
                <span>{t.servicesPage.hasFeeFilterLabel}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink/70 dark:text-cream/70">
            <div className="inline-flex items-center gap-2 tabular-nums">
              <SlidersHorizontal className="w-3.5 h-3.5 text-green-deep dark:text-tan" />
              <span>
                {filteredServices.length}{' '}
                {filteredServices.length === 1
                  ? t.servicesPage.resultsSingular
                  : t.servicesPage.resultsPlural}
              </span>
            </div>

            {hasActiveFilters ? (
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={handleResetFilters}
                className="font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4"
              >
                {t.servicesPage.resetFilters}
              </motion.button>
            ) : null}
          </div>
        </section>
      </Reveal>

      {/* Services Grid, Skeleton, or Empty State */}
      {isLoading ? (
        <ServicesSkeletonGrid />
      ) : filteredServices.length === 0 ? (
        <section className="glass-panel rounded-3xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
          <div className="mx-auto mb-4 w-16 h-16 rounded-3xl bg-green-deep/10 dark:bg-tan/10 text-green-deep dark:text-tan flex items-center justify-center">
            <LeafSprig className="w-11 h-11" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-2">
            {t.servicesPage.emptyTitle}
          </h2>
          <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-md mx-auto mb-6 leading-relaxed">
            {t.servicesPage.emptyDescription}
          </p>
          <Ripple className="inline-flex rounded-full">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              onClick={() => {
                tap();
                handleResetFilters();
              }}
              className="tan-pill-btn text-sm"
            >
              {t.servicesPage.resetFilters}
            </motion.button>
          </Ripple>
        </section>
      ) : (
        <motion.div
          layout={prefersReducedMotion ? false : 'position'}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start"
        >
          <AnimatePresence mode="popLayout">
            {filteredServices.map((service) => {
              const dept = departmentMap[service.departmentId];
              const DeptIcon = DEPARTMENT_ICONS[service.departmentId] ?? Activity;
              const isExpanded = Boolean(expandedIds[service.id]);
              const hasFee = typeof service.fee === 'number' && service.fee > 0;

              return (
                <motion.article
                  key={service.id}
                  layout={prefersReducedMotion ? false : 'position'}
                  initial={{
                    opacity: 0,
                    scale: prefersReducedMotion ? 1 : 0.97,
                    y: prefersReducedMotion ? 0 : 10,
                  }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: prefersReducedMotion ? 1 : 0.97,
                  }}
                  transition={{
                    duration: prefersReducedMotion ? 0.12 : MOTION_DURATION.fast,
                    ease: MOTION_EASE,
                  }}
                >
                  <TiltCard className="rounded-3xl">
                    <div
                      data-cursor-label="Book"
                      className="clinic-card rounded-3xl overflow-hidden bg-white/85 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy flex flex-col"
                    >
                      <Ripple className="flex-1 flex flex-col rounded-3xl">
                        {/* Fixed-height image prevents CLS */}
                        <div className="relative h-48 w-full overflow-hidden shrink-0">
                          <ClinicImage
                            seed={service.photoSeed}
                            alt={service.name}
                            className="w-full h-full"
                          />
                          <div className="clinic-card-badge absolute bottom-3 left-4 w-10 h-10 rounded-full bg-cream/95 dark:bg-[#221c16]/95 text-green-deep dark:text-tan flex items-center justify-center shadow-md">
                            <DeptIcon className="w-5 h-5" />
                          </div>
                        </div>

                        <div className="p-6 flex-1 flex flex-col gap-4">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink/65 dark:text-cream/65 mb-1.5">
                              <span>{dept?.name ?? ''}</span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3.5 h-3.5" />
                                {service.durationMinutes} {t.servicesPage.minutesSuffix}
                              </span>
                            </div>

                            <h2 className="font-display text-xl font-semibold text-ink dark:text-cream mb-2">
                              {service.name}
                            </h2>

                            <p className="text-sm text-ink/80 dark:text-cream/80 leading-relaxed">
                              {service.description}
                            </p>
                          </div>

                          {/* Expandable Treatment Information */}
                          <div className="border-t border-brown/10 dark:border-tan/12 pt-3">
                            <button
                              type="button"
                              onClick={() => toggleExpanded(service.id)}
                              aria-expanded={isExpanded}
                              className="w-full flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-green-deep dark:text-tan py-1 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
                            >
                              <span>{t.servicesPage.treatmentInfoToggle}</span>
                              <motion.span
                                animate={{ rotate: isExpanded ? 180 : 0 }}
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0.08 }
                                    : { type: 'spring', stiffness: 320, damping: 24 }
                                }
                                className="inline-flex shrink-0"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </motion.span>
                            </button>

                            {isExpanded ? (
                              <motion.div
                                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: prefersReducedMotion ? 0.1 : 0.2,
                                  ease: MOTION_EASE,
                                }}
                                className="pt-2 text-xs sm:text-sm text-ink/75 dark:text-cream/75 leading-relaxed space-y-1.5"
                              >
                                <p>{service.treatmentInfo}</p>
                                <p className="text-xs text-ink/60 dark:text-cream/60 tabular-nums">
                                  {t.servicesPage.durationPrefix}: {service.durationMinutes}{' '}
                                  {t.servicesPage.minutesSuffix}
                                </p>
                              </motion.div>
                            ) : null}
                          </div>

                          {/* Fee (only if set) + Book button */}
                          <div className="pt-3 border-t border-brown/10 dark:border-tan/12 flex items-center justify-between gap-3">
                            {hasFee ? (
                              <div className="tabular-nums">
                                <span className="block text-[11px] text-ink/60 dark:text-cream/60">
                                  {t.servicesPage.feeLabel}
                                </span>
                                <span className="font-semibold text-base text-ink dark:text-cream">
                                  ₹{service.fee}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-ink/60 dark:text-cream/60 tabular-nums">
                                {service.durationMinutes} {t.servicesPage.minutesSuffix}
                              </span>
                            )}

                            <Ripple className="inline-flex rounded-full">
                              <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                                <Link
                                  to={`/book?service=${service.id}&dept=${service.departmentId}`}
                                  onClick={() => tap()}
                                  className="tan-pill-btn text-xs sm:text-sm py-2 px-4"
                                >
                                  {t.servicesPage.bookButton}
                                </Link>
                              </motion.div>
                            </Ripple>
                          </div>
                        </div>
                      </Ripple>
                    </div>
                  </TiltCard>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
