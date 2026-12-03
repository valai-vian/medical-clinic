import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, type Variants } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from '../motion';

export interface RevealProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}

export function Reveal({
  children,
  delay = 0,
  duration,
  className,
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const resolvedDuration = duration ?? MOTION_DURATION.reveal;

  return (
    <motion.div
      ref={nodeRef}
      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{
        duration: prefersReducedMotion ? MOTION_DURATION.press : resolvedDuration,
        delay: prefersReducedMotion ? 0 : delay,
        ease: MOTION_EASE,
      }}
      onAnimationStart={() => {
        if (nodeRef.current) {
          nodeRef.current.style.willChange = 'transform, opacity';
        }
      }}
      onAnimationComplete={() => {
        if (nodeRef.current) {
          nodeRef.current.style.willChange = 'auto';
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function Stagger({ children, delay = 0, className }: StaggerProps) {
  const prefersReducedMotion = useReducedMotion();

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.1,
        delayChildren: prefersReducedMotion ? 0 : delay,
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  const prefersReducedMotion = useReducedMotion();
  const nodeRef = useRef<HTMLDivElement | null>(null);

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.reveal,
        ease: MOTION_EASE,
      },
    },
  };

  return (
    <motion.div
      ref={nodeRef}
      variants={itemVariants}
      onAnimationStart={() => {
        if (nodeRef.current) {
          nodeRef.current.style.willChange = 'transform, opacity';
        }
      }}
      onAnimationComplete={() => {
        if (nodeRef.current) {
          nodeRef.current.style.willChange = 'auto';
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const nodeRef = useRef<HTMLDivElement | null>(null);

  return (
    <motion.div
      ref={nodeRef}
      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -12 }}
      transition={{
        duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.hover,
        ease: MOTION_EASE,
      }}
      onAnimationStart={() => {
        if (nodeRef.current) {
          nodeRef.current.style.willChange = 'transform, opacity';
        }
      }}
      onAnimationComplete={() => {
        if (nodeRef.current) {
          nodeRef.current.style.willChange = 'auto';
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollProgressBar() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    ...MOTION_SPRING.values,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: prefersReducedMotion ? scrollYProgress : smoothProgress }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-tan origin-left z-50 pointer-events-none"
    />
  );
}
