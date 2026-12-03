import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Loader2, Mail, MapPin, Phone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { MAPS_EMBED_URL } from '../config';
import { useClinicSite } from '../context/ClinicSiteContext';
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  WhatsAppIcon,
  YouTubeIcon,
} from '../components/SocialIcons';
import { useT } from '../i18n';
import { haptics, Magnetic, Ripple, Spotlight, tap } from '../interactions';
import { Reveal } from '../motion';
import { createInquiry } from '../services/storage';
import { useDocumentTitle } from '../utils/useDocumentTitle';
import {
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  openExternalUrlInNewTab,
} from '../utils/whatsapp';

type ContactField = 'name' | 'phone' | 'email' | 'subject' | 'message';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

const WEEKDAY_BY_JS_DAY = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

export function ContactPage() {
  const t = useT();
  const { settings } = useClinicSite();
  const prefersReducedMotion = useReducedMotion();
  useDocumentTitle(t.contactPage.title);
  const todayWeekday = WEEKDAY_BY_JS_DAY[new Date().getDay()] ?? 'monday';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setIsMapLoaded(true);
    }, 4500);
    return () => window.clearTimeout(fallbackTimer);
  }, []);

  const fieldErrors = useMemo(() => {
    const errors: Partial<Record<ContactField, string>> = {};
    if (name.trim().length < 2) {
      errors.name = t.contactPage.validation.nameRequired;
    }
    const cleanedPhone = phone.replace(/\D/g, '');
    if (!INDIAN_MOBILE_PATTERN.test(cleanedPhone)) {
      errors.phone = t.contactPage.validation.phoneInvalid;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = t.contactPage.validation.emailInvalid;
    }
    if (subject.trim().length < 3) {
      errors.subject = t.contactPage.validation.subjectRequired;
    }
    if (message.trim().length < 10) {
      errors.message = t.contactPage.validation.messageRequired;
    }
    return errors;
  }, [name, phone, email, subject, message, t]);

  const markTouched = (field: ContactField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedSuccess(false);

    const fields: ContactField[] = ['name', 'phone', 'email', 'subject', 'message'];
    const allTouched: Partial<Record<ContactField, boolean>> = {};
    for (const field of fields) {
      allTouched[field] = true;
    }
    setTouched(allTouched);

    if (Object.keys(fieldErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createInquiry({
        name: name.trim(),
        phone: phone.replace(/\D/g, ''),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmittedSuccess(true);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
      setTouched({});
    } catch (error) {
      console.error('Inquiry submission failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppChat = () => {
    if (!isValidWhatsAppNumber(settings.whatsappNumber)) {
      tap();
      setWhatsappError(t.bookPage.whatsappTab.placeholderError);
      return;
    }
    haptics.tap(15);
    setWhatsappError(null);
    openExternalUrlInNewTab(buildWhatsAppUrl(undefined, settings.whatsappNumber));
  };

  const inputBaseClass =
    'w-full px-4 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none transition-colors';

  const getBorderClass = (field: ContactField) =>
    touched[field] && fieldErrors[field]
      ? 'border-brown dark:border-tan'
      : 'border-brown/18 dark:border-tan/22 focus:border-green-deep dark:focus:border-tan';

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.contactPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.contactPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.contactPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Contact Info + Working Hours & Inquiry Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <Reveal>
            <Spotlight className="rounded-3xl">
              <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-green-deep/12 dark:bg-tan/15 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-ink/65 dark:text-cream/65">
                    {t.contactPage.phoneLabel}
                  </h2>
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="font-semibold text-base text-ink dark:text-cream hover:text-green-deep dark:hover:text-tan transition-colors tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-green-deep/12 dark:bg-tan/15 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-ink/65 dark:text-cream/65">
                    {t.contactPage.emailLabel}
                  </h2>
                  <a
                    href={`mailto:${settings.email}`}
                    className="font-semibold text-base text-ink dark:text-cream hover:text-green-deep dark:hover:text-tan transition-colors break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-green-deep/12 dark:bg-tan/15 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-ink/65 dark:text-cream/65">
                    {t.contactPage.addressLabel}
                  </h2>
                  <p className="text-sm sm:text-base text-ink/85 dark:text-cream/85 leading-relaxed">
                    {settings.address}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-brown/12 dark:border-tan/15 space-y-3">
                <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                  {t.contactPage.whatsappHeading}
                </h2>
                <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                  {t.contactPage.whatsappDescription}
                </p>
                <Magnetic className="inline-block">
                  <Ripple className="inline-flex rounded-full">
                    <motion.button
                      type="button"
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      onClick={handleWhatsAppChat}
                      className="inline-flex items-center gap-2 rounded-full bg-green-deep text-cream hover:bg-green-leaf px-6 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-tan"
                    >
                      <WhatsAppIcon className="w-4 h-4 shrink-0" />
                      <span>{t.contactPage.whatsappButton}</span>
                    </motion.button>
                  </Ripple>
                </Magnetic>
                {whatsappError ? (
                  <p role="alert" className="text-xs sm:text-sm font-medium text-brown dark:text-tan">
                    {whatsappError}
                  </p>
                ) : null}
              </div>

              <div className="pt-4 border-t border-brown/12 dark:border-tan/15 space-y-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                    {t.contactPage.socialHeading}
                  </h2>
                  <p className="text-xs text-ink/70 dark:text-cream/70 mt-0.5">
                    {t.contactPage.socialSubtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <Ripple className="inline-flex rounded-full">
                    <motion.a
                      href={settings.socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.footer.socialLabels.instagram}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      onClick={() => tap()}
                      className="w-10 h-10 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/80 dark:text-cream/80 hover:text-green-deep dark:hover:text-tan hover:bg-tan/25 transition-colors"
                    >
                      <InstagramIcon className="w-4 h-4" />
                    </motion.a>
                  </Ripple>
                  <Ripple className="inline-flex rounded-full">
                    <motion.a
                      href={settings.socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.footer.socialLabels.facebook}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      onClick={() => tap()}
                      className="w-10 h-10 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/80 dark:text-cream/80 hover:text-green-deep dark:hover:text-tan hover:bg-tan/25 transition-colors"
                    >
                      <FacebookIcon className="w-4 h-4" />
                    </motion.a>
                  </Ripple>
                  <Ripple className="inline-flex rounded-full">
                    <motion.a
                      href={settings.socialLinks.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.footer.socialLabels.youtube}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      onClick={() => tap()}
                      className="w-10 h-10 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/80 dark:text-cream/80 hover:text-green-deep dark:hover:text-tan hover:bg-tan/25 transition-colors"
                    >
                      <YouTubeIcon className="w-4 h-4" />
                    </motion.a>
                  </Ripple>
                  <Ripple className="inline-flex rounded-full">
                    <motion.a
                      href={settings.socialLinks.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.footer.socialLabels.linkedin}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      onClick={() => tap()}
                      className="w-10 h-10 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/80 dark:text-cream/80 hover:text-green-deep dark:hover:text-tan hover:bg-tan/25 transition-colors"
                    >
                      <LinkedInIcon className="w-4 h-4" />
                    </motion.a>
                  </Ripple>
                </div>
              </div>
            </section>
            </Spotlight>
          </Reveal>

          {/* Working Hours */}
          <Reveal delay={0.05}>
            <Spotlight className="rounded-3xl">
              <section className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-6 border-b border-brown/12 dark:border-tan/15 flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-green-deep dark:text-tan" />
                <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
                  {t.contactPage.hoursHeading}
                </h2>
              </div>
              <table className="w-full text-left border-collapse text-sm">
                <tbody className="divide-y divide-brown/10 dark:divide-tan/10">
                  {settings.workingHours.map((row) => {
                    const isToday = row.day === todayWeekday;
                    return (
                      <tr
                        key={row.day}
                        className={
                          isToday
                            ? 'bg-tan/40 dark:bg-green-deep/35 font-semibold text-ink dark:text-cream'
                            : 'text-ink/80 dark:text-cream/80'
                        }
                      >
                        <td className="py-3 px-6">
                          <span>{t.footer.weekdays[row.day]}</span>
                          {isToday ? (
                            <span className="ml-2 inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-deep text-cream dark:bg-tan dark:text-ink">
                              {t.home.hours.todayBadge}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 px-6 text-right tabular-nums">
                          {row.isClosed ? t.footer.closedLabel : `${row.open} – ${row.close}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
            </Spotlight>
          </Reveal>
        </div>

        {/* Contact Inquiry Form */}
        <Reveal delay={0.06} className="lg:col-span-7">
          <Spotlight className="rounded-3xl">
            <section className="glass-panel rounded-3xl p-6 sm:p-9 space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-1.5">
                {t.contactPage.formHeading}
              </h2>
              <p className="text-sm text-ink/75 dark:text-cream/75">
                {t.contactPage.formSubtitle}
              </p>
            </div>

            {submittedSuccess ? (
              <div
                role="status"
                className="rounded-2xl border border-green-leaf/35 dark:border-tan/30 bg-green-leaf/12 dark:bg-green-deep/30 p-4 flex items-start gap-3 text-sm text-ink dark:text-cream"
              >
                <CheckCircle2 className="w-5 h-5 text-green-deep dark:text-tan shrink-0 mt-0.5" />
                <span>{t.contactPage.successMessage}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.contactPage.nameLabel} *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => markTouched('name')}
                    placeholder={t.contactPage.namePlaceholder}
                    aria-invalid={Boolean(touched.name && fieldErrors.name)}
                    className={`${inputBaseClass} ${getBorderClass('name')}`}
                  />
                  {touched.name && fieldErrors.name ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">{fieldErrors.name}</p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.contactPage.phoneFieldLabel} *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onBlur={() => markTouched('phone')}
                    placeholder={t.contactPage.phonePlaceholder}
                    aria-invalid={Boolean(touched.phone && fieldErrors.phone)}
                    className={`${inputBaseClass} tabular-nums ${getBorderClass('phone')}`}
                  />
                  {touched.phone && fieldErrors.phone ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">{fieldErrors.phone}</p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.contactPage.emailFieldLabel} *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => markTouched('email')}
                    placeholder={t.contactPage.emailPlaceholder}
                    aria-invalid={Boolean(touched.email && fieldErrors.email)}
                    className={`${inputBaseClass} ${getBorderClass('email')}`}
                  />
                  {touched.email && fieldErrors.email ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">{fieldErrors.email}</p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                  >
                    {t.contactPage.subjectLabel} *
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    onBlur={() => markTouched('subject')}
                    placeholder={t.contactPage.subjectPlaceholder}
                    aria-invalid={Boolean(touched.subject && fieldErrors.subject)}
                    className={`${inputBaseClass} ${getBorderClass('subject')}`}
                  />
                  {touched.subject && fieldErrors.subject ? (
                    <p className="mt-1 text-xs text-brown dark:text-tan">{fieldErrors.subject}</p>
                  ) : null}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                >
                  {t.contactPage.messageLabel} *
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onBlur={() => markTouched('message')}
                  placeholder={t.contactPage.messagePlaceholder}
                  aria-invalid={Boolean(touched.message && fieldErrors.message)}
                  className={`${inputBaseClass} resize-y ${getBorderClass('message')}`}
                />
                {touched.message && fieldErrors.message ? (
                  <p className="mt-1 text-xs text-brown dark:text-tan">{fieldErrors.message}</p>
                ) : null}
              </div>

              <div className="pt-1">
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
                      {isSubmitting ? t.contactPage.submittingButton : t.contactPage.submitButton}
                    </motion.button>
                  </Ripple>
                </Magnetic>
              </div>
            </form>
          </section>
          </Spotlight>
        </Reveal>
      </div>

      {/* Embedded Map with Loading State */}
      <Reveal delay={0.08}>
        <section className="glass-panel rounded-3xl overflow-hidden p-4 sm:p-6 space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink dark:text-cream px-2">
            {t.contactPage.mapTitle}
          </h2>
          <div className="relative rounded-2xl overflow-hidden border border-brown/12 dark:border-tan/15 h-72 sm:h-96 bg-tan/20 dark:bg-[#1e1813]">
            {!isMapLoaded ? (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-cream/90 dark:bg-[#1e1813]/90 text-green-deep dark:text-tan animate-pulse"
              >
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs sm:text-sm font-medium">
                  {t.contactPage.mapLoading}
                </span>
              </div>
            ) : null}
            <iframe
              src={MAPS_EMBED_URL}
              title={t.contactPage.mapTitle}
              loading="lazy"
              onLoad={() => setIsMapLoaded(true)}
              className="w-full h-full border-0"
            />
          </div>
        </section>
      </Reveal>
    </div>
  );
}
