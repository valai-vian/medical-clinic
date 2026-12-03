import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Ripple, tap, useInputMode } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING, MOTION_TRANSITION } from '../motion';
import { FieldErrorMessage, useValidationShake } from './BookingField';

interface DatePickerFieldProps {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  min: string;
  max: string;
  onChange: (nextDate: string) => void;
  onBlur?: () => void;
  error?: string;
  shakeTrigger?: number;
  containerClassName?: string;
}

const WEEKDAY_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

function parseDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return { year: parts[0], month: parts[1] - 1, day: parts[2] };
}

function toYyyyMmDd(year: number, monthZeroBased: number, day: number): string {
  const m = String(monthZeroBased + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatReadableDate(dateStr: string): string {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return dateStr;
  const dateObj = new Date(parsed.year, parsed.month, parsed.day);
  if (Number.isNaN(dateObj.getTime())) return dateStr;
  return dateObj.toLocaleDateString(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function DatePickerField({
  id,
  label,
  required,
  value,
  min,
  max,
  onChange,
  onBlur,
  error,
  shakeTrigger = 0,
  containerClassName = '',
}: DatePickerFieldProps) {
  const scopeId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { isFine } = useInputMode();
  const shakeControls = useValidationShake(error, shakeTrigger);

  const [open, setOpen] = useState(false);

  const initialParts = useMemo(() => {
    return parseDateParts(value) ?? parseDateParts(min) ?? {
      year: new Date().getFullYear(),
      month: new Date().getMonth(),
      day: new Date().getDate(),
    };
  }, [value, min]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);

  useEffect(() => {
    if (open) {
      const target = parseDateParts(value) ?? parseDateParts(min);
      if (target) {
        setViewYear(target.year);
        setViewMonth(target.month);
      }
    }
  }, [open, value, min]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
        onBlur?.();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        onBlur?.();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onBlur]);

  const minParts = useMemo(() => parseDateParts(min), [min]);
  const maxParts = useMemo(() => parseDateParts(max), [max]);

  const canGoPrev = useMemo(() => {
    if (!minParts) return true;
    return viewYear > minParts.year || (viewYear === minParts.year && viewMonth > minParts.month);
  }, [viewYear, viewMonth, minParts]);

  const canGoNext = useMemo(() => {
    if (!maxParts) return true;
    return viewYear < maxParts.year || (viewYear === maxParts.year && viewMonth < maxParts.month);
  }, [viewYear, viewMonth, maxParts]);

  const monthCells = useMemo(() => {
    const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; dateStr: string; disabled: boolean } | null> = [];

    for (let i = 0; i < firstDayWeekday; i += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= totalDays; day += 1) {
      const dateStr = toYyyyMmDd(viewYear, viewMonth, day);
      const disabled = dateStr < min || dateStr > max;
      cells.push({ day, dateStr, disabled });
    }

    return cells;
  }, [viewYear, viewMonth, min, max]);

  const monthHeading = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    tap();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (!canGoNext) return;
    tap();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDate = (dateStr: string) => {
    tap();
    onChange(dateStr);
    setOpen(false);
    onBlur?.();
  };

  return (
    <div ref={rootRef} className={`relative ${containerClassName}`}>
      <motion.div animate={shakeControls} className="relative">
        <div className="relative rounded-2xl">
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: open ? 1 : 0,
              scale: open ? 1 : 0.985,
            }}
            transition={
              prefersReducedMotion
                ? { duration: MOTION_DURATION.press }
                : MOTION_TRANSITION.hover
            }
            className={`pointer-events-none absolute -inset-[3px] rounded-[19px] border-[3px] ${
              error
                ? 'border-brown/25 dark:border-tan/25'
                : 'border-green-deep/18 dark:border-tan/22'
            }`}
          />
          <button
            ref={triggerRef}
            id={id}
            type="button"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-invalid={Boolean(error)}
            onClick={() => {
              tap();
              setOpen((prev) => !prev);
            }}
            className={`w-full px-4 pt-6 pb-2 rounded-2xl text-left text-sm bg-white/85 dark:bg-[#1e1813] border text-ink dark:text-cream focus:outline-none focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan transition-colors duration-200 flex items-center justify-between gap-2 tabular-nums ${
              error
                ? 'border-brown dark:border-tan'
                : open
                  ? 'border-green-deep dark:border-tan'
                  : 'border-brown/18 dark:border-tan/22 hover:border-green-deep/60 focus-visible:border-green-deep/60 dark:hover:border-tan/60 dark:focus-visible:border-tan/60'
            }`}
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Calendar className="w-4 h-4 text-green-deep dark:text-tan shrink-0" />
              <span className="truncate">
                {value ? formatReadableDate(value) : 'Select date'}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-ink/55 dark:text-cream/55 shrink-0 transition-transform duration-200 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>

          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-4 top-2 text-[11px] font-semibold transition-colors duration-200 ${
              error
                ? 'text-brown dark:text-tan'
                : open
                  ? 'text-green-deep dark:text-tan'
                  : 'text-ink/65 dark:text-cream/65'
            }`}
          >
            {label}
            {required ? ' *' : ''}
          </label>
        </div>
      </motion.div>

      <FieldErrorMessage error={error} />

      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-label={label}
            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8, scale: prefersReducedMotion ? 1 : 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 6, scale: prefersReducedMotion ? 1 : 0.97 }}
            transition={
              prefersReducedMotion
                ? { duration: MOTION_DURATION.press }
                : MOTION_TRANSITION.hover
            }
            className="absolute left-0 sm:right-0 sm:left-auto z-40 mt-2 w-72 sm:w-80 rounded-3xl bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/22 shadow-earthy p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <motion.button
                type="button"
                disabled={!canGoPrev}
                whileTap={!canGoPrev || prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={MOTION_TRANSITION.press}
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="w-8 h-8 rounded-full flex items-center justify-center border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                <ChevronLeft className="w-4 h-4" />
              </motion.button>

              <span className="font-display text-sm font-semibold text-ink dark:text-cream">
                {monthHeading}
              </span>

              <motion.button
                type="button"
                disabled={!canGoNext}
                whileTap={!canGoNext || prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={MOTION_TRANSITION.press}
                onClick={goNextMonth}
                aria-label="Next month"
                className="w-8 h-8 rounded-full flex items-center justify-center border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
              >
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-ink/55 dark:text-cream/55">
              {WEEKDAY_HEADERS.map((wd) => (
                <span key={wd} className="py-1">
                  {wd}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="h-9" />;
                }

                const isSelected = value === cell.dateStr;
                const isToday = min === cell.dateStr;

                return cell.disabled ? (
                  <div
                    key={cell.dateStr}
                    aria-disabled="true"
                    className="h-9 rounded-xl flex items-center justify-center text-xs text-ink/30 dark:text-cream/25 tabular-nums cursor-not-allowed"
                  >
                    {cell.day}
                  </div>
                ) : (
                  <Ripple key={cell.dateStr} className="rounded-xl">
                    <motion.button
                      type="button"
                      whileHover={
                        !isFine || prefersReducedMotion ? undefined : { scale: 1.07 }
                      }
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                      transition={MOTION_TRANSITION.hover}
                      onClick={() => selectDate(cell.dateStr)}
                      aria-pressed={isSelected}
                      aria-label={formatReadableDate(cell.dateStr)}
                      className={`relative w-full h-9 rounded-xl flex items-center justify-center text-xs font-semibold tabular-nums transition-[transform,background-color,color] duration-200 focus-visible:scale-[1.07] focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                        isSelected
                          ? 'text-cream dark:text-ink'
                          : isToday
                            ? 'text-green-deep dark:text-tan bg-green-deep/10 dark:bg-tan/15 hover:bg-tan/30 focus-visible:bg-tan/30'
                            : 'text-ink dark:text-cream hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15'
                      }`}
                    >
                      {isSelected ? (
                        <motion.span
                          layoutId={`date-cell-selected-${scopeId}`}
                          transition={
                            prefersReducedMotion
                              ? { duration: MOTION_DURATION.press }
                              : MOTION_SPRING.standard
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl bg-green-deep dark:bg-tan shadow-xs"
                        />
                      ) : null}
                      <span className="relative z-10">{cell.day}</span>
                    </motion.button>
                  </Ripple>
                );
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
