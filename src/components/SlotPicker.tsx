import { useEffect, useId, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useT } from '../i18n';
import { Ripple, tap, useInputMode } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from '../motion';
import type { SlotGenerationResult } from '../utils/slots';

interface SlotPickerProps {
  result: SlotGenerationResult;
  selectedTime: string;
  onSelectTime: (time: string) => void;
  hasDoctorAndDate: boolean;
}

export function SlotPicker({
  result,
  selectedTime,
  onSelectTime,
  hasDoctorAndDate,
}: SlotPickerProps) {
  const t = useT();
  const scopeId = useId();
  const prefersReducedMotion = useReducedMotion();
  const { isFine } = useInputMode();

  const [tooltipSlot, setTooltipSlot] = useState<string | null>(null);
  const [shakeState, setShakeState] = useState<{ time: string; seq: number } | null>(null);
  const tooltipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tooltipTimerRef.current !== null) {
        window.clearTimeout(tooltipTimerRef.current);
      }
    };
  }, []);

  const triggerUnavailableFeedback = (time: string) => {
    setShakeState((prev) => ({
      time,
      seq: prev && prev.time === time ? prev.seq + 1 : 1,
    }));
    setTooltipSlot(time);
    if (tooltipTimerRef.current !== null) {
      window.clearTimeout(tooltipTimerRef.current);
    }
    tooltipTimerRef.current = window.setTimeout(() => {
      setTooltipSlot((current) => (current === time ? null : current));
    }, 1800);
  };

  if (!hasDoctorAndDate) {
    return (
      <div className="rounded-2xl border border-dashed border-brown/25 dark:border-tan/25 p-4 text-sm text-ink/70 dark:text-cream/70">
        {t.bookPage.slots.selectDoctorAndDate}
      </div>
    );
  }

  if (result.reason === 'on-leave') {
    return (
      <div className="rounded-2xl border border-brown/20 dark:border-tan/25 bg-tan/25 dark:bg-brown-dark/35 p-4 text-sm text-brown-dark dark:text-tan">
        {t.bookPage.slots.onLeaveMessage}
      </div>
    );
  }

  if (result.reason === 'closed') {
    return (
      <div className="rounded-2xl border border-brown/20 dark:border-tan/25 bg-tan/20 dark:bg-[#1e1813] p-4 text-sm text-ink/80 dark:text-cream/80">
        {t.bookPage.slots.closedDayMessage}
      </div>
    );
  }

  if (result.slots.length === 0 || result.slots.every((s) => s.disabled)) {
    return (
      <div className="rounded-2xl border border-brown/20 dark:border-tan/25 bg-tan/20 dark:bg-[#1e1813] p-4 text-sm text-ink/80 dark:text-cream/80">
        {t.bookPage.slots.noSlotsMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
      {result.slots.map((slot) => {
        const isSelected = selectedTime === slot.time && !slot.disabled;
        const isShaking = shakeState?.time === slot.time && !prefersReducedMotion;
        const showTooltip = tooltipSlot === slot.time;
        const tooltipLabel = slot.isBooked ? 'Already booked' : 'Already passed';

        const buttonNode = (
          <motion.button
            type="button"
            aria-disabled={slot.disabled}
            aria-pressed={isSelected}
            initial={false}
            animate={
              isShaking
                ? {
                    x: [0, -5, 5, -3, 3, 0],
                    opacity: slot.disabled ? 0.72 : 1,
                  }
                : {
                    x: 0,
                    opacity: slot.disabled ? 0.72 : 1,
                  }
            }
            transition={{
              x: { duration: 0.25, ease: MOTION_EASE },
              opacity: { duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.hover },
            }}
            whileHover={
              slot.disabled || !isFine || prefersReducedMotion
                ? undefined
                : { y: -2 }
            }
            whileTap={
              slot.disabled || prefersReducedMotion ? undefined : { scale: 0.96 }
            }
            onClick={() => {
              if (slot.disabled) {
                triggerUnavailableFeedback(slot.time);
                return;
              }
              setTooltipSlot(null);
              tap();
              onSelectTime(slot.time);
            }}
            className={`relative w-full h-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-medium border transition-[transform,colors] duration-200 tabular-nums flex flex-col items-center justify-center gap-0.5 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
              slot.disabled
                ? 'bg-ink/5 dark:bg-cream/5 border-brown/12 dark:border-tan/12 text-ink/45 dark:text-cream/45 cursor-not-allowed'
                : isSelected
                  ? 'border-green-deep text-cream shadow-sm focus-visible:-translate-y-0.5'
                  : 'bg-white/85 dark:bg-[#1e1813] border-brown/18 dark:border-tan/22 text-ink dark:text-cream hover:border-green-deep focus-visible:border-green-deep dark:hover:border-tan dark:focus-visible:border-tan hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 focus-visible:-translate-y-0.5'
            }`}
          >
            {isSelected ? (
              <motion.span
                layoutId={`slot-selected-pill-${scopeId}`}
                transition={
                  prefersReducedMotion
                    ? { duration: MOTION_DURATION.press }
                    : MOTION_SPRING.standard
                }
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-green-deep"
              />
            ) : null}

            <span
              className={`relative z-10 inline-flex items-center gap-1 ${
                slot.disabled ? 'line-through' : ''
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0 opacity-75" />
              <span>{slot.time}</span>
            </span>
            {slot.isBooked ? (
              <span className="relative z-10 text-[10px] font-normal">
                {t.bookPage.slots.bookedSuffix}
              </span>
            ) : slot.isPast ? (
              <span className="relative z-10 text-[10px] font-normal">
                {t.bookPage.slots.pastSuffix}
              </span>
            ) : null}
          </motion.button>
        );

        return (
          <div key={slot.time} className="relative h-full">
            <AnimatePresence>
              {showTooltip ? (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 4, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 2, scale: 0.95 }}
                  transition={{
                    duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.hover,
                    ease: MOTION_EASE,
                  }}
                  className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-20 px-2.5 py-1 rounded-full bg-ink dark:bg-tan text-cream dark:text-ink text-[11px] font-semibold whitespace-nowrap shadow-md"
                >
                  {tooltipLabel}
                </motion.div>
              ) : null}
            </AnimatePresence>

            {slot.disabled ? (
              <div
                key={`shake-host-${shakeState?.time === slot.time ? shakeState.seq : 0}`}
                className="h-full"
              >
                {buttonNode}
              </div>
            ) : (
              <Ripple className="h-full rounded-2xl">{buttonNode}</Ripple>
            )}
          </div>
        );
      })}
    </div>
  );
}
