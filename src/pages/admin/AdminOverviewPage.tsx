import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { AppointmentStatusBadge } from '../../components/AppointmentStatusBadge';
import { tap, TiltCard, useInputMode } from '../../interactions';
import { Reveal } from '../../motion';
import { getAppointments, getDepartments, getDoctors } from '../../services/storage';
import type { Appointment, Department, Doctor } from '../../types/clinic';
import { getLocalDateString } from '../../utils/slots';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

interface DayBucket {
  dateStr: string;
  shortLabel: string;
  count: number;
}

function CountUpValue({ target, ready }: { target: number; ready: boolean }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!ready || !isInView) {
      return;
    }
    if (prefersReducedMotion) {
      setDisplayValue(target);
      hasAnimatedRef.current = true;
      return;
    }
    if (hasAnimatedRef.current) {
      setDisplayValue(target);
      return;
    }

    hasAnimatedRef.current = true;
    const durationMs = 900;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [ready, isInView, prefersReducedMotion, target]);

  return <span ref={ref}>{ready ? displayValue.toLocaleString() : '—'}</span>;
}

export function AdminOverviewPage() {
  useDocumentTitle('Admin Overview');
  const prefersReducedMotion = useReducedMotion();
  const { isFine } = useInputMode();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  // Bar chart in-view + interactive tooltip state
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartInView = useInView(chartContainerRef, { once: true, amount: 0.35 });
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);

  const rawTooltipX = useMotionValue(0);
  const rawTooltipY = useMotionValue(0);
  const tooltipX = useSpring(rawTooltipX, { stiffness: 420, damping: 32, mass: 0.4 });
  const tooltipY = useSpring(rawTooltipY, { stiffness: 420, damping: 32, mass: 0.4 });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [apts, docs, depts] = await Promise.all([
          getAppointments(),
          getDoctors(),
          getDepartments(),
        ]);
        if (!active) return;
        setAppointments(Array.isArray(apts) ? apts : []);
        setDoctors(Array.isArray(docs) ? docs : []);
        setDepartments(Array.isArray(depts) ? depts : []);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const doctorMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of doctors) {
      map[d.id] = d.name;
    }
    return map;
  }, [doctors]);

  const deptMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of departments) {
      map[d.id] = d.name;
    }
    return map;
  }, [departments]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let cancelled = 0;

    for (const apt of appointments) {
      if (apt.status === 'pending' || apt.status === 'sent-to-whatsapp') {
        pending += 1;
      } else if (
        apt.status === 'approved' ||
        apt.status === 'rescheduled' ||
        apt.status === 'completed'
      ) {
        if (apt.status === 'approved') {
          approved += 1;
        }
      } else if (apt.status === 'cancelled') {
        cancelled += 1;
      }
    }

    return {
      total: appointments.length,
      pending,
      approved,
      cancelled,
    };
  }, [appointments]);

  // Last 7 days bucketed by appointment booking date (local YYYY-MM-DD)
  const sevenDayChart = useMemo<DayBucket[]>(() => {
    const countsByDay = new Map<string, number>();
    for (const apt of appointments) {
      const parsed = new Date(apt.createdAt);
      const dayKey = Number.isNaN(parsed.getTime())
        ? apt.createdAt.slice(0, 10)
        : getLocalDateString(parsed);
      countsByDay.set(dayKey, (countsByDay.get(dayKey) ?? 0) + 1);
    }

    const buckets: DayBucket[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const dateStr = getLocalDateString(date);
      const shortLabel = date.toLocaleDateString(undefined, { weekday: 'short' });
      buckets.push({
        dateStr,
        shortLabel,
        count: countsByDay.get(dateStr) ?? 0,
      });
    }
    return buckets;
  }, [appointments]);

  const maxDayCount = useMemo(
    () => Math.max(1, ...sevenDayChart.map((d) => d.count)),
    [sevenDayChart],
  );

  const recentAppointments = useMemo(() => {
    return [...appointments]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);
  }, [appointments]);

  const kpiCards = [
    {
      label: 'Total Appointments',
      value: counts.total,
      icon: CalendarCheck2,
      tone: 'bg-green-deep text-cream border-green-deep',
    },
    {
      label: 'Pending Requests',
      value: counts.pending,
      icon: CalendarClock,
      tone: 'bg-tan text-brown-dark border-tan dark:bg-tan/90 dark:text-brown-dark',
    },
    {
      label: 'Approved',
      value: counts.approved,
      icon: CheckCircle2,
      tone: 'bg-green-leaf text-cream border-green-leaf',
    },
    {
      label: 'Cancelled',
      value: counts.cancelled,
      icon: XCircle,
      tone: 'bg-brown text-cream border-brown',
    },
  ];

  const handleChartPointerMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!isFine || !chartContainerRef.current) return;
    const rect = chartContainerRef.current.getBoundingClientRect();
    rawTooltipX.set(event.clientX - rect.left);
    rawTooltipY.set(event.clientY - rect.top);
  };

  const positionTooltipAboveBar = (idx: number, barTopSvgY: number) => {
    if (!chartContainerRef.current) return;
    const rect = chartContainerRef.current.getBoundingClientRect();
    const barCenterSvgX = 44 + idx * (38 + 34) + 19;
    rawTooltipX.set((barCenterSvgX / 560) * rect.width);
    rawTooltipY.set((barTopSvgY / 220) * rect.height);
  };

  const activeBucket =
    activeBarIndex !== null ? sevenDayChart[activeBarIndex] ?? null : null;

  return (
    <div className="space-y-8">
      {/* KPI Summary Cards */}
      <Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <TiltCard key={card.label} maxTilt={3.5} className="rounded-3xl">
                <div
                  className={`rounded-3xl border p-6 shadow-earthy flex items-center justify-between gap-4 ${card.tone}`}
                >
                  <div>
                    <p className="text-xs font-medium opacity-85 mb-1">{card.label}</p>
                    <p className="font-display text-3xl sm:text-4xl font-semibold tabular-nums">
                      <CountUpValue target={card.value} ready={!loading} />
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-white/18 flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SVG Bar Chart: Appointments per day (Last 7 Days) */}
        <Reveal className="lg:col-span-6">
          <section className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
                  Appointments (Last 7 Days)
                </h2>
                <p className="text-xs text-ink/65 dark:text-cream/65 mt-0.5">
                  Daily appointment bookings recorded across online and WhatsApp channels
                </p>
              </div>
            </div>

            <div
              ref={chartContainerRef}
              onMouseMove={handleChartPointerMove}
              onMouseLeave={() => {
                if (isFine) setActiveBarIndex(null);
              }}
              onClick={() => {
                if (!isFine && activeBarIndex !== null) {
                  setActiveBarIndex(null);
                }
              }}
              className="relative w-full overflow-x-auto"
            >
              {/* Floating Interactive Tooltip */}
              <AnimatePresence>
                {activeBucket ? (
                  <motion.div
                    key={activeBucket.dateStr}
                    style={{ left: tooltipX, top: tooltipY }}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: prefersReducedMotion ? 0.06 : 0.14 }}
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-2xl bg-ink dark:bg-tan text-cream dark:text-ink px-3 py-1.5 shadow-earthy text-xs whitespace-nowrap"
                  >
                    <p className="font-semibold">
                      {activeBucket.shortLabel} ({activeBucket.dateStr.slice(5)})
                    </p>
                    <p className="tabular-nums opacity-90">
                      {activeBucket.count}{' '}
                      {activeBucket.count === 1 ? 'appointment' : 'appointments'}
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <svg
                viewBox="0 0 560 220"
                role="img"
                aria-label="Bar chart of appointments per day for the last 7 days"
                className="w-full min-w-[380px] h-56 select-none"
              >
                {/* Horizontal subtle grid lines */}
                {[0, 0.5, 1].map((ratio) => {
                  const y = 165 - ratio * 125;
                  return (
                    <line
                      key={ratio}
                      x1="28"
                      x2="540"
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.12"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                {sevenDayChart.map((bucket, idx) => {
                  const barWidth = 38;
                  const gap = 34;
                  const x = 44 + idx * (barWidth + gap);
                  const maxHeight = 125;
                  const barHeight =
                    bucket.count === 0 ? 4 : Math.max(10, (bucket.count / maxDayCount) * maxHeight);
                  const y = 165 - barHeight;
                  const isActive = activeBarIndex === idx;
                  const shouldGrow = !loading && chartInView;

                  return (
                    <g
                      key={bucket.dateStr}
                      tabIndex={0}
                      role="button"
                      aria-label={`${bucket.shortLabel} ${bucket.dateStr}: ${bucket.count} appointments`}
                      onMouseEnter={() => {
                        if (isFine) {
                          setActiveBarIndex(idx);
                        }
                      }}
                      onFocus={() => {
                        setActiveBarIndex(idx);
                        positionTooltipAboveBar(idx, y);
                      }}
                      onBlur={() => {
                        setActiveBarIndex((curr) => (curr === idx ? null : curr));
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        tap();
                        if (!isFine) {
                          setActiveBarIndex((curr) => {
                            const next = curr === idx ? null : idx;
                            if (next !== null) {
                              positionTooltipAboveBar(idx, y);
                            }
                            return next;
                          });
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {/* Invisible full-column hit target so hovering/tapping short bars is effortless */}
                      <rect
                        x={x - 10}
                        y={28}
                        width={barWidth + 20}
                        height={152}
                        rx="8"
                        fill="transparent"
                      />

                      <motion.rect
                        x={x}
                        width={barWidth}
                        rx="10"
                        initial={{ y: 165, height: 0 }}
                        animate={
                          shouldGrow
                            ? { y, height: barHeight }
                            : { y: 165, height: 0 }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.08 }
                            : {
                                duration: 0.55,
                                delay: idx * 0.05,
                                ease: [0.22, 1, 0.36, 1],
                              }
                        }
                        className={`transition-opacity ${
                          bucket.count > 0
                            ? isActive
                              ? 'fill-green-leaf dark:fill-[#e2b483]'
                              : 'fill-green-deep dark:fill-tan'
                            : isActive
                              ? 'fill-brown/45 dark:fill-cream/35'
                              : 'fill-brown/20 dark:fill-cream/15'
                        }`}
                      />
                      <motion.text
                        x={x + barWidth / 2}
                        y={y - 8}
                        textAnchor="middle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: shouldGrow ? 1 : 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.05 : 0.25,
                          delay: prefersReducedMotion ? 0 : 0.2 + idx * 0.05,
                        }}
                        className="fill-ink dark:fill-cream text-[12px] font-semibold"
                      >
                        {bucket.count}
                      </motion.text>
                      <text
                        x={x + barWidth / 2}
                        y={188}
                        textAnchor="middle"
                        className="fill-ink/70 dark:fill-cream/70 text-[11px] font-medium"
                      >
                        {bucket.shortLabel}
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y={204}
                        textAnchor="middle"
                        className="fill-ink/45 dark:fill-cream/45 text-[10px]"
                      >
                        {bucket.dateStr.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>
        </Reveal>

        {/* Recent Appointments List */}
        <Reveal delay={0.05} className="lg:col-span-6">
          <section className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
                  Recent Appointments
                </h2>
                <p className="text-xs text-ink/65 dark:text-cream/65 mt-0.5">
                  Latest patient requests submitted through the website
                </p>
              </div>
              <Link
                to="/admin/appointments"
                onClick={() => tap()}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap"
              >
                <span>View all</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                <div className="h-16 rounded-2xl bg-brown/10 dark:bg-tan/10" />
                <div className="h-16 rounded-2xl bg-brown/10 dark:bg-tan/10" />
              </div>
            ) : recentAppointments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-brown/20 dark:border-tan/25 p-8 text-center space-y-2">
                <p className="font-medium text-sm text-ink dark:text-cream">
                  No appointments recorded yet.
                </p>
                <p className="text-xs text-ink/65 dark:text-cream/65">
                  Bookings submitted from the public booking page or WhatsApp tab will appear here immediately.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentAppointments.map((apt) => (
                  <li
                    key={apt.id}
                    className="rounded-2xl bg-white/75 dark:bg-[#1e1813] border border-brown/12 dark:border-tan/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-green-deep dark:text-tan tabular-nums">
                          {apt.id}
                        </span>
                        <span className="font-semibold text-sm text-ink dark:text-cream truncate">
                          {apt.patientName}
                        </span>
                      </div>
                      <p className="text-xs text-ink/70 dark:text-cream/70 truncate">
                        {doctorMap[apt.doctorId] ?? 'Doctor'}
                        {deptMap[apt.departmentId] ? ` · ${deptMap[apt.departmentId]}` : ''} ·{' '}
                        <span className="tabular-nums">
                          {apt.preferredDate} ({apt.preferredTime})
                        </span>
                      </p>
                    </div>
                    <AppointmentStatusBadge status={apt.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Reveal>
      </div>
    </div>
  );
}
