import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { LeafDivider } from '../components/Leaf';
import { useT } from '../i18n';
import { Reveal, Stagger, StaggerItem } from '../motion';
import { useDocumentTitle } from '../utils/useDocumentTitle';

export function PrivacyPage() {
  const t = useT();
  useDocumentTitle(t.privacyPage.title);

  return (
    <div className="space-y-10 sm:space-y-12 max-w-4xl mx-auto">
      {/* Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12 space-y-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-green-deep dark:text-tan">
            <ShieldCheck className="w-4 h-4" />
            <span>{t.privacyPage.eyebrow}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream">
            {t.privacyPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 leading-relaxed max-w-2xl">
            {t.privacyPage.subtitle}
          </p>
          <p className="text-xs font-semibold text-ink/60 dark:text-cream/60 tabular-nums">
            {t.privacyPage.lastUpdatedLabel}: {t.privacyPage.lastUpdatedValue}
          </p>
        </section>
      </Reveal>

      {/* Legal Review Notice */}
      <Reveal delay={0.04}>
        <aside className="rounded-3xl border border-brown/25 dark:border-tan/30 bg-tan/35 dark:bg-brown-dark/45 p-6 sm:p-7 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-brown text-cream flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
              {t.privacyPage.legalNoticeTitle}
            </h2>
            <p className="text-sm text-ink/80 dark:text-cream/80 leading-relaxed">
              {t.privacyPage.legalNoticeBody}
            </p>
          </div>
        </aside>
      </Reveal>

      {/* Structured Policy Sections */}
      <Stagger className="space-y-6">
        {t.privacyPage.sections.map((section) => (
          <StaggerItem key={section.title}>
            <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-3">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink dark:text-cream">
                {section.title}
              </h2>
              <LeafDivider className="w-28 h-4 text-green-deep/45 dark:text-tan/45" />
              <div className="space-y-3">
                {section.paragraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-base text-ink/80 dark:text-cream/80 leading-relaxed"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}
