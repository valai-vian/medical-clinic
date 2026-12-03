import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Stethoscope,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafDivider, LeafSprig } from '../components/Leaf';
import { WhatsAppIcon } from '../components/SocialIcons';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useT } from '../i18n';
import { haptics, Magnetic, Ripple, TiltCard, tap } from '../interactions';
import { Reveal, Stagger, StaggerItem } from '../motion';
import {
  getDepartmentById,
  getDoctorById,
  getServicesByDepartment,
} from '../services/storage';
import type {
  AvailabilityStatus,
  Department,
  Doctor,
  ServiceItem,
  Weekday,
} from '../types/clinic';
import {
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  openExternalUrlInNewTab,
} from '../utils/whatsapp';
import { useDocumentTitle } from '../utils/useDocumentTitle';

const WEEKDAYS_ORDER: Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const WEEKDAY_BY_JS_DAY: Weekday[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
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
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-green-leaf">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'by-appointment') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brown dark:text-tan">
        <CalendarClock className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 dark:text-cream/60">
      <Clock className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

function DoctorProfileSkeleton() {
  return (
    <div className="space-y-8 animate-pulse" aria-label="Loading physician profile">
      <div className="h-5 w-40 rounded-full bg-brown/12 dark:bg-tan/15" />
      <div className="glass-panel rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 h-72 sm:h-96 rounded-3xl bg-brown/12 dark:bg-tan/15" />
        <div className="lg:col-span-7 space-y-4 py-2">
          <div className="h-4 w-28 rounded-full bg-brown/12 dark:bg-tan/15" />
          <div className="h-9 w-2/3 rounded-full bg-brown/15 dark:bg-tan/20" />
          <div className="h-4 w-1/2 rounded-full bg-brown/10 dark:bg-tan/10" />
          <div className="h-20 w-full rounded-2xl bg-brown/10 dark:bg-tan/10" />
          <div className="flex gap-3 pt-4">
            <div className="h-11 w-44 rounded-full bg-tan/50 dark:bg-tan/25" />
            <div className="h-11 w-40 rounded-full bg-brown/12 dark:bg-tan/15" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DoctorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const t = useT();
  const { settings } = useClinicSite();
  const prefersReducedMotion = useReducedMotion();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [department, setDepartment] = useState<Department | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setIsLoading(true);
      if (!id) {
        setDoctor(null);
        setDepartment(null);
        setServices([]);
        setIsLoading(false);
        return;
      }

      try {
        const doc = await getDoctorById(id);
        if (!active) return;

        if (!doc) {
          setDoctor(null);
          setDepartment(null);
          setServices([]);
          setIsLoading(false);
          return;
        }

        const [dept, wingServices] = await Promise.all([
          getDepartmentById(doc.departmentId),
          getServicesByDepartment(doc.departmentId),
        ]);

        if (!active) return;
        setDoctor(doc);
        setDepartment(dept);
        setServices(Array.isArray(wingServices) ? wingServices : []);
      } catch (error) {
        console.error('Failed to load doctor profile:', error);
        if (active) {
          setDoctor(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [id]);

  useDocumentTitle(
    isLoading
      ? t.routes.doctorDetail.title
      : doctor
        ? doctor.name
        : t.doctorProfilePage.notFoundTitle,
  );

  if (isLoading) {
    return <DoctorProfileSkeleton />;
  }

  if (!doctor) {
    return (
      <Reveal>
        <section className="glass-panel rounded-3xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
          <div className="mx-auto mb-5 w-20 h-20 rounded-3xl bg-green-deep/10 dark:bg-tan/10 text-green-deep dark:text-tan flex items-center justify-center">
            <LeafSprig className="w-14 h-14" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-3">
            {t.doctorProfilePage.notFoundTitle}
          </h1>
          <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-md mx-auto leading-relaxed mb-6">
            {t.doctorProfilePage.notFoundDescription}
          </p>
          <div className="flex justify-center mb-7">
            <LeafDivider className="w-40 h-6 text-green-deep/50 dark:text-tan/50" />
          </div>
          <Ripple className="inline-flex rounded-full">
            <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
              <Link to="/doctors" onClick={() => tap()} className="tan-pill-btn text-sm">
                {t.doctorProfilePage.browseDoctors}
              </Link>
            </motion.div>
          </Ripple>
        </section>
      </Reveal>
    );
  }

  const todayWeekday = WEEKDAY_BY_JS_DAY[new Date().getDay()] ?? 'monday';
  const whatsappMessage = `${t.doctorProfilePage.whatsappPrefillPrefix} ${doctor.name}.`;

  const handleWhatsAppClick = () => {
    if (!isValidWhatsAppNumber(settings.whatsappNumber)) {
      tap();
      setWhatsappError(t.bookPage.whatsappTab.placeholderError);
      return;
    }
    haptics.tap(15);
    setWhatsappError(null);
    openExternalUrlInNewTab(buildWhatsAppUrl(whatsappMessage, settings.whatsappNumber));
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      <div>
        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.doctorProfilePage.backToDoctors}</span>
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-10">
            <div className="lg:col-span-5">
              <div className="h-72 sm:h-96 lg:h-full min-h-[300px] rounded-3xl overflow-hidden shadow-earthy">
                <ClinicImage
                  seed={doctor.photoSeed}
                  alt={doctor.name}
                  className="w-full h-full"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <AvailabilityBadge
                  status={doctor.availabilityStatus}
                  label={t.doctorsPage.availability[doctor.availabilityStatus]}
                />

                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink dark:text-cream mb-1.5">
                    {doctor.name}
                  </h1>
                  <p className="text-sm sm:text-base font-medium text-brown dark:text-tan">
                    {doctor.qualifications}
                  </p>
                  <p className="text-base text-ink/80 dark:text-cream/80 mt-1">
                    {doctor.specialization}
                  </p>
                </div>

                {/* Key Info Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-brown/12 dark:border-tan/15">
                  <div>
                    <span className="block text-xs text-ink/60 dark:text-cream/60 mb-0.5">
                      {t.doctorProfilePage.experienceLabel}
                    </span>
                    <span className="font-semibold text-base text-ink dark:text-cream tabular-nums">
                      {doctor.yearsExperience} {t.doctorProfilePage.experienceYears}
                    </span>
                  </div>

                  {department ? (
                    <div>
                      <span className="block text-xs text-ink/60 dark:text-cream/60 mb-0.5">
                        {t.doctorProfilePage.departmentLabel}
                      </span>
                      <Link
                        to="/departments"
                        className="font-semibold text-base text-green-deep dark:text-tan hover:underline underline-offset-4"
                      >
                        {department.name}
                      </Link>
                    </div>
                  ) : null}

                  {typeof doctor.fee === 'number' && doctor.fee > 0 ? (
                    <div>
                      <span className="block text-xs text-ink/60 dark:text-cream/60 mb-0.5">
                        {t.doctorProfilePage.feeLabel}
                      </span>
                      <span className="font-semibold text-base text-ink dark:text-cream tabular-nums">
                        ₹{doctor.fee}
                      </span>
                    </div>
                  ) : null}
                </div>

                <div>
                  <h2 className="font-display text-lg font-semibold text-ink dark:text-cream mb-2">
                    {t.doctorProfilePage.bioHeading}
                  </h2>
                  <p className="text-sm sm:text-base text-ink/80 dark:text-cream/80 leading-relaxed">
                    {doctor.bio}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Magnetic>
                    <Ripple className="inline-flex rounded-full">
                      <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                        <Link
                          to={`/book?doctor=${doctor.id}`}
                          onClick={() => tap()}
                          className="tan-pill-btn text-sm sm:text-base px-6 py-3"
                        >
                          {t.doctorProfilePage.bookWithDoctor}
                        </Link>
                      </motion.div>
                    </Ripple>
                  </Magnetic>

                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="button"
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      onClick={handleWhatsAppClick}
                      className="inline-flex items-center gap-2 rounded-full bg-green-deep text-cream hover:bg-green-leaf px-5 py-3 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-tan"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>{t.doctorProfilePage.whatsappCta}</span>
                    </motion.button>
                  </Ripple>
                </div>

                {whatsappError ? (
                  <p role="alert" className="text-xs sm:text-sm font-medium text-brown dark:text-tan">
                    {whatsappError}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Weekday Consultation Schedule & Services Offered */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Consultation Timings by Weekday */}
        <Reveal className="lg:col-span-6">
          <section className="glass-panel rounded-3xl overflow-hidden">
            <div className="p-6 sm:p-7 border-b border-brown/12 dark:border-tan/15">
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
                {t.doctorProfilePage.scheduleHeading}
              </h2>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-brown/10 dark:border-tan/12 text-xs font-semibold text-ink/65 dark:text-cream/65">
                  <th scope="col" className="py-3.5 px-6">
                    {t.doctorProfilePage.dayColumn}
                  </th>
                  <th scope="col" className="py-3.5 px-6 text-right">
                    {t.doctorProfilePage.hoursColumn}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brown/10 dark:divide-tan/10 text-sm">
                {WEEKDAYS_ORDER.map((day) => {
                  const slot = doctor.consultationTimings[day] || t.footer.closedLabel;
                  const isToday = day === todayWeekday;
                  const isClosed = slot.trim().toLowerCase() === 'closed';

                  return (
                    <tr
                      key={day}
                      className={
                        isToday
                          ? 'bg-green-deep/12 dark:bg-tan/16 font-semibold text-green-deep dark:text-tan'
                          : 'text-ink/85 dark:text-cream/85'
                      }
                    >
                      <td className="py-3.5 px-6">
                        <span>{t.footer.weekdays[day]}</span>
                        {isToday ? (
                          <span className="ml-2 text-xs font-semibold text-brown dark:text-tan">
                            · {t.doctorProfilePage.todayMarker}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-6 text-right tabular-nums">
                        {isClosed ? t.footer.closedLabel : slot}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </Reveal>

        {/* Services Offered */}
        <Reveal delay={0.05} className="lg:col-span-6">
          <section className="glass-panel rounded-3xl p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream mb-5">
              {t.doctorProfilePage.servicesHeading}
            </h2>

            {services.length === 0 ? (
              <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                {t.doctorProfilePage.noServices}
              </p>
            ) : (
              <Stagger className="space-y-4">
                {services.map((service) => (
                  <StaggerItem key={service.id}>
                    <TiltCard className="rounded-2xl">
                      <Link
                        to={`/book?service=${service.id}&dept=${service.departmentId}`}
                        data-cursor-label="Book"
                        onClick={() => tap()}
                        className="clinic-card block rounded-2xl overflow-hidden bg-white/75 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                      >
                        <Ripple className="rounded-2xl p-5 flex items-start gap-4">
                          <div className="clinic-card-badge w-10 h-10 rounded-full bg-green-deep/10 dark:bg-tan/15 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
                            <Stethoscope className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                              <h3 className="font-display text-base font-semibold text-ink dark:text-cream">
                                {service.name}
                              </h3>
                              <span className="text-xs font-medium text-ink/65 dark:text-cream/65 tabular-nums">
                                {service.durationMinutes} {t.doctorProfilePage.minutesSuffix}
                                {typeof service.fee === 'number' ? ` · ₹${service.fee}` : ''}
                              </span>
                            </div>
                            <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                              {service.description}
                            </p>
                          </div>
                        </Ripple>
                      </Link>
                    </TiltCard>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>
        </Reveal>
      </div>
    </div>
  );
}
