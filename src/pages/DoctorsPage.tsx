import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Ripple, TiltCard, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, Reveal } from '../motion';
import { getDepartments, getDoctors } from '../services/storage';
import type { AvailabilityStatus, Department, Doctor, Weekday } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

type SortOrder = 'default' | 'exp-desc' | 'exp-asc';
type AvailabilityFilter = 'all' | AvailabilityStatus;

const WEEKDAYS_ORDER: Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

function AvailabilityBadge({
  status,
  label,
}: {
  status: AvailabilityStatus;
  label: string;
}) {
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-deep dark:text-green-leaf">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'by-appointment') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brown dark:text-tan">
        <CalendarClock className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/60 dark:text-cream/60">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

function summarizeConsultationTimings(
  timings: Record<Weekday, string>,
  closedLabel: string,
  weekdayLabels: Record<Weekday, string>,
): string {
  const openDays = WEEKDAYS_ORDER.filter((day) => {
    const val = (timings[day] ?? '').trim().toLowerCase();
    return val !== '' && val !== 'closed';
  });

  if (openDays.length === 0) {
    return closedLabel;
  }

  const firstDay = weekdayLabels[openDays[0]].slice(0, 3);
  const lastDay = weekdayLabels[openDays[openDays.length - 1]].slice(0, 3);
  const sampleSlot = timings[openDays[0]];

  if (openDays.length === 1) {
    return `${firstDay}: ${sampleSlot}`;
  }
  return `${firstDay} – ${lastDay} · ${sampleSlot}`;
}

function DoctorsSkeletonGrid() {
  return (
    <div
      aria-label="Loading physicians"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl overflow-hidden bg-white/70 dark:bg-[#221c16] border border-brown/10 dark:border-tan/12 shadow-earthy animate-pulse"
        >
          <div className="h-56 bg-brown/12 dark:bg-tan/10" />
          <div className="p-6 space-y-3">
            <div className="h-3.5 w-24 rounded-full bg-brown/12 dark:bg-tan/15" />
            <div className="h-6 w-2/3 rounded-full bg-brown/15 dark:bg-tan/15" />
            <div className="h-4 w-1/2 rounded-full bg-brown/10 dark:bg-tan/10" />
            <div className="h-4 w-5/6 rounded-full bg-brown/10 dark:bg-tan/10" />
            <div className="pt-4 flex items-center justify-between gap-3">
              <div className="h-9 w-28 rounded-full bg-brown/12 dark:bg-tan/15" />
              <div className="h-9 w-24 rounded-full bg-tan/50 dark:bg-tan/25" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DoctorsPage() {
  const t = useT();
  useDocumentTitle(t.doctorsPage.title);
  const prefersReducedMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const deptParam = searchParams.get('dept') ?? 'all';

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>(deptParam);
  const [selectedAvailability, setSelectedAvailability] = useState<AvailabilityFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');

  useEffect(() => {
    setSelectedDepartment(deptParam || 'all');
  }, [deptParam]);

  useEffect(() => {
    let active = true;

    async function loadDoctorsData() {
      setIsLoading(true);
      try {
        const [docList, deptList] = await Promise.all([getDoctors(), getDepartments()]);
        if (!active) return;
        setDoctors(Array.isArray(docList) ? docList : []);
        setDepartments(Array.isArray(deptList) ? deptList : []);
      } catch (error) {
        console.error('Failed to load doctors list:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadDoctorsData();
    return () => {
      active = false;
    };
  }, []);

  const departmentMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const dept of departments) {
      map[dept.id] = dept.name;
    }
    return map;
  }, [departments]);

  const filteredDoctors = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matched = doctors.filter((doc) => {
      const matchesName =
        normalizedQuery === '' || doc.name.toLowerCase().includes(normalizedQuery);
      const matchesDepartment =
        selectedDepartment === 'all' || doc.departmentId === selectedDepartment;
      const matchesAvailability =
        selectedAvailability === 'all' || doc.availabilityStatus === selectedAvailability;
      return matchesName && matchesDepartment && matchesAvailability;
    });

    if (sortOrder === 'exp-desc') {
      return [...matched].sort((a, b) => b.yearsExperience - a.yearsExperience);
    }
    if (sortOrder === 'exp-asc') {
      return [...matched].sort((a, b) => a.yearsExperience - b.yearsExperience);
    }
    return matched;
  }, [doctors, searchQuery, selectedDepartment, selectedAvailability, sortOrder]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedDepartment !== 'all' ||
    selectedAvailability !== 'all' ||
    sortOrder !== 'default';

  const handleDepartmentChange = (deptId: string) => {
    setSelectedDepartment(deptId);
    const next = new URLSearchParams(searchParams);
    if (deptId === 'all') {
      next.delete('dept');
    } else {
      next.set('dept', deptId);
    }
    setSearchParams(next, { replace: true });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('all');
    setSelectedAvailability('all');
    setSortOrder('default');
    const next = new URLSearchParams(searchParams);
    next.delete('dept');
    setSearchParams(next, { replace: true });
  };

  const availabilityChips: Array<{ value: AvailabilityFilter; label: string }> = [
    { value: 'all', label: t.doctorsPage.allAvailability },
    { value: 'available', label: t.doctorsPage.availability.available },
    { value: 'by-appointment', label: t.doctorsPage.availability['by-appointment'] },
    { value: 'on-leave', label: t.doctorsPage.availability['on-leave'] },
  ];

  const chipSpringTransition = prefersReducedMotion
    ? { duration: 0.08 }
    : { type: 'spring' as const, stiffness: 420, damping: 32 };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Page Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.doctorsPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.doctorsPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.doctorsPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Search, Filter & Sort Controls */}
      <Reveal delay={0.05}>
        <section
          aria-label="Filter physicians"
          className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4"
        >
          {/* Animated Department Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                aria-pressed={selectedDepartment === 'all'}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => {
                  tap();
                  handleDepartmentChange('all');
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                  selectedDepartment === 'all'
                    ? 'text-cream'
                    : 'bg-white/70 dark:bg-[#1e1813] text-ink/80 dark:text-cream/80 border border-brown/15 dark:border-tan/20 hover:bg-tan/25 dark:hover:bg-tan/15'
                }`}
              >
                {selectedDepartment === 'all' ? (
                  <motion.span
                    layoutId="doctors-dept-pill"
                    transition={chipSpringTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-green-deep shadow-sm"
                  />
                ) : null}
                <span className="relative z-10">{t.doctorsPage.allDepartments}</span>
              </motion.button>
            </Ripple>

            {departments.map((dept) => {
              const active = selectedDepartment === dept.id;
              return (
                <Ripple key={dept.id} className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    aria-pressed={active}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    onClick={() => {
                      tap();
                      handleDepartmentChange(dept.id);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                      active
                        ? 'text-cream'
                        : 'bg-white/70 dark:bg-[#1e1813] text-ink/80 dark:text-cream/80 border border-brown/15 dark:border-tan/20 hover:bg-tan/25 dark:hover:bg-tan/15'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="doctors-dept-pill"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            {/* Search by name */}
            <div className="lg:col-span-4">
              <label htmlFor="doctor-search" className="sr-only">
                {t.doctorsPage.searchPlaceholder}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-ink/50 dark:text-cream/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="doctor-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.doctorsPage.searchPlaceholder}
                  className="w-full pl-10 pr-10 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.doctorsPage.clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10 dark:hover:bg-tan/15"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Department filter */}
            <div className="lg:col-span-3">
              <label
                htmlFor="doctor-dept-filter"
                className="block text-xs font-medium text-ink/70 dark:text-cream/70 mb-1.5 pl-1"
              >
                {t.doctorsPage.departmentFilterLabel}
              </label>
              <select
                id="doctor-dept-filter"
                value={selectedDepartment}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full px-4 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream focus:outline-none focus:border-green-deep dark:focus:border-tan"
              >
                <option value="all">{t.doctorsPage.allDepartments}</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Availability filter */}
            <div className="lg:col-span-3">
              <label
                htmlFor="doctor-avail-filter"
                className="block text-xs font-medium text-ink/70 dark:text-cream/70 mb-1.5 pl-1"
              >
                {t.doctorsPage.availabilityFilterLabel}
              </label>
              <select
                id="doctor-avail-filter"
                value={selectedAvailability}
                onChange={(e) => setSelectedAvailability(e.target.value as AvailabilityFilter)}
                className="w-full px-4 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream focus:outline-none focus:border-green-deep dark:focus:border-tan"
              >
                <option value="all">{t.doctorsPage.allAvailability}</option>
                <option value="available">{t.doctorsPage.availability.available}</option>
                <option value="by-appointment">{t.doctorsPage.availability['by-appointment']}</option>
                <option value="on-leave">{t.doctorsPage.availability['on-leave']}</option>
              </select>
            </div>

            {/* Sort by experience */}
            <div className="lg:col-span-2">
              <label
                htmlFor="doctor-sort"
                className="block text-xs font-medium text-ink/70 dark:text-cream/70 mb-1.5 pl-1"
              >
                {t.doctorsPage.sortLabel}
              </label>
              <select
                id="doctor-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="w-full px-4 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream focus:outline-none focus:border-green-deep dark:focus:border-tan"
              >
                <option value="default">{t.doctorsPage.sortDefault}</option>
                <option value="exp-desc">{t.doctorsPage.sortExperienceDesc}</option>
                <option value="exp-asc">{t.doctorsPage.sortExperienceAsc}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-ink/70 dark:text-cream/70">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 tabular-nums">
                <SlidersHorizontal className="w-3.5 h-3.5 text-green-deep dark:text-tan" />
                <span>
                  {filteredDoctors.length}{' '}
                  {filteredDoctors.length === 1
                    ? t.doctorsPage.resultsSingular
                    : t.doctorsPage.resultsPlural}
                </span>
              </div>

              {/* Quick availability chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {availabilityChips.map((chip) => {
                  const active = selectedAvailability === chip.value;
                  return (
                    <Ripple key={chip.value} className="inline-flex rounded-full">
                      <motion.button
                        type="button"
                        aria-pressed={active}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                        onClick={() => {
                          tap();
                          setSelectedAvailability(chip.value);
                        }}
                        className={`relative px-3 py-1 rounded-full text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                          active
                            ? 'text-brown-dark'
                            : 'bg-white/60 dark:bg-[#1e1813] text-ink/75 dark:text-cream/75 border border-brown/12 dark:border-tan/15 hover:bg-tan/25'
                        }`}
                      >
                        {active ? (
                          <motion.span
                            layoutId="doctors-avail-pill"
                            transition={chipSpringTransition}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full bg-tan shadow-xs"
                          />
                        ) : null}
                        <span className="relative z-10">{chip.label}</span>
                      </motion.button>
                    </Ripple>
                  );
                })}
              </div>
            </div>

            {hasActiveFilters ? (
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={handleResetFilters}
                className="font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4"
              >
                {t.doctorsPage.resetFilters}
              </motion.button>
            ) : null}
          </div>
        </section>
      </Reveal>

      {/* Doctors Grid, Skeleton, or Empty State */}
      {isLoading ? (
        <DoctorsSkeletonGrid />
      ) : filteredDoctors.length === 0 ? (
        <section className="glass-panel rounded-3xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
          <div className="mx-auto mb-4 w-16 h-16 rounded-3xl bg-green-deep/10 dark:bg-tan/10 text-green-deep dark:text-tan flex items-center justify-center">
            <LeafSprig className="w-11 h-11" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-2">
            {t.doctorsPage.emptyTitle}
          </h2>
          <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-md mx-auto mb-6 leading-relaxed">
            {t.doctorsPage.emptyDescription}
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
              {t.doctorsPage.resetFilters}
            </motion.button>
          </Ripple>
        </section>
      ) : (
        <motion.div
          layout={!prefersReducedMotion}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredDoctors.map((doctor) => {
              const deptName = departmentMap[doctor.departmentId] ?? '';
              const timingsSummary = summarizeConsultationTimings(
                doctor.consultationTimings,
                t.footer.closedLabel,
                t.footer.weekdays,
              );

              return (
                <motion.article
                  key={doctor.id}
                  layout={prefersReducedMotion ? false : 'position'}
                  initial={{
                    opacity: 0,
                    scale: prefersReducedMotion ? 1 : 0.96,
                    y: prefersReducedMotion ? 0 : 12,
                  }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: prefersReducedMotion ? 1 : 0.96,
                  }}
                  transition={{
                    duration: prefersReducedMotion ? 0.12 : MOTION_DURATION.fast,
                    ease: MOTION_EASE,
                  }}
                  className="h-full"
                >
                  <TiltCard className="h-full rounded-3xl">
                    <div
                      data-cursor-label="View"
                      className="clinic-card h-full rounded-3xl overflow-hidden bg-white/85 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy"
                    >
                      <Ripple className="h-full flex flex-col rounded-3xl">
                        <Link
                          to={`/doctors/${doctor.id}`}
                          className="block h-56 overflow-hidden focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <ClinicImage
                            seed={doctor.photoSeed}
                            alt={doctor.name}
                            className="w-full h-full"
                          />
                        </Link>

                        <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <AvailabilityBadge
                                status={doctor.availabilityStatus}
                                label={t.doctorsPage.availability[doctor.availabilityStatus]}
                              />
                              <span className="text-xs text-ink/60 dark:text-cream/60 tabular-nums">
                                {doctor.yearsExperience} {t.doctorsPage.experienceSuffix}
                              </span>
                            </div>

                            <div>
                              <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
                                <Link
                                  to={`/doctors/${doctor.id}`}
                                  className="hover:text-green-deep dark:hover:text-tan transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm"
                                >
                                  {doctor.name}
                                </Link>
                              </h2>
                              <p className="text-xs font-medium text-brown dark:text-tan mt-0.5">
                                {doctor.qualifications}
                              </p>
                            </div>

                            <p className="text-sm text-ink/80 dark:text-cream/80">
                              {doctor.specialization}
                              {deptName ? ` · ${deptName}` : ''}
                            </p>

                            <div className="pt-1 text-xs text-ink/70 dark:text-cream/70">
                              <span className="block font-semibold text-ink/85 dark:text-cream/85 mb-0.5">
                                {t.doctorsPage.timingsLabel}
                              </span>
                              <span className="tabular-nums">{timingsSummary}</span>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-brown/10 dark:border-tan/12 flex items-center justify-between gap-3">
                            <Ripple className="inline-flex rounded-full">
                              <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                                <Link
                                  to={`/doctors/${doctor.id}`}
                                  onClick={() => tap()}
                                  className="inline-flex items-center justify-center px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-green-deep/25 dark:border-tan/30 text-green-deep dark:text-tan hover:bg-green-deep/8 dark:hover:bg-tan/15 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                                >
                                  {t.doctorsPage.viewProfile}
                                </Link>
                              </motion.div>
                            </Ripple>

                            <Ripple className="inline-flex rounded-full">
                              <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                                <Link
                                  to={`/book?doctor=${doctor.id}`}
                                  data-cursor-label="Book"
                                  onClick={() => tap()}
                                  className="tan-pill-btn text-xs sm:text-sm py-2 px-5"
                                >
                                  {t.doctorsPage.bookButton}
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
