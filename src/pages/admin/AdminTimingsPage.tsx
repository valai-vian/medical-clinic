import { useEffect, useState, type FormEvent } from 'react';
import { Clock, RotateCcw, Save } from 'lucide-react';
import { useToast } from '../../components/admin/ToastContext';
import { DEFAULT_HOURS } from '../../config';
import { useClinicSite } from '../../context/ClinicSiteContext';
import type { ClinicDayHours, Weekday } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

const DAY_LABELS: Record<Weekday, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export function AdminTimingsPage() {
  useDocumentTitle('Clinic Timings');
  const { settings, updateSettings } = useClinicSite();
  const { showSuccess, showError } = useToast();

  const [hours, setHours] = useState<ClinicDayHours[]>(() =>
    settings.workingHours.map((entry) => ({ ...entry })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHours(settings.workingHours.map((entry) => ({ ...entry })));
  }, [settings.workingHours]);

  const updateRow = (day: Weekday, patch: Partial<ClinicDayHours>) => {
    setHours((prev) =>
      prev.map((row) => (row.day === day ? { ...row, ...patch } : row)),
    );
  };

  const handleResetDefaults = () => {
    setHours(DEFAULT_HOURS.map((entry) => ({ ...entry })));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    for (const row of hours) {
      if (!row.isClosed) {
        if (!row.open || !row.close) {
          setError(`Please specify both open and close times for ${DAY_LABELS[row.day]}.`);
          return;
        }
        if (row.open >= row.close) {
          setError(`Closing time must be after opening time on ${DAY_LABELS[row.day]}.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      await updateSettings({
        ...settings,
        workingHours: hours.map((entry) => ({ ...entry })),
      });
      showSuccess('Clinic timings updated across the public website.');
    } catch {
      showError('Failed to save clinic timings.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'px-3.5 py-2 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream tabular-nums focus:outline-none focus:border-green-deep dark:focus:border-tan disabled:opacity-45';

  return (
    <div className="max-w-4xl space-y-6">
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-green-deep/12 dark:bg-tan/18 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
                Weekly Opening Hours
              </h2>
              <p className="text-sm text-ink/75 dark:text-cream/75">
                Changes saved here immediately update the Home page, Contact page, and Footer hours.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/25 transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="divide-y divide-brown/10 dark:divide-tan/12 rounded-2xl border border-brown/12 dark:border-tan/15 bg-white/55 dark:bg-[#1a1510]">
            {hours.map((row) => (
              <div
                key={row.day}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="w-32 font-semibold text-sm text-ink dark:text-cream">
                  {DAY_LABELS[row.day]}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-ink/65 dark:text-cream/65">Open</label>
                    <input
                      type="time"
                      disabled={row.isClosed}
                      value={row.open}
                      onChange={(e) => updateRow(row.day, { open: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs text-ink/65 dark:text-cream/65">Close</label>
                    <input
                      type="time"
                      disabled={row.isClosed}
                      value={row.close}
                      onChange={(e) => updateRow(row.day, { close: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink/80 dark:text-cream/80 cursor-pointer ml-1">
                    <input
                      type="checkbox"
                      checked={row.isClosed}
                      onChange={(e) => updateRow(row.day, { isClosed: e.target.checked })}
                      className="w-4 h-4 accent-green-deep rounded"
                    />
                    <span>Closed</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="tan-pill-btn text-sm px-7 py-2.5 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Clinic Timings'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
