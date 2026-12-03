import { Link } from 'react-router-dom';
import { LeafDivider, LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Reveal } from '../motion';
import { useDocumentTitle } from '../utils/useDocumentTitle';

export function NotFoundPage() {
  const t = useT();
  useDocumentTitle(t.notFound.title);

  return (
    <Reveal>
      <section className="glass-panel rounded-3xl p-8 sm:p-14 text-center max-w-2xl mx-auto">
        <div className="mx-auto mb-5 w-20 h-20 rounded-3xl bg-green-deep/10 dark:bg-tan/10 text-green-deep dark:text-tan flex items-center justify-center">
          <LeafSprig className="w-14 h-14" />
        </div>

        <p className="font-display text-5xl sm:text-6xl font-semibold text-brown dark:text-tan tabular-nums mb-3">
          {t.notFound.code}
        </p>

        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream mb-3">
          {t.notFound.title}
        </h1>

        <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-md mx-auto leading-relaxed mb-6">
          {t.notFound.description}
        </p>

        <div className="flex justify-center mb-7">
          <LeafDivider className="w-40 h-6 text-green-deep/50 dark:text-tan/50" />
        </div>

        <Link to="/" className="tan-pill-btn text-sm">
          {t.notFound.cta}
        </Link>
      </section>
    </Reveal>
  );
}
