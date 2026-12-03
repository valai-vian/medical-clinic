import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  HeartPulse,
  Mail,
  MapPin,
  Microscope,
  Phone,
  ShieldCheck,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { ClinicImage } from '../components/ClinicImage';
import { HomeHero } from '../components/HomeHero';
import { WhatsAppIcon } from '../components/SocialIcons';
import { TestimonialsCarousel } from '../components/TestimonialsCarousel';
import { CLINIC_SAMPLE_STATS } from '../config';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useLanguage, useT } from '../i18n';
import { Magnetic, Ripple, Spotlight, TiltCard, tap } from '../interactions';
import { useDocumentTitle } from '../utils/useDocumentTitle';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { Reveal, Stagger, StaggerItem } from '../motion';
import {
  getDepartments,
  getDoctors,
  getGalleryItems,
  getServices,
  getTestimonials,
} from '../services/storage';
import type {
  AvailabilityStatus,
  Department,
  Doctor,
  GalleryItem,
  ServiceItem,
  Testimonial,
  Weekday,
} from '../types/clinic';

const SERVICE_ICONS: ComponentType<{ className?: string }>[] = [
  Stethoscope,
  Activity,
  Baby,
  ShieldCheck,
  HeartPulse,
  Sun,
];

const DEPARTMENT_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'dept-general-medicine': Stethoscope,
  'dept-pediatrics': Baby,
  'dept-womens-health': HeartHandshake,
  'dept-cardiology': HeartPulse,
  'dept-dermatology': Sun,
  'dept-orthopedics': Bone,
};

const WHY_ICONS: ComponentType<{ className?: string }>[] = [
  Clock,
  Microscope,
  HeartHandshake,
  ClipboardCheck,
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

function AvailabilityIndicator({
  status,
  label,
}: {
  status: AvailabilityStatus;
  label: string;
}) {
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-deep dark:text-green-leaf">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'by-appointment') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brown dark:text-tan">
        <CalendarClock className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/60 dark:text-cream/60">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function HomePage() {
  const t = useT();
  const { language } = useLanguage();
  const { settings } = useClinicSite();
  const prefersReducedMotion = useReducedMotion();
  useDocumentTitle(settings.clinicName);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      try {
        const [deptList, docList, srvList, galList, testList] = await Promise.all([
          getDepartments(),
          getDoctors(),
          getServices(),
          getGalleryItems(),
          getTestimonials(),
        ]);

        if (!active) return;
        setDepartments(Array.isArray(deptList) ? deptList : []);
        setDoctors(Array.isArray(docList) ? docList : []);
        setServices(Array.isArray(srvList) ? srvList : []);
        setGallery(Array.isArray(galList) ? galList : []);
        setTestimonials(Array.isArray(testList) ? testList : []);
      } catch (error) {
        console.error('Failed to load Home page clinic records:', error);
      }
    }

    void loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const departmentsMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const dept of departments) {
      map[dept.id] = dept.name;
    }
    return map;
  }, [departments]);

  const featuredDoctors = doctors.slice(0, 4);
  const popularServices = services.slice(0, 6);
  const facilityItems = gallery.slice(0, 6);
  const todayWeekday = WEEKDAY_BY_JS_DAY[new Date().getDay()] ?? 'monday';

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
  const whatsappHref = buildWhatsAppUrl(undefined, settings.whatsappNumber);
  const aboutHeading = settings.content.aboutHeading[language]?.trim() || t.home.about.heading;
  const aboutParagraphOne =
    settings.content.aboutParagraphOne[language]?.trim() || t.home.about.paragraphOne;
  const aboutParagraphTwo =
    settings.content.aboutParagraphTwo[language]?.trim() || t.home.about.paragraphTwo;

  return (
    <div className="space-y-16 sm:space-y-20 lg:space-y-24">
      {/* 1. Hero */}
      <HomeHero />

      {/* 2. About the Clinic */}
      <Reveal>
        <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] sm:min-h-[340px] rounded-3xl overflow-hidden shadow-earthy">
              <ClinicImage
                seed="clinic-courtyard-care"
                alt={aboutHeading}
                className="w-full h-full"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-ink dark:text-cream">
                {aboutHeading}
              </h2>
              <p className="text-base text-ink/80 dark:text-cream/80 leading-relaxed">
                {aboutParagraphOne}
              </p>
              <p className="text-base text-ink/80 dark:text-cream/80 leading-relaxed">
                {aboutParagraphTwo}
              </p>
              <div className="pt-1">
                <motion.div
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  className="inline-block"
                >
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
                  >
                    <span>{t.home.about.learnMore}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <AnimatedCounter
                target={CLINIC_SAMPLE_STATS.yearsOfCare}
                suffix="+"
                label={t.home.about.stats.yearsLabel}
              />
              <AnimatedCounter
                target={CLINIC_SAMPLE_STATS.patientsServed}
                suffix="+"
                label={t.home.about.stats.patientsLabel}
              />
              <AnimatedCounter
                target={CLINIC_SAMPLE_STATS.specialistDoctors}
                label={t.home.about.stats.doctorsLabel}
              />
            </div>
          </div>
        </section>
      </Reveal>

      {/* 3. Featured Doctors (4 cards) */}
      <section>
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.home.doctors.heading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
                {t.home.doctors.subtitle}
              </p>
            </div>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
            >
              <span>{t.home.doctors.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredDoctors.map((doctor) => (
            <StaggerItem key={doctor.id}>
              <TiltCard className="h-full rounded-3xl">
                <article
                  data-cursor-label="View"
                  className="clinic-card h-full rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy"
                >
                  <Ripple className="h-full flex flex-col rounded-3xl">
                    <Link
                      to={`/doctors/${doctor.id}`}
                      className="block h-52 overflow-hidden focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                    >
                      <ClinicImage
                        seed={doctor.photoSeed}
                        alt={doctor.name}
                        className="w-full h-full"
                      />
                    </Link>

                    <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="mb-2">
                          <AvailabilityIndicator
                            status={doctor.availabilityStatus}
                            label={t.home.doctors.availability[doctor.availabilityStatus]}
                          />
                        </div>
                        <h3 className="font-display text-lg font-semibold text-ink dark:text-cream mb-1">
                          <Link
                            to={`/doctors/${doctor.id}`}
                            className="hover:text-green-deep dark:hover:text-tan transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm"
                          >
                            {doctor.name}
                          </Link>
                        </h3>
                        <p className="text-sm text-ink/75 dark:text-cream/75 mb-2">
                          {doctor.specialization}
                        </p>
                        <p className="text-xs text-ink/60 dark:text-cream/60 tabular-nums">
                          {doctor.yearsExperience} {t.home.doctors.experienceSuffix}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-brown/10 dark:border-tan/12 flex items-center justify-between gap-3">
                        <div className="text-xs text-ink/70 dark:text-cream/70 tabular-nums">
                          <span className="block">{t.home.doctors.feePrefix}</span>
                          <span className="font-semibold text-sm text-ink dark:text-cream">
                            ₹{doctor.fee}
                          </span>
                        </div>
                        <Ripple className="inline-flex rounded-full">
                          <motion.div whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}>
                            <Link
                              to={`/book?doctor=${doctor.id}`}
                              data-cursor-label="Book"
                              onClick={() => tap()}
                              className="tan-pill-btn text-xs py-2 px-4"
                            >
                              {t.home.doctors.bookButton}
                            </Link>
                          </motion.div>
                        </Ripple>
                      </div>
                    </div>
                  </Ripple>
                </article>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* 4. Popular Medical Services (6 cards in green/brown/tan card style + circular icon badges) */}
      <section>
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.home.services.heading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
                {t.home.services.subtitle}
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
            >
              <span>{t.home.services.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularServices.map((service, index) => {
            const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
            const themeVariant = index % 3;

            const cardColors =
              themeVariant === 0
                ? 'bg-green-deep text-cream border-green-deep'
                : themeVariant === 1
                  ? 'bg-brown text-cream border-brown'
                  : 'bg-tan text-brown-dark border-tan dark:bg-tan/90 dark:text-brown-dark';

            const badgeColors =
              themeVariant === 0
                ? 'bg-tan text-brown-dark'
                : themeVariant === 1
                  ? 'bg-cream/95 text-brown-dark'
                  : 'bg-green-deep text-cream';

            const mutedText =
              themeVariant === 2 ? 'text-brown-dark/80' : 'text-cream/85';

            return (
              <StaggerItem key={service.id}>
                <TiltCard className="h-full rounded-3xl">
                  <article
                    data-cursor-label="Book"
                    className={`clinic-card h-full rounded-3xl border overflow-hidden shadow-earthy ${cardColors}`}
                  >
                    <Ripple className="h-full rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                      <div>
                        <div
                          className={`clinic-card-badge w-12 h-12 rounded-full flex items-center justify-center mb-5 ${badgeColors}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="font-display text-xl font-semibold mb-2">
                          {service.name}
                        </h3>
                        <p className={`text-sm leading-relaxed ${mutedText}`}>
                          {service.description}
                        </p>
                      </div>

                      <div className={`pt-4 border-t border-current/15 flex items-center justify-between text-xs font-medium tabular-nums ${mutedText}`}>
                        <span>
                          {service.durationMinutes} {t.home.services.minutesSuffix}
                        </span>
                        {typeof service.fee === 'number' ? <span>₹{service.fee}</span> : null}
                      </div>
                    </Ripple>
                  </article>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* 5. Departments Overview (icon grid linking to /departments) */}
      <section>
        <Reveal>
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
              {t.home.departments.heading}
            </h2>
            <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
              {t.home.departments.subtitle}
            </p>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => {
            const DeptIcon = DEPARTMENT_ICONS[dept.id] ?? Stethoscope;
            return (
              <StaggerItem key={dept.id}>
                <TiltCard className="h-full rounded-3xl">
                  <Link
                    to="/departments"
                    data-cursor-label="View"
                    onClick={() => tap()}
                    className="clinic-card block h-full rounded-3xl overflow-hidden bg-white/75 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                  >
                    <Ripple className="h-full rounded-3xl p-6 flex flex-col justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="clinic-card-badge w-12 h-12 rounded-full bg-green-deep/10 dark:bg-tan/15 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
                          <DeptIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-lg font-semibold text-ink dark:text-cream mb-1">
                            {dept.name}
                          </h3>
                          <p className="text-xs text-ink/60 dark:text-cream/60 mb-2">
                            {dept.floorLocation}
                          </p>
                          <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                            {dept.shortDescription}
                          </p>
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-deep dark:text-tan">
                        <span>{t.home.departments.exploreLink}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </Ripple>
                  </Link>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* 6. Why Choose Us (frosted-glass panel with 4 columns and line icons) */}
      <Reveal>
        <Spotlight className="rounded-3xl">
          <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
            <div className="max-w-2xl mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.home.whyChooseUs.heading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75">
                {t.home.whyChooseUs.subtitle}
              </p>
            </div>

            <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {t.home.whyChooseUs.items.map((item, idx) => {
                const Icon = WHY_ICONS[idx % WHY_ICONS.length];
                return (
                  <StaggerItem key={item.title}>
                    <div className="space-y-3">
                      <div className="w-11 h-11 rounded-full border border-green-deep/25 dark:border-tan/30 text-green-deep dark:text-tan flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-display text-lg font-semibold text-ink dark:text-cream">
                        {item.title}
                      </h3>
                      <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </section>
        </Spotlight>
      </Reveal>

      {/* 7. Clinic Facilities (6 cards: photo + title) */}
      <section>
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.home.facilities.heading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
                {t.home.facilities.subtitle}
              </p>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
            >
              <span>{t.home.facilities.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilityItems.map((facility) => (
            <StaggerItem key={facility.id}>
              <TiltCard className="h-full rounded-3xl">
                <Link
                  to="/gallery"
                  data-cursor-label="View"
                  onClick={() => tap()}
                  className="clinic-card block h-full rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                >
                  <Ripple className="h-full rounded-3xl">
                    <div className="h-52 overflow-hidden">
                      <ClinicImage
                        seed={facility.photoSeed}
                        alt={facility.title}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-ink/60 dark:text-cream/60 mb-1">
                        {facility.category}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-ink dark:text-cream">
                        {facility.title}
                      </h3>
                    </div>
                  </Ripple>
                </Link>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* 8. Testimonials Carousel */}
      <section>
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.home.testimonials.heading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
                {t.home.testimonials.subtitle}
              </p>
            </div>
            <Link
              to="/testimonials"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-md"
            >
              <span>{t.nav.testimonials}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <TestimonialsCarousel
            testimonials={testimonials}
            departmentsMap={departmentsMap}
          />
        </Reveal>
      </section>

      {/* 9. Working Hours (table highlighting today's row) */}
      <Reveal>
        <section>
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
              {t.home.hours.heading}
            </h2>
            <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
              {t.home.hours.subtitle}
            </p>
          </div>

          <div className="glass-panel rounded-3xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-brown/12 dark:border-tan/15 text-xs font-semibold text-ink/70 dark:text-cream/70">
                  <th scope="col" className="py-4 px-5 sm:px-7">
                    {t.home.hours.dayHeader}
                  </th>
                  <th scope="col" className="py-4 px-5 sm:px-7 text-right">
                    {t.home.hours.hoursHeader}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brown/10 dark:divide-tan/10 text-sm">
                {settings.workingHours.map((entry) => {
                  const isToday = entry.day === todayWeekday;
                  return (
                    <tr
                      key={entry.day}
                      className={
                        isToday
                          ? 'bg-green-deep/12 dark:bg-tan/16 font-semibold text-green-deep dark:text-tan'
                          : 'text-ink/85 dark:text-cream/85'
                      }
                    >
                      <td className="py-3.5 px-5 sm:px-7">
                        <span>{t.footer.weekdays[entry.day]}</span>
                        {isToday ? (
                          <span className="ml-2.5 text-xs font-semibold text-brown dark:text-tan">
                            · {t.home.hours.todayBadge}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-5 sm:px-7 text-right tabular-nums">
                        {entry.isClosed
                          ? t.footer.closedLabel
                          : `${entry.open} – ${entry.close}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </Reveal>

      {/* 10. Contact Strip */}
      <Reveal>
        <Spotlight className="rounded-3xl">
          <section className="rounded-3xl bg-brown-dark text-cream p-7 sm:p-10 lg:p-12 shadow-earthy">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
              <div className="lg:col-span-4 space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-cream">
                  {t.home.contactStrip.heading}
                </h2>
                <p className="text-sm text-cream/80 leading-relaxed">
                  {t.home.contactStrip.subtitle}
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <a
                  href={phoneHref}
                  className="flex items-start gap-3 text-cream/90 hover:text-tan transition-colors"
                >
                  <Phone className="w-4 h-4 mt-1 text-tan shrink-0" />
                  <div>
                    <span className="block text-xs text-cream/65">
                      {t.home.contactStrip.phoneLabel}
                    </span>
                    <span className="font-medium tabular-nums">{settings.phone}</span>
                  </div>
                </a>

                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-start gap-3 text-cream/90 hover:text-tan transition-colors"
                >
                  <Mail className="w-4 h-4 mt-1 text-tan shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-xs text-cream/65">
                      {t.home.contactStrip.emailLabel}
                    </span>
                    <span className="font-medium break-all">{settings.email}</span>
                  </div>
                </a>

                <div className="sm:col-span-2 flex items-start gap-3 text-cream/90">
                  <MapPin className="w-4 h-4 mt-1 text-tan shrink-0" />
                  <div>
                    <span className="block text-xs text-cream/65">
                      {t.home.contactStrip.addressLabel}
                    </span>
                    <span className="font-medium leading-relaxed">{settings.address}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3 flex lg:justify-end">
                <Magnetic>
                  <Ripple className="inline-flex rounded-full">
                    <motion.a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm px-6 py-3"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>{t.home.contactStrip.whatsappCta}</span>
                    </motion.a>
                  </Ripple>
                </Magnetic>
              </div>
            </div>
          </section>
        </Spotlight>
      </Reveal>
    </div>
  );
}
