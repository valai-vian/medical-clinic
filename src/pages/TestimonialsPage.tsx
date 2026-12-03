import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Quote, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { TestimonialsCarousel } from '../components/TestimonialsCarousel';
import { useT } from '../i18n';
import { Magnetic, Ripple, Spotlight, TiltCard, tap } from '../interactions';
import { Reveal, Stagger, StaggerItem } from '../motion';
import {
  getDepartments,
  getTestimonials,
  submitTestimonial,
} from '../services/storage';
import type { Department, Testimonial } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

type ReviewField = 'patientName' | 'visitContext' | 'departmentId' | 'quote';

export function TestimonialsPage() {
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  useDocumentTitle(t.testimonialsPage.title);

  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Share Your Experience form state
  const [patientName, setPatientName] = useState('');
  const [visitContext, setVisitContext] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [quote, setQuote] = useState('');
  const [touched, setTouched] = useState<Partial<Record<ReviewField, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedPendingItem, setSubmittedPendingItem] = useState<Testimonial | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setIsLoading(true);
      try {
        const [testList, deptList] = await Promise.all([
          getTestimonials(),
          getDepartments(),
        ]);
        if (!active) return;
        setTestimonials(Array.isArray(testList) ? testList : []);
        setDepartments(Array.isArray(deptList) ? deptList : []);
      } catch (error) {
        console.error('Failed to load testimonials:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadData();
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

  const fieldErrors = useMemo(() => {
    const errors: Partial<Record<ReviewField, string>> = {};
    if (patientName.trim().length < 2) {
      errors.patientName = t.testimonialsPage.validation.nameRequired;
    }
    if (visitContext.trim().length < 3) {
      errors.visitContext = t.testimonialsPage.validation.visitContextRequired;
    }
    if (!departmentId) {
      errors.departmentId = t.testimonialsPage.validation.departmentRequired;
    }
    if (quote.trim().length < 15) {
      errors.quote = t.testimonialsPage.validation.quoteRequired;
    }
    return errors;
  }, [patientName, visitContext, departmentId, quote, t]);

  const markTouched = (field: ReviewField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const allFields: ReviewField[] = ['patientName', 'visitContext', 'departmentId', 'quote'];
    const allTouched: Partial<Record<ReviewField, boolean>> = {};
    for (const f of allFields) {
      allTouched[f] = true;
    }
    setTouched(allTouched);

    if (Object.keys(fieldErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await submitTestimonial({
        patientName: patientName.trim(),
        visitContext: visitContext.trim(),
        departmentId,
        rating,
        quote: quote.trim(),
      });
      setSubmittedPendingItem(saved);
      setPatientName('');
      setVisitContext('');
      setDepartmentId('');
      setRating(5);
      setQuote('');
      setTouched({});
    } catch (error) {
      console.error('Failed to submit testimonial:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBaseClass =
    'w-full px-4 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none transition-colors';

  const getBorderClass = (field: ReviewField) =>
    touched[field] && fieldErrors[field]
      ? 'border-brown dark:border-tan'
      : 'border-brown/18 dark:border-tan/22 focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.testimonialsPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.testimonialsPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.testimonialsPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Featured Carousel */}
      <Reveal delay={0.04}>
        <section className="space-y-5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
            {t.testimonialsPage.carouselHeading}
          </h2>
          {isLoading ? (
            <div className="glass-panel rounded-3xl p-10 h-56 animate-pulse" />
          ) : (
            <TestimonialsCarousel
              testimonials={testimonials}
              departmentsMap={departmentsMap}
            />
          )}
        </section>
      </Reveal>

      {/* Testimonials Grid */}
      <section className="space-y-6">
        <Reveal>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
            {t.testimonialsPage.gridHeading}
          </h2>
        </Reveal>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="glass-panel rounded-3xl p-6 h-52 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((item) => {
              const deptName = departmentsMap[item.departmentId] ?? '';
              return (
                <StaggerItem key={item.id}>
                  <TiltCard className="h-full rounded-3xl" maxTilt={5}>
                    <article className="clinic-card h-full rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy">
                      <Ripple className="h-full rounded-3xl">
                        <div className="h-full p-6 sm:p-7 flex flex-col justify-between gap-5">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between gap-3">
                              <div
                                className="flex items-center gap-1"
                                aria-label={`${item.rating} ${t.testimonialsPage.starAriaSuffix}`}
                              >
                                {Array.from({
                                  length: Math.max(1, Math.min(5, item.rating)),
                                }).map((_, idx) => (
                                  <Star
                                    key={idx}
                                    className="w-4 h-4 fill-brown text-brown dark:fill-tan dark:text-tan"
                                  />
                                ))}
                              </div>
                              <Quote className="w-4 h-4 text-green-deep/50 dark:text-tan/50 shrink-0" />
                            </div>

                            <p className="text-sm sm:text-base text-ink/85 dark:text-cream/85 leading-relaxed">
                              “{item.quote}”
                            </p>
                          </div>

                          <div className="pt-4 border-t border-brown/10 dark:border-tan/12 flex items-end justify-between gap-3 text-xs">
                            <div>
                              <p className="font-semibold text-sm text-ink dark:text-cream">
                                {item.patientName}
                              </p>
                              <p className="text-ink/65 dark:text-cream/65 mt-0.5">
                                {item.visitContext}
                                {deptName ? ` · ${deptName}` : ''}
                              </p>
                            </div>
                            <span className="text-ink/55 dark:text-cream/55 tabular-nums shrink-0">
                              {item.date}
                            </span>
                          </div>
                        </div>
                      </Ripple>
                    </article>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        )}
      </section>

      {/* Share Your Experience (saves as Pending for admin approval) */}
      <Reveal delay={0.05}>
        <Spotlight className="rounded-3xl max-w-3xl mx-auto">
          <section className="glass-panel rounded-3xl p-7 sm:p-10 space-y-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-1.5">
              {t.testimonialsPage.shareHeading}
            </h2>
            <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
              {t.testimonialsPage.shareSubtitle}
            </p>
          </div>

          {submittedPendingItem ? (
            <div
              role="status"
              className="rounded-3xl border border-green-leaf/35 dark:border-tan/30 bg-green-leaf/12 dark:bg-green-deep/30 p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-deep dark:text-tan shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="text-sm sm:text-base font-medium text-ink dark:text-cream">
                    {t.testimonialsPage.pendingSuccessNotice}
                  </p>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-tan/65 text-brown-dark dark:bg-tan/20 dark:text-tan border border-brown/20 dark:border-tan/30">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{t.testimonialsPage.pendingBadgeLabel}</span>
                  </span>
                </div>
              </div>

              <blockquote className="rounded-2xl bg-white/65 dark:bg-[#1e1813] border border-brown/10 dark:border-tan/15 p-4 text-sm text-ink/80 dark:text-cream/80">
                <p className="italic">“{submittedPendingItem.quote}”</p>
                <footer className="mt-2 text-xs font-semibold text-ink dark:text-cream">
                  {submittedPendingItem.patientName} · {submittedPendingItem.visitContext}
                </footer>
              </blockquote>

              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => {
                    tap();
                    setSubmittedPendingItem(null);
                  }}
                  className="tan-pill-btn text-xs sm:text-sm"
                >
                  {t.testimonialsPage.submitAnotherButton}
                </motion.button>
              </Ripple>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rev-name"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.testimonialsPage.fields.patientName} *
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    onBlur={() => markTouched('patientName')}
                    placeholder={t.testimonialsPage.fields.patientNamePlaceholder}
                    aria-invalid={Boolean(touched.patientName && fieldErrors.patientName)}
                    className={`${inputBaseClass} ${getBorderClass('patientName')}`}
                  />
                  {touched.patientName && fieldErrors.patientName ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">
                      {fieldErrors.patientName}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="rev-context"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.testimonialsPage.fields.visitContext} *
                  </label>
                  <input
                    id="rev-context"
                    type="text"
                    value={visitContext}
                    onChange={(e) => setVisitContext(e.target.value)}
                    onBlur={() => markTouched('visitContext')}
                    placeholder={t.testimonialsPage.fields.visitContextPlaceholder}
                    aria-invalid={Boolean(touched.visitContext && fieldErrors.visitContext)}
                    className={`${inputBaseClass} ${getBorderClass('visitContext')}`}
                  />
                  {touched.visitContext && fieldErrors.visitContext ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">
                      {fieldErrors.visitContext}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label
                    htmlFor="rev-dept"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.testimonialsPage.fields.department} *
                  </label>
                  <select
                    id="rev-dept"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    onBlur={() => markTouched('departmentId')}
                    aria-invalid={Boolean(touched.departmentId && fieldErrors.departmentId)}
                    className={`${inputBaseClass} ${getBorderClass('departmentId')}`}
                  >
                    <option value="">{t.testimonialsPage.fields.selectDepartment}</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  {touched.departmentId && fieldErrors.departmentId ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">
                      {fieldErrors.departmentId}
                    </p>
                  ) : null}
                </div>

                <div>
                  <span className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5">
                    {t.testimonialsPage.fields.rating}
                  </span>
                  <div className="flex items-center gap-1.5 py-1.5">
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const active = starValue <= rating;
                      return (
                        <motion.button
                          key={starValue}
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                          onClick={() => {
                            tap();
                            setRating(starValue);
                          }}
                          aria-label={`${starValue} ${t.testimonialsPage.starAriaSuffix}`}
                          aria-pressed={rating === starValue}
                          className="p-1.5 rounded-full hover:bg-tan/30 dark:hover:bg-tan/15 transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              active
                                ? 'fill-brown text-brown dark:fill-tan dark:text-tan'
                                : 'text-brown/30 dark:text-tan/30'
                            }`}
                          />
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="rev-quote"
                  className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                >
                  {t.testimonialsPage.fields.quote} *
                </label>
                <textarea
                  id="rev-quote"
                  rows={3}
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  onBlur={() => markTouched('quote')}
                  placeholder={t.testimonialsPage.fields.quotePlaceholder}
                  aria-invalid={Boolean(touched.quote && fieldErrors.quote)}
                  className={`${inputBaseClass} resize-y ${getBorderClass('quote')}`}
                />
                {touched.quote && fieldErrors.quote ? (
                  <p className="mt-1 text-xs text-brown dark:text-tan">{fieldErrors.quote}</p>
                ) : null}
              </div>

              <div>
                <Magnetic className="inline-block">
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileTap={
                        isSubmitting || prefersReducedMotion ? undefined : { scale: 0.97 }
                      }
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm sm:text-base px-7 py-3 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isSubmitting
                        ? t.testimonialsPage.submittingButton
                        : t.testimonialsPage.submitButton}
                    </motion.button>
                  </Ripple>
                </Magnetic>
              </div>
            </form>
          )}
          </section>
        </Spotlight>
      </Reveal>
    </div>
  );
}
