import {
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE, MOTION_TRANSITION } from '../motion';

export function useValidationShake(error: string | undefined, shakeTrigger = 0) {
  const controls = useAnimationControls();
  const prefersReducedMotion = useReducedMotion();
  const prevErrorRef = useRef<string | undefined>(undefined);
  const prevTriggerRef = useRef<number>(shakeTrigger);

  useEffect(() => {
    const becameInvalid = Boolean(error) && !prevErrorRef.current;
    const submitFailedAgain =
      Boolean(error) && shakeTrigger > 0 && shakeTrigger !== prevTriggerRef.current;

    prevErrorRef.current = error;
    prevTriggerRef.current = shakeTrigger;

    if ((becameInvalid || submitFailedAgain) && !prefersReducedMotion) {
      void controls.start({
        x: [0, -7, 7, -5, 5, -2, 0],
        transition: { duration: 0.3, ease: 'easeInOut' },
      });
    }
  }, [error, shakeTrigger, controls, prefersReducedMotion]);

  return controls;
}

export function FieldErrorMessage({ error }: { error?: string }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {error ? (
        <motion.p
          key={error}
          role="alert"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
          transition={{
            duration: prefersReducedMotion ? MOTION_DURATION.press : MOTION_DURATION.hover,
            ease: MOTION_EASE,
          }}
          className="mt-1.5 text-xs text-brown dark:text-tan"
        >
          {error}
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}

interface BaseFloatingProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  shakeTrigger?: number;
  containerClassName?: string;
}

type FloatingInputProps = BaseFloatingProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> & {
    inputClassName?: string;
  };

export function FloatingInputField({
  id,
  label,
  required,
  error,
  shakeTrigger = 0,
  containerClassName = '',
  inputClassName = '',
  value,
  placeholder,
  onFocus,
  onBlur,
  ...rest
}: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const shakeControls = useValidationShake(error, shakeTrigger);
  const prefersReducedMotion = useReducedMotion();

  const hasValue = value !== undefined && value !== null && String(value).length > 0;
  const isFloated = focused || hasValue;

  return (
    <div className={containerClassName}>
      <motion.div animate={shakeControls} className="relative">
        <div className="relative rounded-2xl">
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: focused ? 1 : 0,
              scale: focused ? 1 : 0.985,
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
          <input
            id={id}
            value={value}
            placeholder={isFloated ? placeholder : ''}
            aria-invalid={Boolean(error)}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...rest}
            className={`w-full px-4 pt-6 pb-2 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none transition-colors duration-200 ${
              error
                ? 'border-brown dark:border-tan'
                : 'border-brown/18 dark:border-tan/22 focus:border-green-deep dark:focus:border-tan'
            } ${inputClassName}`}
          />
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-4 top-1/2 text-sm origin-left transition-transform duration-200 ${
              isFloated
                ? '-translate-y-[19px] scale-[0.785] font-semibold'
                : '-translate-y-1/2 scale-100 font-medium'
            } ${
              error
                ? 'text-brown dark:text-tan'
                : focused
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
    </div>
  );
}

type FloatingSelectProps = BaseFloatingProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'> & {
    selectClassName?: string;
    children: ReactNode;
  };

export function FloatingSelectField({
  id,
  label,
  required,
  error,
  shakeTrigger = 0,
  containerClassName = '',
  selectClassName = '',
  onFocus,
  onBlur,
  children,
  ...rest
}: FloatingSelectProps) {
  const [focused, setFocused] = useState(false);
  const shakeControls = useValidationShake(error, shakeTrigger);
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={containerClassName}>
      <motion.div animate={shakeControls} className="relative">
        <div className="relative rounded-2xl">
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: focused ? 1 : 0,
              scale: focused ? 1 : 0.985,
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
          <select
            id={id}
            aria-invalid={Boolean(error)}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...rest}
            className={`w-full px-4 pt-6 pb-2 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border text-ink dark:text-cream focus:outline-none transition-colors duration-200 disabled:opacity-60 ${
              error
                ? 'border-brown dark:border-tan'
                : 'border-brown/18 dark:border-tan/22 focus:border-green-deep dark:focus:border-tan'
            } ${selectClassName}`}
          >
            {children}
          </select>
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-4 top-2 text-[11px] font-semibold transition-colors duration-200 ${
              error
                ? 'text-brown dark:text-tan'
                : focused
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
    </div>
  );
}

type FloatingTextareaProps = BaseFloatingProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'> & {
    textareaClassName?: string;
  };

export function FloatingTextareaField({
  id,
  label,
  required,
  error,
  shakeTrigger = 0,
  containerClassName = '',
  textareaClassName = '',
  value,
  placeholder,
  onFocus,
  onBlur,
  ...rest
}: FloatingTextareaProps) {
  const [focused, setFocused] = useState(false);
  const shakeControls = useValidationShake(error, shakeTrigger);
  const prefersReducedMotion = useReducedMotion();

  const hasValue = value !== undefined && value !== null && String(value).length > 0;
  const isFloated = focused || hasValue;

  return (
    <div className={containerClassName}>
      <motion.div animate={shakeControls} className="relative">
        <div className="relative rounded-2xl">
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: focused ? 1 : 0,
              scale: focused ? 1 : 0.985,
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
          <textarea
            id={id}
            value={value}
            placeholder={isFloated ? placeholder : ''}
            aria-invalid={Boolean(error)}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...rest}
            className={`w-full px-4 pt-6 pb-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none transition-colors duration-200 resize-y ${
              error
                ? 'border-brown dark:border-tan'
                : 'border-brown/18 dark:border-tan/22 focus:border-green-deep dark:focus:border-tan'
            } ${textareaClassName}`}
          />
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-4 top-3.5 text-sm origin-left transition-transform duration-200 ${
              isFloated
                ? '-translate-y-1.5 scale-[0.785] font-semibold'
                : 'translate-y-0 scale-100 font-medium'
            } ${
              error
                ? 'text-brown dark:text-tan'
                : focused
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
    </div>
  );
}
