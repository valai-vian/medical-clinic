import { useEffect, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Eye,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafDivider } from '../components/Leaf';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useLanguage, useT } from '../i18n';
import { Magnetic, Ripple, Spotlight, TiltCard, tap } from '../interactions';
import { Reveal, Stagger, StaggerItem } from '../motion';
import { getDoctors, getGalleryItems } from '../services/storage';
import type { Doctor, GalleryItem } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

const VALUE_ICONS: ComponentType<{ className?: string }>[] = [
  HeartHandshake,
  Stethoscope,
  Sun,
  ShieldCheck,
];

export function AboutPage() {
  const t = useT();
  const { language } = useLanguage();
  const { settings } = useClinicSite();
  const prefersReducedMotion = useReducedMotion();
  useDocumentTitle(t.aboutPage.title);

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [facilities, setFacilities] = useState<GalleryItem[]>([]);

  useEffect(() => {
    let active = true;

    async function loadAboutData() {
      try {
        const [docList, galList] = await Promise.all([getDoctors(), getGalleryItems()]);
        if (!active) return;
        setDoctors(Array.isArray(docList) ? docList : []);
        setFacilities(Array.isArray(galList) ? galList : []);
      } catch (error) {
        console.error('Failed to load About page data:', error);
      }
    }

    void loadAboutData();
    return () => {
      active = false;
    };
  }, []);

  const teamPreview = doctors.slice(0, 4);
  const facilityPreview = facilities.slice(0, 3);
  const storyHeading = settings.content.aboutHeading[language]?.trim() || t.aboutPage.storyHeading;
  const storyParagraphOne =
    settings.content.aboutParagraphOne[language]?.trim() || t.aboutPage.storyParagraphOne;
  const storyParagraphTwo =
    settings.content.aboutParagraphTwo[language]?.trim() || t.aboutPage.storyParagraphTwo;

  return (
    <div className="space-y-14 sm:space-y-16 lg:space-y-20">
      {/* Page Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.aboutPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.aboutPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.aboutPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Story Section */}
      <Reveal>
        <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] sm:min-h-[340px] rounded-3xl overflow-hidden shadow-earthy">
              <ClinicImage
                seed="clinic-about-courtyard"
                alt={storyHeading}
                className="w-full h-full"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
              {storyHeading}
            </h2>
            <LeafDivider className="w-40 h-6 text-green-deep/60 dark:text-tan/60" />
            <p className="text-base text-ink/80 dark:text-cream/80 leading-relaxed">
              {storyParagraphOne}
            </p>
            <p className="text-base text-ink/80 dark:text-cream/80 leading-relaxed">
              {storyParagraphTwo}
            </p>
            <div className="pt-2">
              <Magnetic className="inline-block">
                <motion.div
                  className="inline-flex"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                >
                  <Ripple className="inline-flex rounded-full">
                    <Link
                      to="/book"
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm"
                    >
                      {t.aboutPage.bookVisitCta}
                    </Link>
                  </Ripple>
                </motion.div>
              </Magnetic>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Mission & Vision */}
      <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        <StaggerItem>
          <section className="h-full rounded-3xl bg-green-deep text-cream p-7 sm:p-9 shadow-earthy space-y-4">
            <div className="w-12 h-12 rounded-full bg-tan text-brown-dark flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-cream">
              {t.aboutPage.missionHeading}
            </h2>
            <p className="text-sm sm:text-base text-cream/85 leading-relaxed">
              {t.aboutPage.missionText}
            </p>
          </section>
        </StaggerItem>

        <StaggerItem>
          <section className="h-full rounded-3xl bg-brown text-cream p-7 sm:p-9 shadow-earthy space-y-4">
            <div className="w-12 h-12 rounded-full bg-cream/95 text-brown-dark flex items-center justify-center">
              <Eye className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-cream">
              {t.aboutPage.visionHeading}
            </h2>
            <p className="text-sm sm:text-base text-cream/85 leading-relaxed">
              {t.aboutPage.visionText}
            </p>
          </section>
        </StaggerItem>
      </Stagger>

      {/* Core Values */}
      <section>
        <Reveal>
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
              {t.aboutPage.valuesHeading}
            </h2>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.aboutPage.values.map((val, idx) => {
            const Icon = VALUE_ICONS[idx % VALUE_ICONS.length];
            return (
              <StaggerItem key={val.title}>
                <TiltCard className="h-full rounded-3xl" maxTilt={6}>
                  <article className="clinic-card h-full glass-panel rounded-3xl overflow-hidden">
                    <Ripple className="h-full rounded-3xl">
                      <div className="p-6 space-y-4">
                        <div className="clinic-card-badge w-11 h-11 rounded-full bg-green-deep/12 dark:bg-tan/18 text-green-deep dark:text-tan flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="font-display text-lg font-semibold text-ink dark:text-cream">
                          {val.title}
                        </h3>
                        <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                          {val.description}
                        </p>
                      </div>
                    </Ripple>
                  </article>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* Clinic Journey Timeline */}
      <Spotlight className="rounded-3xl">
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
        <Reveal>
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
              {t.aboutPage.timelineHeading}
            </h2>
            <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75">
              {t.aboutPage.timelineSubtitle}
            </p>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.aboutPage.milestones.map((item) => (
            <StaggerItem key={item.year}>
              <div className="relative h-full rounded-2xl bg-white/65 dark:bg-[#1e1813] border border-brown/12 dark:border-tan/15 p-6 space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-deep dark:text-tan tabular-nums">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{item.year}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-ink dark:text-cream">
                  {item.title}
                </h3>
                <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
        </section>
      </Spotlight>

      {/* Team Strip */}
      <section>
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.aboutPage.teamHeading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
                {t.aboutPage.teamSubtitle}
              </p>
            </div>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              <span>{t.aboutPage.viewAllDoctors}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamPreview.map((doc) => (
            <StaggerItem key={doc.id}>
              <TiltCard className="h-full rounded-3xl" data-cursor-label="View">
                <div className="clinic-card h-full rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy">
                  <Ripple className="h-full rounded-3xl">
                    <Link
                      to={`/doctors/${doc.id}`}
                      onClick={() => tap()}
                      className="block h-full focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                    >
                      <div className="h-48 overflow-hidden">
                        <ClinicImage
                          seed={doc.photoSeed}
                          alt={doc.name}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="p-5 space-y-1">
                        <h3 className="font-display text-lg font-semibold text-ink dark:text-cream">
                          {doc.name}
                        </h3>
                        <p className="text-xs font-medium text-brown dark:text-tan">
                          {doc.qualifications}
                        </p>
                        <p className="text-sm text-ink/75 dark:text-cream/75">
                          {doc.specialization}
                        </p>
                      </div>
                    </Link>
                  </Ripple>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Clinic Facilities */}
      <section>
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-2">
                {t.aboutPage.facilitiesHeading}
              </h2>
              <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-2xl">
                {t.aboutPage.facilitiesSubtitle}
              </p>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              <span>{t.aboutPage.viewFullGallery}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {facilityPreview.map((item) => (
            <StaggerItem key={item.id}>
              <TiltCard className="h-full rounded-3xl" data-cursor-label="View">
                <div className="clinic-card h-full rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy">
                  <Ripple className="h-full rounded-3xl">
                    <Link
                      to="/gallery"
                      onClick={() => tap()}
                      className="block h-full focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                    >
                      <div className="h-52 overflow-hidden">
                        <ClinicImage
                          seed={item.photoSeed}
                          alt={item.title}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="p-5 space-y-1.5">
                        <span className="text-xs font-medium text-green-deep dark:text-tan">
                          {item.category}
                        </span>
                        <h3 className="font-display text-lg font-semibold text-ink dark:text-cream">
                          {item.title}
                        </h3>
                        <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                          {item.caption}
                        </p>
                      </div>
                    </Link>
                  </Ripple>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}
