import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Baby,
  Bone,
  HeartHandshake,
  HeartPulse,
  MapPin,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useT } from '../i18n';
import { Ripple, TiltCard, tap } from '../interactions';
import { Reveal, Stagger, StaggerItem } from '../motion';
import { getDepartments, getDoctors, getServices } from '../services/storage';
import type { Department, Doctor, ServiceItem } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

const DEPARTMENT_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'dept-general-medicine': Stethoscope,
  'dept-pediatrics': Baby,
  'dept-womens-health': HeartHandshake,
  'dept-cardiology': HeartPulse,
  'dept-dermatology': Sun,
  'dept-orthopedics': Bone,
};

function DepartmentsSkeletonGrid() {
  return (
    <div
      aria-label="Loading departments"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl bg-white/75 dark:bg-[#221c16] border border-brown/10 dark:border-tan/12 p-7 shadow-earthy animate-pulse space-y-4"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-brown/15 dark:bg-tan/20 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-2/3 rounded-full bg-brown/15 dark:bg-tan/20" />
              <div className="h-3.5 w-36 rounded-full bg-brown/10 dark:bg-tan/10" />
            </div>
          </div>
          <div className="h-12 w-full rounded-2xl bg-brown/10 dark:bg-tan/10" />
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="h-20 rounded-2xl bg-brown/10 dark:bg-tan/10" />
            <div className="h-20 rounded-2xl bg-brown/10 dark:bg-tan/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DepartmentsPage() {
  const t = useT();
  useDocumentTitle(t.departmentsPage.title);
  const prefersReducedMotion = useReducedMotion();
  const [searchParams] = useSearchParams();
  const highlightedDeptId = searchParams.get('dept') ?? '';

  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDepartmentsData() {
      setIsLoading(true);
      try {
        const [deptList, docList, srvList] = await Promise.all([
          getDepartments(),
          getDoctors(),
          getServices(),
        ]);
        if (!active) return;
        setDepartments(Array.isArray(deptList) ? deptList : []);
        setDoctors(Array.isArray(docList) ? docList : []);
        setServices(Array.isArray(srvList) ? srvList : []);
      } catch (error) {
        console.error('Failed to load departments:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadDepartmentsData();
    return () => {
      active = false;
    };
  }, []);

  const doctorsByDept = useMemo(() => {
    const grouped: Record<string, Doctor[]> = {};
    for (const doc of doctors) {
      if (!grouped[doc.departmentId]) {
        grouped[doc.departmentId] = [];
      }
      grouped[doc.departmentId].push(doc);
    }
    return grouped;
  }, [doctors]);

  const servicesByDept = useMemo(() => {
    const grouped: Record<string, ServiceItem[]> = {};
    for (const srv of services) {
      if (!grouped[srv.departmentId]) {
        grouped[srv.departmentId] = [];
      }
      grouped[srv.departmentId].push(srv);
    }
    return grouped;
  }, [services]);

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Page Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.departmentsPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.departmentsPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.departmentsPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Department Cards */}
      {isLoading ? (
        <DepartmentsSkeletonGrid />
      ) : (
        <Stagger className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {departments.map((dept) => {
            const Icon = DEPARTMENT_ICONS[dept.id] ?? Stethoscope;
            const deptDoctors = doctorsByDept[dept.id] ?? [];
            const deptServices = servicesByDept[dept.id] ?? [];
            const isHighlighted = highlightedDeptId === dept.id;

            return (
              <StaggerItem key={dept.id}>
                <TiltCard className="h-full rounded-3xl">
                  <article
                    data-cursor-label="View"
                    className={`clinic-card h-full rounded-3xl overflow-hidden bg-white/85 dark:bg-[#221c16] shadow-earthy border ${
                      isHighlighted
                        ? 'border-green-deep dark:border-tan ring-2 ring-green-deep/20 dark:ring-tan/25'
                        : 'border-brown/12 dark:border-tan/15'
                    }`}
                  >
                    <Ripple className="h-full rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                      <div className="space-y-5">
                        {/* Icon, Title & Floor Location */}
                        <div className="flex items-start gap-4">
                          <div className="clinic-card-badge w-12 h-12 rounded-full bg-green-deep text-cream dark:bg-tan dark:text-brown-dark flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
                              {dept.name}
                            </h2>
                            <p className="inline-flex items-center gap-1.5 text-xs text-ink/65 dark:text-cream/65 mt-1">
                              <MapPin className="w-3.5 h-3.5 text-green-deep dark:text-tan shrink-0" />
                              <span>{dept.floorLocation}</span>
                            </p>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-sm sm:text-base text-ink/80 dark:text-cream/80 leading-relaxed">
                          {dept.overview || dept.shortDescription}
                        </p>

                        {/* Lists of Doctors and Services */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-brown/10 dark:border-tan/12">
                          <div>
                            <h3 className="text-xs font-semibold text-green-deep dark:text-tan tracking-wide mb-2.5">
                              {t.departmentsPage.doctorsHeading}
                            </h3>
                            {deptDoctors.length === 0 ? (
                              <p className="text-xs text-ink/60 dark:text-cream/60">
                                {t.departmentsPage.noDoctors}
                              </p>
                            ) : (
                              <ul className="space-y-2 text-sm">
                                {deptDoctors.map((doc) => (
                                  <li key={doc.id}>
                                    <Link
                                      to={`/doctors/${doc.id}`}
                                      className="font-medium text-ink dark:text-cream hover:text-green-deep dark:hover:text-tan transition-colors block focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm"
                                    >
                                      {doc.name}
                                    </Link>
                                    <span className="text-xs text-ink/65 dark:text-cream/65 block">
                                      {doc.specialization}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div>
                            <h3 className="text-xs font-semibold text-green-deep dark:text-tan tracking-wide mb-2.5">
                              {t.departmentsPage.servicesHeading}
                            </h3>
                            {deptServices.length === 0 ? (
                              <p className="text-xs text-ink/60 dark:text-cream/60">
                                {t.departmentsPage.noServices}
                              </p>
                            ) : (
                              <ul className="space-y-2 text-sm">
                                {deptServices.map((srv) => (
                                  <li key={srv.id}>
                                    <span className="font-medium text-ink dark:text-cream block">
                                      {srv.name}
                                    </span>
                                    <span className="text-xs text-ink/65 dark:text-cream/65 tabular-nums block">
                                      {srv.durationMinutes} {t.departmentsPage.minutesSuffix}
                                      {typeof srv.fee === 'number' ? ` · ₹${srv.fee}` : ''}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Filtered Links */}
                      <div className="pt-4 border-t border-brown/10 dark:border-tan/12 flex flex-wrap items-center justify-between gap-3">
                        <Ripple className="inline-flex rounded-full">
                          <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                            <Link
                              to={`/doctors?dept=${dept.id}`}
                              onClick={() => tap()}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-green-deep/25 dark:border-tan/30 text-green-deep dark:text-tan hover:bg-green-deep/8 dark:hover:bg-tan/15 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                            >
                              <span>{t.departmentsPage.viewDoctorsLink}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </motion.div>
                        </Ripple>

                        <Ripple className="inline-flex rounded-full">
                          <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                            <Link
                              to={`/services?dept=${dept.id}`}
                              onClick={() => tap()}
                              className="tan-pill-btn text-xs sm:text-sm py-2 px-4"
                            >
                              <span>{t.departmentsPage.viewServicesLink}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </motion.div>
                        </Ripple>
                      </div>
                    </Ripple>
                  </article>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
