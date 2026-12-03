import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { useToast } from '../../components/admin/ToastContext';
import { useClinicSite } from '../../context/ClinicSiteContext';
import type { ClinicSettings } from '../../types/clinic';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AdminContentPage() {
  useDocumentTitle('Website Content');
  const { settings, updateSettings } = useClinicSite();
  const { showSuccess, showError } = useToast();

  const [draft, setDraft] = useState<ClinicSettings>(settings);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!draft.clinicName.trim()) {
      setError('Clinic name is required.');
      return;
    }
    if (!draft.phone.trim() || !draft.address.trim()) {
      setError('Phone number and clinic address are required.');
      return;
    }
    if (!EMAIL_PATTERN.test(draft.email.trim())) {
      setError('Please enter a valid clinic email address.');
      return;
    }
    const cleanWa = draft.whatsappNumber.replace(/\D/g, '');
    if (cleanWa.length < 10 || cleanWa.length > 15) {
      setError('WhatsApp number must contain 10 to 15 digits (e.g., 919840012345).');
      return;
    }
    if (
      !draft.content.heroHeadline.en.trim() ||
      !draft.content.heroDescription.en.trim() ||
      !draft.content.aboutHeading.en.trim()
    ) {
      setError('English hero headline, description, and about heading are required.');
      return;
    }

    setSaving(true);
    try {
      await updateSettings({
        ...draft,
        clinicName: draft.clinicName.trim(),
        phone: draft.phone.trim(),
        whatsappNumber: cleanWa,
        email: draft.email.trim(),
        address: draft.address.trim(),
        emergencyNote: draft.emergencyNote.trim(),
        socialLinks: {
          instagram: draft.socialLinks.instagram.trim(),
          facebook: draft.socialLinks.facebook.trim(),
          youtube: draft.socialLinks.youtube.trim(),
          linkedin: draft.socialLinks.linkedin.trim(),
        },
        content: {
          heroHeadline: {
            en: draft.content.heroHeadline.en.trim(),
            ta: draft.content.heroHeadline.ta.trim(),
          },
          heroDescription: {
            en: draft.content.heroDescription.en.trim(),
            ta: draft.content.heroDescription.ta.trim(),
          },
          aboutHeading: {
            en: draft.content.aboutHeading.en.trim(),
            ta: draft.content.aboutHeading.ta.trim(),
          },
          aboutParagraphOne: {
            en: draft.content.aboutParagraphOne.en.trim(),
            ta: draft.content.aboutParagraphOne.ta.trim(),
          },
          aboutParagraphTwo: {
            en: draft.content.aboutParagraphTwo.en.trim(),
            ta: draft.content.aboutParagraphTwo.ta.trim(),
          },
        },
      });
      showSuccess('Website content, contact details, and social links updated.');
    } catch {
      showError('Failed to save website content.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan';

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-5xl space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
        >
          {error}
        </div>
      ) : null}

      {/* Hero Headline & Description */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            Home Hero Content
          </h2>
          <p className="text-xs text-ink/65 dark:text-cream/65 mt-0.5">
            Displayed at the top of the Home page in English and Tamil.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Hero Headline (English) *
            </label>
            <input
              type="text"
              value={draft.content.heroHeadline.en}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    heroHeadline: { ...prev.content.heroHeadline, en: e.target.value },
                  },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Hero Headline (Tamil)
            </label>
            <input
              type="text"
              value={draft.content.heroHeadline.ta}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    heroHeadline: { ...prev.content.heroHeadline, ta: e.target.value },
                  },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Hero Description (English) *
            </label>
            <textarea
              rows={3}
              value={draft.content.heroDescription.en}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    heroDescription: { ...prev.content.heroDescription, en: e.target.value },
                  },
                }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Hero Description (Tamil)
            </label>
            <textarea
              rows={3}
              value={draft.content.heroDescription.ta}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    heroDescription: { ...prev.content.heroDescription, ta: e.target.value },
                  },
                }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>
      </section>

      {/* About Section Text */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            About Clinic Text
          </h2>
          <p className="text-xs text-ink/65 dark:text-cream/65 mt-0.5">
            Shown on the Home page About section and the About Us story section.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              About Heading (English) *
            </label>
            <input
              type="text"
              value={draft.content.aboutHeading.en}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    aboutHeading: { ...prev.content.aboutHeading, en: e.target.value },
                  },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              About Heading (Tamil)
            </label>
            <input
              type="text"
              value={draft.content.aboutHeading.ta}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    aboutHeading: { ...prev.content.aboutHeading, ta: e.target.value },
                  },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              About Paragraph 1 (English)
            </label>
            <textarea
              rows={3}
              value={draft.content.aboutParagraphOne.en}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    aboutParagraphOne: {
                      ...prev.content.aboutParagraphOne,
                      en: e.target.value,
                    },
                  },
                }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              About Paragraph 1 (Tamil)
            </label>
            <textarea
              rows={3}
              value={draft.content.aboutParagraphOne.ta}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    aboutParagraphOne: {
                      ...prev.content.aboutParagraphOne,
                      ta: e.target.value,
                    },
                  },
                }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              About Paragraph 2 (English)
            </label>
            <textarea
              rows={3}
              value={draft.content.aboutParagraphTwo.en}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    aboutParagraphTwo: {
                      ...prev.content.aboutParagraphTwo,
                      en: e.target.value,
                    },
                  },
                }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              About Paragraph 2 (Tamil)
            </label>
            <textarea
              rows={3}
              value={draft.content.aboutParagraphTwo.ta}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  content: {
                    ...prev.content,
                    aboutParagraphTwo: {
                      ...prev.content.aboutParagraphTwo,
                      ta: e.target.value,
                    },
                  },
                }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>
      </section>

      {/* Contact Details */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            Contact Details
          </h2>
          <p className="text-xs text-ink/65 dark:text-cream/65 mt-0.5">
            Synced to the Navbar, Footer, Home Contact Strip, Contact Page, and WhatsApp links.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Clinic Name *
            </label>
            <input
              type="text"
              value={draft.clinicName}
              onChange={(e) => setDraft((prev) => ({ ...prev, clinicName: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Phone Number *
            </label>
            <input
              type="text"
              value={draft.phone}
              onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              WhatsApp Number (digits only, with country code) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={draft.whatsappNumber}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  whatsappNumber: e.target.value.replace(/\D/g, ''),
                }))
              }
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Clinic Address *
            </label>
            <input
              type="text"
              value={draft.address}
              onChange={(e) => setDraft((prev) => ({ ...prev, address: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Emergency / Desk Note
            </label>
            <input
              type="text"
              value={draft.emergencyNote}
              onChange={(e) => setDraft((prev) => ({ ...prev, emergencyNote: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Social Links */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink dark:text-cream">
            Social Links
          </h2>
          <p className="text-xs text-ink/65 dark:text-cream/65 mt-0.5">
            Used in the Footer and Contact page social buttons.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Instagram URL
            </label>
            <input
              type="url"
              value={draft.socialLinks.instagram}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  socialLinks: { ...prev.socialLinks, instagram: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              Facebook URL
            </label>
            <input
              type="url"
              value={draft.socialLinks.facebook}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  socialLinks: { ...prev.socialLinks, facebook: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              YouTube URL
            </label>
            <input
              type="url"
              value={draft.socialLinks.youtube}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  socialLinks: { ...prev.socialLinks, youtube: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={draft.socialLinks.linkedin}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  socialLinks: { ...prev.socialLinks, linkedin: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end pb-4">
        <button
          type="submit"
          disabled={saving}
          className="tan-pill-btn text-sm px-8 py-3 disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving Changes...' : 'Save All Website Content'}</span>
        </button>
      </div>
    </form>
  );
}
