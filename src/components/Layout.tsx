import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Languages, Mail, MapPin, Menu, Moon, Phone, Sun, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage, useT } from '../i18n';
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
  MOTION_TRANSITION,
  ScrollProgressBar,
} from '../motion';
import { subscribeNewsletter } from '../services/storage';
import { CustomCursor, Magnetic, Ripple, tap } from '../interactions';
import { FloatingActions } from './FloatingActions';
import { LeafEmblem } from './Leaf';
import { FacebookIcon, InstagramIcon, LinkedInIcon, YouTubeIcon } from './SocialIcons';

interface LayoutProps {
  children: ReactNode;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Layout({ children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterFeedback, setNewsletterFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);

  const mobilePanelRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  const { settings } = useClinicSite();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useLanguage();
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();

  const currentYear = new Date().getFullYear();
  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
  const displayClinicName =
    settings.clinicName && settings.clinicName !== 'Medical Clinic'
      ? settings.clinicName
      : t.brand.name;

  const primaryNav = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/about', label: t.nav.about, end: false },
    { to: '/doctors', label: t.nav.doctors, end: false },
    { to: '/services', label: t.nav.services, end: false },
    { to: '/departments', label: t.nav.departments, end: false },
    { to: '/gallery', label: t.nav.gallery, end: false },
    { to: '/faqs', label: t.nav.faqs, end: false },
    { to: '/contact', label: t.nav.contact, end: false },
  ];

  const footerLinks = [
    { to: '/', label: t.nav.home },
    { to: '/about', label: t.nav.about },
    { to: '/doctors', label: t.nav.doctors },
    { to: '/services', label: t.nav.services },
    { to: '/departments', label: t.nav.departments },
    { to: '/book', label: t.nav.book },
    { to: '/gallery', label: t.nav.gallery },
    { to: '/testimonials', label: t.nav.testimonials },
    { to: '/faqs', label: t.nav.faqs },
    { to: '/blog', label: t.nav.blog },
    { to: '/contact', label: t.nav.contact },
    { to: '/privacy', label: t.nav.privacy },
    { to: '/terms', label: t.nav.terms },
    { to: '/admin/login', label: t.nav.adminLogin },
  ];

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  // Track scroll threshold (> 40px) for transparent -> frosted-glass header transition
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Escape to close & focus trapping for the mobile slide-down panel
  useEffect(() => {
    if (!mobileMenuOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        menuButtonRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const panel = mobilePanelRef.current;

    const getFocusable = (): HTMLElement[] => {
      if (!panel) return [];
      const selector =
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return Array.from(panel.querySelectorAll<HTMLElement>(selector));
    };

    const focusTimer = window.setTimeout(() => {
      const items = getFocusable();
      if (items.length > 0) {
        items[0].focus();
      }
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileMenuOpen(false);
        return;
      }

      if (event.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;

        const first = items[0];
        const last = items[items.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleNewsletterSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setNewsletterFeedback({ type: 'error', message: t.footer.newsletterInvalid });
      return;
    }

    setSubmittingNewsletter(true);
    try {
      const result = await subscribeNewsletter(trimmed);
      if (result.status === 'duplicate') {
        setNewsletterFeedback({ type: 'success', message: t.footer.newsletterDuplicate });
      } else {
        setNewsletterFeedback({ type: 'success', message: t.footer.newsletterSuccess });
        setNewsletterEmail('');
      }
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  const navUnderlineTransition = prefersReducedMotion
    ? { duration: MOTION_DURATION.press }
    : MOTION_SPRING.standard;

  const mobileNavContainerVariants = {
    hidden: {},
    visible: {
      transition: prefersReducedMotion ? undefined : { staggerChildren: 0.035, delayChildren: 0.03 },
    },
  };

  const mobileNavItemVariants = {
    hidden: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.96 },
    visible: prefersReducedMotion
      ? { opacity: 1, transition: { duration: MOTION_DURATION.press } }
      : {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: MOTION_SPRING.standard,
        },
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream dark:bg-[#16120e] text-ink dark:text-cream">
      <CustomCursor />
      <ScrollProgressBar />

      {/* Top Navigation Bar: transparent at top, frosted glass after 40px scroll */}
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
          scrolled || mobileMenuOpen
            ? 'bg-cream/92 dark:bg-[#16120e]/92 supports-[backdrop-filter]:bg-cream/80 dark:supports-[backdrop-filter]:bg-[#16120e]/80 backdrop-blur-md border-brown/12 dark:border-tan/15 shadow-earthy'
            : 'bg-transparent border-transparent'
        }`}
      >
        <div className="relative z-40 max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4">
          {/* Logo: Leaf-mark SVG + Medical Clinic */}
          <motion.div
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            transition={MOTION_TRANSITION.press}
          >
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="inline-flex items-center gap-2 text-green-deep dark:text-tan whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan focus-visible:outline-offset-2"
            >
              <LeafEmblem className="w-6 h-6 shrink-0" />
              <span className="font-display text-lg sm:text-xl font-semibold tracking-tight">
                {displayClinicName}
              </span>
            </Link>
          </motion.div>

          {/* Desktop Links with sliding hover underline + gliding active indicator */}
          <nav
            aria-label="Primary navigation"
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-xs xl:text-sm font-medium text-ink/80 dark:text-cream/85"
          >
            {primaryNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onMouseEnter={() => setHoveredNav(item.to)}
                onFocus={() => setHoveredNav(item.to)}
                onBlur={() => setHoveredNav((prev) => (prev === item.to ? null : prev))}
                className={({ isActive }) =>
                  `relative whitespace-nowrap shrink-0 py-1.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm ${
                    isActive
                      ? 'text-green-deep dark:text-tan'
                      : 'hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <motion.span
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                      transition={MOTION_TRANSITION.press}
                      className="inline-block"
                    >
                      {item.label}
                    </motion.span>
                    {hoveredNav === item.to && !isActive ? (
                      <motion.span
                        layoutId="navbar-hover-underline"
                        transition={navUnderlineTransition}
                        aria-hidden="true"
                        className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-green-leaf/55 dark:bg-tan/55"
                      />
                    ) : null}
                    {isActive ? (
                      <motion.span
                        layoutId="navbar-active-underline"
                        transition={navUnderlineTransition}
                        aria-hidden="true"
                        className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-green-deep dark:bg-tan"
                      />
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop & Mobile Utility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Click-to-call icon */}
            <Ripple className="inline-flex rounded-full">
              <motion.a
                href={phoneHref}
                aria-label={t.controls.callClinic}
                title={settings.phone}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => tap()}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-green-deep dark:text-tan hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                <Phone className="w-4 h-4" />
              </motion.a>
            </Ripple>

            {/* Language toggle */}
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                onClick={() => {
                  tap();
                  toggleLanguage();
                }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                transition={MOTION_TRANSITION.press}
                aria-label={t.controls.languageLabel}
                className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-full text-xs font-medium border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                <Languages className="w-3.5 h-3.5 text-green-deep dark:text-tan" />
                <span>{language === 'en' ? t.controls.shortTamil : t.controls.shortEnglish}</span>
              </motion.button>
            </Ripple>

            {/* Dark-mode toggle */}
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                onClick={() => {
                  tap();
                  toggleTheme();
                }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                transition={MOTION_TRANSITION.press}
                aria-label={t.controls.themeLabel}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-tan" />
                ) : (
                  <Moon className="w-4 h-4 text-green-deep" />
                )}
              </motion.button>
            </Ripple>

            {/* Book Appointment tan pill (desktop/tablet) */}
            <Magnetic className="hidden sm:inline-block">
              <Ripple className="inline-flex rounded-full">
                <motion.div
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={MOTION_TRANSITION.press}
                >
                  <Link
                    to="/book"
                    onClick={() => tap()}
                    className="tan-pill-btn text-xs xl:text-sm"
                  >
                    {t.nav.book}
                  </Link>
                </motion.div>
              </Ripple>
            </Magnetic>

            {/* Mobile Hamburger Button */}
            <Ripple className="lg:hidden inline-flex rounded-full">
              <motion.button
                ref={menuButtonRef}
                type="button"
                onClick={() => {
                  tap();
                  setMobileMenuOpen((prev) => !prev);
                }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                transition={MOTION_TRANSITION.press}
                aria-label={mobileMenuOpen ? t.controls.closeMenu : t.controls.openMenu}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-panel"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </motion.button>
            </Ripple>
          </div>
        </div>

        {/* Mobile Slide-Down Panel with Backdrop Tap, Swipe-Up to Close, Stagger & Focus Trap */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <>
              {/* Tap backdrop to close */}
              <motion.div
                key="mobile-nav-backdrop"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0.08 : MOTION_DURATION.fast,
                }}
                onClick={closeMobileMenu}
                className="lg:hidden fixed inset-x-0 bottom-0 top-16 sm:top-18 z-30 bg-ink/35 backdrop-blur-[2px]"
              />

              <motion.div
                key="mobile-nav-panel"
                id="mobile-nav-panel"
                ref={mobilePanelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation"
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -16 }}
                transition={{
                  duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast,
                  ease: MOTION_EASE,
                }}
                drag={prefersReducedMotion ? false : 'y'}
                dragConstraints={{ top: -180, bottom: 0 }}
                dragElastic={{ top: 0.25, bottom: 0.04 }}
                dragSnapToOrigin
                onDragEnd={(_, info) => {
                  if (info.offset.y < -55 || info.velocity.y < -300) {
                    closeMobileMenu();
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                className="relative z-40 lg:hidden border-t border-brown/12 dark:border-tan/15 bg-cream/95 dark:bg-[#1b1611]/95 backdrop-blur-md px-4 pt-3 pb-5 shadow-earthy touch-pan-x"
              >
                <div className="max-w-7xl mx-auto flex flex-col gap-2">
                  {/* Drag affordance bar */}
                  <div
                    aria-hidden="true"
                    className="mx-auto w-10 h-1 rounded-full bg-brown/20 dark:bg-tan/25 mb-1"
                  />

                  <div className="flex items-center justify-between px-2 pb-2 border-b border-brown/10 dark:border-tan/10">
                    <span className="font-display text-sm font-semibold text-green-deep dark:text-tan">
                      {displayClinicName}
                    </span>
                    <motion.button
                      type="button"
                      onClick={closeMobileMenu}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      transition={MOTION_TRANSITION.press}
                      aria-label={t.controls.closeMenu}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  </div>

                  <motion.nav
                    variants={mobileNavContainerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-2 gap-1.5 py-2"
                  >
                    {primaryNav.map((item) => (
                      <motion.div
                        key={item.to}
                        variants={mobileNavItemVariants}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      >
                        <Ripple className="block rounded-2xl">
                          <NavLink
                            to={item.to}
                            end={item.end}
                            onClick={() => {
                              tap();
                              closeMobileMenu();
                            }}
                            className={({ isActive }) =>
                              `block px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                                isActive
                                  ? 'bg-green-deep/12 dark:bg-tan/15 text-green-deep dark:text-tan'
                                  : 'text-ink/85 dark:text-cream/85 hover:bg-brown/8 focus-visible:bg-brown/8 dark:hover:bg-tan/10 dark:focus-visible:bg-tan/10'
                              }`
                            }
                          >
                            {item.label}
                          </NavLink>
                        </Ripple>
                      </motion.div>
                    ))}
                  </motion.nav>

                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: MOTION_DURATION.press }
                        : { ...MOTION_SPRING.standard, delay: 0.16 }
                    }
                    className="pt-2 flex flex-wrap items-center gap-3"
                  >
                    <Ripple className="w-full rounded-full">
                      <motion.div
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                        transition={MOTION_TRANSITION.press}
                      >
                        <Link
                          to="/book"
                          onClick={() => {
                            tap();
                            closeMobileMenu();
                          }}
                          className="tan-pill-btn text-sm w-full justify-center"
                        >
                          {t.nav.book}
                        </Link>
                      </motion.div>
                    </Ripple>
                  </motion.div>
                </div>
              </motion.div>
            </>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-brown/12 dark:border-tan/15 bg-cream/80 dark:bg-[#120f0c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Brand + Short About + Social Icons */}
            <div className="lg:col-span-3 space-y-4">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-green-deep dark:text-tan"
              >
                <LeafEmblem className="w-6 h-6" />
                <span className="font-display text-xl font-semibold">{displayClinicName}</span>
              </Link>
              <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                {t.brand.tagline}
              </p>

              <div className="flex items-center gap-2.5 pt-1">
                <Ripple className="inline-flex rounded-full">
                  <motion.a
                    href={settings.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.footer.socialLabels.instagram}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                    transition={MOTION_TRANSITION.press}
                    className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/75 dark:text-cream/75 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan hover:bg-tan/25 focus-visible:bg-tan/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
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
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                    transition={MOTION_TRANSITION.press}
                    className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/75 dark:text-cream/75 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan hover:bg-tan/25 focus-visible:bg-tan/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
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
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                    transition={MOTION_TRANSITION.press}
                    className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/75 dark:text-cream/75 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan hover:bg-tan/25 focus-visible:bg-tan/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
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
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                    transition={MOTION_TRANSITION.press}
                    className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink/75 dark:text-cream/75 hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan hover:bg-tan/25 focus-visible:bg-tan/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                  >
                    <LinkedInIcon className="w-4 h-4" />
                  </motion.a>
                </Ripple>
              </div>
            </div>

            {/* Useful Links (All pages including Privacy and Terms) */}
            <div className="lg:col-span-3">
              <h2 className="font-display text-base font-semibold text-ink dark:text-cream mb-4">
                {t.footer.linksHeading}
              </h2>
              <nav aria-label="Footer links" className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {footerLinks.map((link) => (
                  <motion.div
                    key={link.to}
                    whileHover={prefersReducedMotion ? undefined : { x: 3 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97, x: 2 }}
                    transition={MOTION_TRANSITION.hover}
                  >
                    <Link
                      to={link.to}
                      className="inline-block max-w-full text-ink/75 dark:text-cream/75 hover:text-green-deep dark:hover:text-tan focus-visible:text-green-deep dark:focus-visible:text-tan focus-visible:translate-x-[3px] focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm transition-[transform,color] duration-200 truncate"
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}
              </nav>
            </div>

            {/* Working Hours */}
            <div className="lg:col-span-3">
              <h2 className="font-display text-base font-semibold text-ink dark:text-cream mb-4">
                {t.footer.hoursHeading}
              </h2>
              <dl className="space-y-2 text-sm">
                {settings.workingHours.map((entry) => (
                  <div
                    key={entry.day}
                    className="flex items-center justify-between gap-4 border-b border-brown/8 dark:border-tan/8 pb-1.5 last:border-b-0"
                  >
                    <dt className="text-ink/75 dark:text-cream/75">
                      {t.footer.weekdays[entry.day]}
                    </dt>
                    <dd className="text-ink dark:text-cream font-medium tabular-nums">
                      {entry.isClosed ? t.footer.closedLabel : `${entry.open} – ${entry.close}`}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Contact Info + Newsletter */}
            <div className="lg:col-span-3 space-y-6">
              <div>
                <h2 className="font-display text-base font-semibold text-ink dark:text-cream mb-4">
                  {t.footer.contactHeading}
                </h2>
                <ul className="space-y-2.5 text-sm text-ink/80 dark:text-cream/80">
                  <li className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 mt-0.5 shrink-0 text-green-deep dark:text-tan" />
                    <a
                      href={phoneHref}
                      className="hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan hover:translate-x-0.5 focus-visible:translate-x-0.5 transition-[transform,color] duration-200 tabular-nums focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm"
                    >
                      {settings.phone}
                    </a>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 mt-0.5 shrink-0 text-green-deep dark:text-tan" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-green-deep focus-visible:text-green-deep dark:hover:text-tan dark:focus-visible:text-tan hover:translate-x-0.5 focus-visible:translate-x-0.5 transition-[transform,color] duration-200 break-all focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan rounded-sm"
                    >
                      {settings.email}
                    </a>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-green-deep dark:text-tan" />
                    <span className="leading-relaxed">{settings.address}</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-ink dark:text-cream mb-1.5">
                  {t.footer.newsletterHeading}
                </h3>
                <p className="text-xs text-ink/70 dark:text-cream/70 mb-3 leading-relaxed">
                  {t.footer.newsletterDescription}
                </p>
                <form onSubmit={handleNewsletterSubmit} noValidate className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => {
                        setNewsletterEmail(e.target.value);
                        if (newsletterFeedback) {
                          setNewsletterFeedback(null);
                        }
                      }}
                      placeholder={t.footer.newsletterPlaceholder}
                      aria-label={t.footer.newsletterPlaceholder}
                      aria-invalid={newsletterFeedback?.type === 'error'}
                      className="w-full min-w-0 px-3.5 py-2 rounded-full text-sm bg-white/80 dark:bg-[#1e1813] border border-brown/20 dark:border-tan/25 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
                    />
                    <Ripple className="inline-flex rounded-full shrink-0">
                      <motion.button
                        type="submit"
                        disabled={submittingNewsletter}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                        onClick={() => tap()}
                        className="tan-pill-btn text-xs py-2 px-4 disabled:opacity-60"
                      >
                        {t.footer.newsletterSubmit}
                      </motion.button>
                    </Ripple>
                  </div>
                  {newsletterFeedback ? (
                    <p
                      role="status"
                      className={`text-xs ${
                        newsletterFeedback.type === 'error'
                          ? 'text-brown dark:text-tan font-medium'
                          : 'text-green-deep dark:text-green-leaf font-medium'
                      }`}
                    >
                      {newsletterFeedback.message}
                    </p>
                  ) : null}
                </form>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-brown/10 dark:border-tan/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink/65 dark:text-cream/65">
            <span>
              {t.brand.copyrightPrefix} {currentYear} {t.brand.copyrightSuffix}
            </span>
          </div>
        </div>
      </footer>

      <FloatingActions />
    </div>
  );
}
