import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowUp, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useT } from '../i18n';
import { haptics, Ripple, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_TRANSITION, useLiteMode } from '../motion';
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../utils/whatsapp';
import { WhatsAppIcon } from './SocialIcons';

export function FloatingActions() {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showPlaceholderError, setShowPlaceholderError] = useState(false);
  const [isWhatsAppHovered, setIsWhatsAppHovered] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const { isLite, isReducedMotion } = useLiteMode();
  const { settings } = useClinicSite();
  const t = useT();

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 280);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Trigger a gentle pulsing ring every 8 seconds unless hovered, in lite mode, or reduced motion is enabled
  useEffect(() => {
    if (isLite || isReducedMotion || isWhatsAppHovered) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setPulseCount((prev) => prev + 1);
    }, 8000);
    return () => window.clearInterval(intervalId);
  }, [isLite, isReducedMotion, isWhatsAppHovered]);

  const handleScrollToTop = () => {
    tap();
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: isReducedMotion ? 'auto' : 'smooth',
    });
  };

  const whatsappHref = buildWhatsAppUrl(undefined, settings.whatsappNumber);

  const handleWhatsAppClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isValidWhatsAppNumber(settings.whatsappNumber)) {
      tap();
      event.preventDefault();
      setShowPlaceholderError((prev) => !prev);
      return;
    }
    haptics.tap(15);
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {showPlaceholderError ? (
          <motion.div
            key="whatsapp-placeholder-error"
            role="alert"
            initial={{ opacity: 0, y: isReducedMotion ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: isReducedMotion ? 0 : 8 }}
            transition={{
              duration: isReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.hover,
              ease: MOTION_EASE,
            }}
            className="max-w-xs glass-panel rounded-2xl p-3.5 shadow-earthy border border-brown/25 dark:border-tan/30 text-xs text-brown-dark dark:text-tan flex items-start gap-2.5"
          >
            <span className="leading-relaxed">{t.bookPage.whatsappTab.placeholderError}</span>
            <button
              type="button"
              onClick={() => setShowPlaceholderError(false)}
              aria-label={t.controls.closeMenu}
              className="p-0.5 rounded-full hover:bg-brown/10 focus-visible:bg-brown/10 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showScrollTop ? (
          <Ripple className="rounded-full">
            <motion.button
              key="scroll-top"
              type="button"
              onClick={handleScrollToTop}
              aria-label={t.controls.scrollToTop}
              title={t.controls.scrollToTop}
              initial={{ opacity: 0, y: isReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: isReducedMotion ? 0 : 12 }}
              transition={MOTION_TRANSITION.hover}
              whileHover={isReducedMotion ? undefined : { y: -2 }}
              whileTap={isReducedMotion ? undefined : { scale: 0.97 }}
              className="w-11 h-11 rounded-full glass-panel text-green-deep dark:text-tan flex items-center justify-center shadow-earthy hover:bg-tan/35 focus-visible:bg-tan/35 dark:hover:bg-tan/20 dark:focus-visible:bg-tan/20 focus-visible:-translate-y-0.5 transition-[transform,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
            >
              <ArrowUp className="w-5 h-5" />
            </motion.button>
          </Ripple>
        ) : null}
      </AnimatePresence>

      <div
        className="relative inline-flex"
        onMouseEnter={() => setIsWhatsAppHovered(true)}
        onMouseLeave={() => setIsWhatsAppHovered(false)}
        onFocus={() => setIsWhatsAppHovered(true)}
        onBlur={() => setIsWhatsAppHovered(false)}
      >
        {!isLite && !isReducedMotion && !isWhatsAppHovered && pulseCount > 0 ? (
          <motion.span
            key={pulseCount}
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0.6 }}
            animate={{ scale: 1.75, opacity: 0 }}
            transition={{ duration: MOTION_DURATION.slow + 0.5, ease: MOTION_EASE }}
            style={{ willChange: 'transform, opacity' }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-green-leaf/80 dark:border-tan/80"
          />
        ) : null}

        <Ripple className="rounded-full">
          <motion.a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppClick}
            aria-label={t.controls.whatsappChat}
            title={t.controls.whatsappChat}
            whileHover={isReducedMotion ? undefined : { y: -2 }}
            whileTap={isReducedMotion ? undefined : { scale: 0.96 }}
            transition={MOTION_TRANSITION.hover}
            className="relative w-12 h-12 rounded-full bg-green-deep text-cream hover:bg-green-leaf focus-visible:bg-green-leaf focus-visible:-translate-y-0.5 flex items-center justify-center shadow-earthy transition-[transform,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-tan focus-visible:outline-offset-2"
          >
            <WhatsAppIcon className="w-6 h-6" />
          </motion.a>
        </Ripple>
      </div>
    </div>
  );
}

