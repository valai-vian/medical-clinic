import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { LeafCorner, LeafDivider } from '../components/Leaf';
import { useT } from '../i18n';
import type { TranslationDictionary } from '../i18n/en';
import { Reveal, Stagger, StaggerItem } from '../motion';
import {
  getBlogPostById,
  getDepartments,
  getDoctorById,
  getDoctors,
  getServices,
} from '../services/storage';
import { useDocumentTitle } from '../utils/useDocumentTitle';

type RouteCopyKey = keyof TranslationDictionary['routes'];

interface StubPageProps {
  routeKey: RouteCopyKey;
}

export function StubPage({ routeKey }: StubPageProps) {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [resolvedDetailTitle, setResolvedDetailTitle] = useState<string | null>(null);
  const [notFoundRecord, setNotFoundRecord] = useState(false);
  const [counts, setCounts] = useState<{
    departments: number;
    doctors: number;
    services: number;
  } | null>(null);

  const routeCopy = t.routes[routeKey];

  useEffect(() => {
    let active = true;
    setResolvedDetailTitle(null);
    setNotFoundRecord(false);

    async function loadSummary() {
      try {
        if (routeKey === 'doctorDetail' && id) {
          const doctor = await getDoctorById(id);
          if (!active) return;
          if (doctor) {
            setResolvedDetailTitle(doctor.name);
          } else {
            setNotFoundRecord(true);
          }
          return;
        }

        if (routeKey === 'blogDetail' && id) {
          const post = await getBlogPostById(id);
          if (!active) return;
          if (post) {
            setResolvedDetailTitle(post.title);
          } else {
            setNotFoundRecord(true);
          }
          return;
        }

        if (routeKey === 'home') {
          const [departments, doctors, services] = await Promise.all([
            getDepartments(),
            getDoctors(),
            getServices(),
          ]);
          if (!active) return;
          setCounts({
            departments: departments.length,
            doctors: doctors.length,
            services: services.length,
          });
        }
      } catch (err) {
        console.error('Failed to read stub metadata from storage:', err);
      }
    }

    void loadSummary();

    return () => {
      active = false;
    };
  }, [routeKey, id]);

  const displayTitle = resolvedDetailTitle ?? routeCopy.title;
  useDocumentTitle(displayTitle);
  const missingRecordText =
    notFoundRecord && routeKey === 'doctorDetail'
      ? t.routes.doctorDetail.missingId
      : notFoundRecord && routeKey === 'blogDetail'
        ? t.routes.blogDetail.missingId
        : null;

  return (
    <Reveal>
      <section className="relative overflow-hidden glass-panel rounded-3xl p-8 sm:p-12">
        <LeafCorner className="pointer-events-none absolute -top-2 -right-2 w-32 h-32 text-green-leaf/35 dark:text-tan/20" />

        <Stagger className="relative z-10 max-w-2xl">
          <StaggerItem>
            <p className="text-xs font-medium text-green-deep dark:text-tan tracking-wide mb-3 tabular-nums">
              {location.pathname}
            </p>
          </StaggerItem>

          <StaggerItem>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink dark:text-cream mb-4">
              {displayTitle}
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="text-base text-ink/80 dark:text-cream/80 leading-relaxed mb-6">
              {missingRecordText ?? routeCopy.subtitle}
            </p>
          </StaggerItem>

          <StaggerItem>
            <LeafDivider className="w-40 h-6 text-green-deep/60 dark:text-tan/60 mb-6" />
          </StaggerItem>

          <StaggerItem>
            <p className="text-sm text-ink/65 dark:text-cream/65 mb-6">
              {t.controls.routePreviewNote}
            </p>
          </StaggerItem>

          {routeKey === 'home' && counts ? (
            <StaggerItem>
              <div className="flex flex-wrap items-center gap-4 text-xs text-ink/75 dark:text-cream/75 mb-8 tabular-nums">
                <span>{t.controls.sampleDataReady}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {counts.departments} {t.controls.departmentsCountLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {counts.doctors} {t.controls.doctorsCountLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {counts.services} {t.controls.servicesCountLabel}
                </span>
              </div>
            </StaggerItem>
          ) : null}

          <StaggerItem>
            <div className="flex flex-wrap items-center gap-4">
              {routeKey !== 'home' ? (
                <Link to="/" className="tan-pill-btn text-sm">
                  {t.controls.backHome}
                </Link>
              ) : (
                <Link to="/book" className="tan-pill-btn text-sm">
                  {t.nav.book}
                </Link>
              )}
            </div>
          </StaggerItem>
        </Stagger>
      </section>
    </Reveal>
  );
}
